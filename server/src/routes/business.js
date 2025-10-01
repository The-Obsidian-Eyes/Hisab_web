const express = require('express');
const mongoose = require('mongoose');
const BusinessEntry = require('../models/BusinessEntry');
const Section = require('../models/Section');
const Channel = require('../models/Channel');
const auth = require('../middleware/auth');
const { checkChannelAccess } = require('../middleware/channelAccess');
const { validateBusinessEntry } = require('../middleware/businessValidation');

const router = express.Router();

// @route   GET /api/business/:channelId/summary
// @desc    Get business summary for a channel
// @access  Private (Channel Members)
router.get('/:channelId/summary', auth, checkChannelAccess, async (req, res) => {
  try {
    const channelId = req.params.channelId;
    
    // Get overall summary
    const summary = await BusinessEntry.getChannelSummary(channelId);
    
    // Get monthly trends
    const trends = await BusinessEntry.getMonthlyTrends(channelId);
    
    // Calculate key metrics with proper business logic
    const totalRevenue = (summary.sale?.total || 0) + (summary.profit?.total || 0);
    const totalExpenses = (summary.expense?.total || 0) + (summary.purchase?.total || 0);
    const totalEquity = summary.member_equity?.total || 0;
    const totalAssets = summary.asset?.total || 0;
    const netProfit = totalRevenue - totalExpenses;
    const memberCount = summary.member_equity?.count || 0;
    
    res.json({
      summary: {
        revenue: totalRevenue,
        expenses: totalExpenses,
        equity: totalEquity,
        assets: totalAssets,
        netProfit,
        memberCount
      },
      breakdown: summary,
      trends,
      metrics: {
        profitMargin: totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(2) : 0,
        expenseRatio: totalRevenue > 0 ? ((totalExpenses / totalRevenue) * 100).toFixed(2) : 0,
        avgRevenuePerMember: memberCount > 0 ? (totalRevenue / memberCount).toFixed(2) : 0
      }
    });
  } catch (error) {
    console.error('Get business summary error:', error);
    res.status(500).json({ error: 'Server error fetching business summary' });
  }
});

// @route   GET /api/business/section/:sectionId/entries
// @desc    Get all entries for a section
// @access  Private (Channel Members)
router.get('/section/:sectionId/entries', auth, async (req, res) => {
  try {
    const { sectionId } = req.params;
    const { page = 1, limit = 20, sortBy = 'date', sortOrder = 'desc' } = req.query;
    
    // Find section and check access
    const section = await Section.findById(sectionId).populate('channel');
    if (!section) {
      return res.status(404).json({ error: 'Section not found' });
    }
    
    // Check if user has access to the channel
    const isMember = section.channel.members.some(member => 
      member.user.toString() === req.user._id.toString()
    );
    
    if (!isMember) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const skip = (page - 1) * limit;
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    const entries = await BusinessEntry.find({ 
      section: sectionId, 
      isActive: true 
    })
    .populate('createdBy', 'username')
    .sort(sortOptions)
    .skip(skip)
    .limit(parseInt(limit));
    
    const total = await BusinessEntry.countDocuments({ 
      section: sectionId, 
      isActive: true 
    });
    
    res.json({
      entries,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(total / limit),
        count: entries.length,
        totalEntries: total
      }
    });
  } catch (error) {
    console.error('Get section entries error:', error);
    res.status(500).json({ error: 'Server error fetching entries' });
  }
});

