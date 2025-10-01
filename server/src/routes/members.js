const express = require('express');
const router = express.Router();
const Member = require('../models/Member');
const Transaction = require('../models/Transaction');
const Channel = require('../models/Channel');
const auth = require('../middleware/auth');
const mongoose = require('mongoose');

// @route   GET /api/members/:channelId
// @desc    Get all members for a channel
// @access  Private
router.get('/:channelId', auth, async (req, res) => {
  try {
    const { channelId } = req.params;
    const { status = 'active', search, sortBy = 'joinDate', order = 'desc' } = req.query;
    
    // Check if user has access to channel
    const channel = await Channel.findById(channelId);
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }
    
    const isMember = channel.members.some(member => 
      member.user.toString() === req.user._id.toString()
    );
    
    if (!isMember) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Build query
    let query = { channel: channelId };
    
    if (status !== 'all') {
      query.isActive = status === 'active';
    }
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { memberNumber: { $regex: search, $options: 'i' } }
      ];
    }
    
    // Get members
    const members = await Member.find(query)
      .populate('user', 'username')
      .sort({ [sortBy]: order === 'desc' ? -1 : 1 });
    
    // Calculate totals
    const totals = await Member.aggregate([
      { $match: { channel: new mongoose.Types.ObjectId(channelId), isActive: true } },
      {
        $group: {
          _id: null,
          totalMembers: { $sum: 1 },
          totalInvestment: { $sum: '$totalInvestment' },
          totalEquity: { $sum: '$equityPercentage' },
          averageEquity: { $avg: '$equityPercentage' }
        }
      }
    ]);
    
    res.json({
      members,
      totals: totals[0] || {
        totalMembers: 0,
        totalInvestment: 0,
        totalEquity: 0,
        averageEquity: 0
      }
    });
  } catch (error) {
    console.error('Get members error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/members/member/:memberId
// @desc    Get single member details
// @access  Private
router.get('/member/:memberId', auth, async (req, res) => {
  try {
    const { memberId } = req.params;
    
    const member = await Member.findById(memberId)
      .populate('user', 'username email')
      .populate('channel', 'name');
    
    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }
    
    // Check access
    const channel = await Channel.findById(member.channel._id);
    const isMember = channel.members.some(m => 
      m.user.toString() === req.user._id.toString()
    );
    
    if (!isMember) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Get member's transaction history
    const transactions = await Transaction.find({
      relatedMember: memberId,
      status: 'completed'
    })
    .sort({ transactionDate: -1 })
    .limit(50);
    
    // Calculate member stats
    const stats = await Transaction.aggregate([
      { $match: { relatedMember: new mongoose.Types.ObjectId(memberId), status: 'completed' } },
      {
        $group: {
          _id: null,
          totalTransactions: { $sum: 1 },
          totalInvested: {
            $sum: {
              $cond: [{ $eq: ['$type', 'equity_investment'] }, '$amount', 0]
            }
          },
          totalWithdrawn: {
            $sum: {
              $cond: [{ $eq: ['$type', 'equity_withdrawal'] }, '$amount', 0]
            }
          },
          profitReceived: {
            $sum: {
              $cond: [{ $eq: ['$type', 'profit_distribution'] }, '$amount', 0]
            }
          }
        }
      }
    ]);
    
    res.json({
      member,
      transactions,
      stats: stats[0] || {
        totalTransactions: 0,
        totalInvested: 0,
        totalWithdrawn: 0,
        profitReceived: 0
      }
    });
  } catch (error) {
    console.error('Get member details error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/members
// @desc    Create new member
// @access  Private
router.post('/', auth, async (req, res) => {
  try {
    const {
      channelId, name, email, phone, address, baseEquity, equityPercentage,
      totalInvestment, role, isFounder, hasVotingRights, notes, tags
    } = req.body;
    
    // Validate required fields
    if (!channelId || !name || !totalInvestment) {
      return res.status(400).json({ error: 'Channel ID, name, and total investment are required' });
    }
    
    // Check channel access
    const channel = await Channel.findById(channelId);
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }
    
    const isAdmin = channel.members.some(member => 
      member.user.toString() === req.user._id.toString() && member.role === 'admin'
    );
    
    if (!isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    // Check if email already exists in channel
    if (email) {
      const existingMember = await Member.findOne({ channel: channelId, email });
      if (existingMember) {
        return res.status(400).json({ error: 'Member with this email already exists' });
      }
    }
    
    // Calculate total investment of all existing members
    const totalInvestmentData = await Member.aggregate([
      { $match: { channel: new mongoose.Types.ObjectId(channelId), isActive: true } },
      { $group: { _id: null, total: { $sum: '$totalInvestment' } } }
    ]);
    
    const existingTotalInvestment = totalInvestmentData[0]?.total || 0;
    const newTotalInvestment = existingTotalInvestment + totalInvestment;
    
    // Auto-calculate equity percentage based on formula: (investment amount * 100) / total investment
    const calculatedEquityPercentage = newTotalInvestment > 0 ? 
      Math.round((totalInvestment * 100 / newTotalInvestment) * 100) / 100 : 0;
    
    // Create member
    const member = new Member({
      user: req.user._id,
      channel: channelId,
      name,
      email,
      phone,
      address,
      baseEquity: baseEquity || calculatedEquityPercentage,
      equityPercentage: calculatedEquityPercentage,
      totalInvestment,
      role: role || 'partner',
      isFounder: isFounder || false,
      hasVotingRights: hasVotingRights !== false,
      notes,
      tags
    });
    
    await member.save();
    
    // Recalculate equity percentages for all members in this channel
    const allMembers = await Member.find({ channel: channelId, isActive: true });
    
    // Update equity percentages for all members based on new total investment
    for (const existingMember of allMembers) {
      const newEquityPercentage = newTotalInvestment > 0 ? 
        Math.round((existingMember.totalInvestment * 100 / newTotalInvestment) * 100) / 100 : 0;
      
      existingMember.equityPercentage = newEquityPercentage;
      await existingMember.save();
    }
    
    // Create initial investment transaction
    const transaction = new Transaction({
      channel: channelId,
      createdBy: req.user._id,
      type: 'equity_investment',
      category: 'equity',
      amount: totalInvestment,
      debitAccount: 'cash',
      creditAccount: 'equity',
      title: `Initial investment by ${name}`,
      description: `Initial equity investment for ${calculatedEquityPercentage}% ownership`,
      relatedMember: member._id,
      transactionDate: new Date(),
      paymentMethod: 'cash',
      status: 'completed'
    });
    
    await transaction.save();
    
    // Populate member data
    await member.populate('user', 'username');
    
    res.status(201).json({ member, transaction });
  } catch (error) {
    console.error('Create member error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PUT /api/members/:memberId
// @desc    Update member
// @access  Private
router.put('/:memberId', auth, async (req, res) => {
  try {
    const { memberId } = req.params;
    const updateData = req.body;
    
    const member = await Member.findById(memberId);
    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }
    
    // Check admin access
    const channel = await Channel.findById(member.channel);
    const isAdmin = channel.members.some(m => 
      m.user.toString() === req.user._id.toString() && m.role === 'admin'
    );
    
    if (!isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    // If updating equity percentage, validate total doesn't exceed 100%
    if (updateData.equityPercentage && updateData.equityPercentage !== member.equityPercentage) {
      const totalEquityUsed = await Member.aggregate([
        { 
          $match: { 
            channel: member.channel, 
            isActive: true,
            _id: { $ne: new mongoose.Types.ObjectId(memberId) }
          } 
        },
        { $group: { _id: null, total: { $sum: '$equityPercentage' } } }
      ]);
      
      const currentEquityUsed = totalEquityUsed[0]?.total || 0;
      if (currentEquityUsed + updateData.equityPercentage > 100) {
        return res.status(400).json({ 
          error: `Equity percentage would exceed 100%. Available: ${100 - currentEquityUsed}%` 
        });
      }
    }
    
    // Update member
    Object.assign(member, updateData);
    member.lastActivity = new Date();
    
    await member.save();
    
    // If equity changed, create adjustment transaction
    if (updateData.equityPercentage && updateData.equityPercentage !== member.equityPercentage) {
      const transaction = new Transaction({
        channel: member.channel,
        createdBy: req.user._id,
        type: 'adjustment',
        category: 'equity',
        amount: Math.abs(updateData.equityPercentage - member.equityPercentage),
        debitAccount: 'equity',
        creditAccount: 'equity',
        title: `Equity adjustment for ${member.name}`,
        description: `Equity changed from ${member.equityPercentage}% to ${updateData.equityPercentage}%`,
        relatedMember: memberId,
        transactionDate: new Date(),
        status: 'completed'
      });
      
      await transaction.save();
    }
    
    await member.populate('user', 'username');
    
    res.json({ member });
  } catch (error) {
    console.error('Update member error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   DELETE /api/members/:memberId
// @desc    Deactivate member (soft delete)
// @access  Private
router.delete('/:memberId', auth, async (req, res) => {
  try {
    const { memberId } = req.params;
    const { reason } = req.body;
    
    const member = await Member.findById(memberId);
    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }
    
    // Check admin access
    const channel = await Channel.findById(member.channel);
    const isAdmin = channel.members.some(m => 
      m.user.toString() === req.user._id.toString() && m.role === 'admin'
    );
    
    if (!isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    // Soft delete
    member.isActive = false;
    member.exitDate = new Date();
    member.notes = (member.notes || '') + `\nDeactivated: ${reason || 'No reason provided'}`;
    
    await member.save();
    
    res.json({ message: 'Member deactivated successfully', member });
  } catch (error) {
    console.error('Delete member error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PUT /api/members/:memberId/equity
// @desc    Add or remove equity
// @access  Private
router.put('/:memberId/equity', auth, async (req, res) => {
  try {
    const { memberId } = req.params;
    const { amount, type, description, paymentMethod } = req.body;
    
    if (!amount || !type || !['add', 'remove'].includes(type)) {
      return res.status(400).json({ error: 'Amount and valid type (add/remove) are required' });
    }
    
    const member = await Member.findById(memberId);
    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }
    
    // Check admin access
    const channel = await Channel.findById(member.channel);
    const isAdmin = channel.members.some(m => 
      m.user.toString() === req.user._id.toString() && m.role === 'admin'
    );
    
    if (!isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    // Create transaction
    const transactionType = type === 'add' ? 'equity_investment' : 'equity_withdrawal';
    const debitAccount = type === 'add' ? 'cash' : 'equity';
    const creditAccount = type === 'add' ? 'equity' : 'cash';
    
    const transaction = new Transaction({
      channel: member.channel,
      createdBy: req.user._id,
      type: transactionType,
      category: 'equity',
      amount: Math.abs(amount),
      debitAccount,
      creditAccount,
      title: `${type === 'add' ? 'Additional' : 'Equity withdrawal'} - ${member.name}`,
      description: description || `Equity ${type} for ${member.name}`,
      relatedMember: memberId,
      transactionDate: new Date(),
      paymentMethod: paymentMethod || 'cash',
      status: 'completed'
    });
    
    await transaction.save();
    
    // Update member investment
    if (type === 'add') {
      member.totalInvestment += Math.abs(amount);
    } else {
      member.totalInvestment = Math.max(0, member.totalInvestment - Math.abs(amount));
    }
    
    member.lastActivity = new Date();
    await member.save();
    
    await member.populate('user', 'username');
    
    res.json({ member, transaction });
  } catch (error) {
    console.error('Equity update error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;