// @route   POST /api/business/entries
// @desc    Create a new business entry
// @access  Private (Channel Members)  
router.post('/entries', auth, async (req, res) => {
  try {
    const { sectionId, ...entryData } = req.body;
    
    // Find section and check access
    const section = await Section.findById(sectionId).populate('channel');
    if (!section) {
      return res.status(404).json({ error: 'Section not found' });
    }
    
    // Check if user has access to the channel
    const isMember = section.channel.members.some(member => 
      member.user.toString() === req.user._id.toString()
    );
    
    if (!isMember) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Determine entry type based on section type
    let entryType = 'expense'; // default
    switch (section.type) {
      case 'expenses':
        entryType = 'expense';
        break;
      case 'members':
        entryType = 'member_equity';
        break;
      case 'sales':
        entryType = 'sale';
        break;
      case 'purchases':
        entryType = 'purchase';
        break;
      case 'profit':
        entryType = 'profit';
        break;
      case 'assets':
        entryType = 'asset';
        break;
    }
    
    // Auto-calculate equity percentage for member entries
    let finalEntryData = { ...entryData };
    if (entryType === 'member_equity' && entryData.investmentAmount) {
      // Get total existing investment for this channel
      const existingEntries = await BusinessEntry.find({
        channel: section.channel._id,
        entryType: 'member_equity',
        isActive: true
      });
      
      const totalExistingInvestment = existingEntries.reduce((sum, entry) => sum + (entry.investmentAmount || 0), 0);
      const newTotalInvestment = totalExistingInvestment + parseFloat(entryData.investmentAmount);
      
      // Calculate equity percentage: (investment amount * 100) / total investment
      const calculatedEquityPercentage = newTotalInvestment > 0 ? 
        Math.round((parseFloat(entryData.investmentAmount) * 100 / newTotalInvestment) * 100) / 100 : 0;
      
      finalEntryData.equityPercentage = calculatedEquityPercentage;
      
      // Update equity percentages for all existing member entries
      for (const existingEntry of existingEntries) {
        if (existingEntry.investmentAmount && newTotalInvestment > 0) {
          const newEquityPercentage = Math.round((existingEntry.investmentAmount * 100 / newTotalInvestment) * 100) / 100;
          existingEntry.equityPercentage = newEquityPercentage;
          await existingEntry.save();
        }
      }
    }
    
    // Create business entry
    const businessEntry = new BusinessEntry({
      ...finalEntryData,
      section: sectionId,
      channel: section.channel._id,
      createdBy: req.user._id,
      entryType
    });
    
    await businessEntry.save();
    await businessEntry.populate('createdBy', 'username');
    
    res.status(201).json({
      message: 'Business entry created successfully',
      entry: businessEntry
    });
  } catch (error) {
    console.error('Create business entry error:', error);
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ error: messages.join('. ') });
    }
    
    res.status(500).json({ error: 'Server error creating business entry' });
  }
});

// @route   PUT /api/business/entries/:entryId
// @desc    Update a business entry
// @access  Private (Entry Creator or Channel Admin)
router.put('/entries/:entryId', auth, async (req, res) => {
  try {
    const entryId = req.params.entryId;
    const updateData = req.body;
    
    // Find entry and populate related data
    const entry = await BusinessEntry.findById(entryId)
      .populate({
        path: 'section',
        populate: { path: 'channel' }
      });
    
    if (!entry) {
      return res.status(404).json({ error: 'Business entry not found' });
    }
    
    // Check if user has access to the channel
    const isMember = entry.section.channel.members.some(member => 
      member.user.toString() === req.user._id.toString()
    );
    
    if (!isMember) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Check if user can edit (creator or admin)
    const isCreator = entry.createdBy.toString() === req.user._id.toString();
    const isAdmin = entry.section.channel.admin.toString() === req.user._id.toString();
    
    if (!isCreator && !isAdmin) {
      return res.status(403).json({ error: 'Only the creator or channel admin can edit this entry' });
    }
    
    // Update entry
    const updatedEntry = await BusinessEntry.findByIdAndUpdate(
      entryId,
      updateData,
      { new: true, runValidators: true }
    ).populate('createdBy', 'username');
    
    res.json({
      message: 'Business entry updated successfully',
      entry: updatedEntry
    });
  } catch (error) {
    console.error('Update business entry error:', error);
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ error: messages.join('. ') });
    }
    
    res.status(500).json({ error: 'Server error updating business entry' });
  }
});

// @route   DELETE /api/business/entries/:entryId
// @desc    Delete a business entry (soft delete)
// @access  Private (Entry Creator or Channel Admin)
router.delete('/entries/:entryId', auth, async (req, res) => {
  try {
    const entryId = req.params.entryId;
    
    // Find entry and populate related data
    const entry = await BusinessEntry.findById(entryId)
      .populate({
        path: 'section',
        populate: { path: 'channel' }
      });
    
    if (!entry) {
      return res.status(404).json({ error: 'Business entry not found' });
    }
    
    // Check if user has access to the channel
    const isMember = entry.section.channel.members.some(member => 
      member.user.toString() === req.user._id.toString()
    );
    
    if (!isMember) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Check if user can delete (creator or admin)
    const isCreator = entry.createdBy.toString() === req.user._id.toString();
    const isAdmin = entry.section.channel.admin.toString() === req.user._id.toString();
    
    if (!isCreator && !isAdmin) {
      return res.status(403).json({ error: 'Only the creator or channel admin can delete this entry' });
    }
    
    // Soft delete
    entry.isActive = false;
    await entry.save();
    
    res.json({ message: 'Business entry deleted successfully' });
  } catch (error) {
    console.error('Delete business entry error:', error);
    res.status(500).json({ error: 'Server error deleting business entry' });
  }
});

// @route   GET /api/business/:channelId/analytics
// @desc    Get detailed analytics for a channel
// @access  Private (Channel Members)
router.get('/:channelId/analytics', auth, checkChannelAccess, async (req, res) => {
  try {
    const channelId = req.params.channelId;
    const { period = '6months' } = req.query;
    
    let startDate = new Date();
    switch (period) {
      case '1month':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      case '3months':
        startDate.setMonth(startDate.getMonth() - 3);
        break;
      case '6months':
        startDate.setMonth(startDate.getMonth() - 6);
        break;
      case '1year':
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
      default:
        startDate.setMonth(startDate.getMonth() - 6);
    }
    
    // Get expense breakdown
    const expenseBreakdown = await BusinessEntry.aggregate([
      {
        $match: {
          channel: new mongoose.Types.ObjectId(channelId),
          entryType: 'expense',
          isActive: true,
          date: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$expenseCategory',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { total: -1 } }
    ]);
    
    // Get top customers (from sales)
    const topCustomers = await BusinessEntry.aggregate([
      {
        $match: {
          channel: new mongoose.Types.ObjectId(channelId),
          entryType: 'sale',
          isActive: true,
          date: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$customerName',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { total: -1 } },
      { $limit: 10 }
    ]);
    
    // Get asset breakdown
    const assetBreakdown = await BusinessEntry.aggregate([
      {
        $match: {
          channel: new mongoose.Types.ObjectId(channelId),
          entryType: 'asset',
          isActive: true
        }
      },
      {
        $group: {
          _id: '$assetType',
          total: { $sum: '$currentValue' },
          count: { $sum: 1 }
        }
      },
      { $sort: { total: -1 } }
    ]);
    
    // Get profit breakdown
    const profitBreakdown = await BusinessEntry.aggregate([
      {
        $match: {
          channel: new mongoose.Types.ObjectId(channelId),
          entryType: 'profit',
          isActive: true,
          date: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$profitType',
          total: { $sum: '$amount' },
          taxableTotal: { $sum: '$taxableAmount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { total: -1 } }
    ]);
    
    // Get member equity summary
    const memberEquitySummary = await BusinessEntry.aggregate([
      {
        $match: {
          channel: new mongoose.Types.ObjectId(channelId),
          entryType: 'member_equity',
          isActive: true
        }
      },
      {
        $group: {
          _id: '$memberName',
          totalInvestment: { $sum: '$investmentAmount' },
          totalEquity: { $sum: '$equityPercentage' },
          isFounder: { $first: '$isFounder' },
          memberEmail: { $first: '$memberEmail' },
          joinDate: { $first: '$joinDate' }
        }
      },
      { $sort: { totalInvestment: -1 } }
    ]);
    
    res.json({
      period,
      expenseBreakdown,
      topCustomers,
      assetBreakdown,
      profitBreakdown,
      memberEquitySummary
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({ error: 'Server error fetching analytics' });
  }
});

module.exports = router;