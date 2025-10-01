const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const Member = require('../models/Member');
const Asset = require('../models/Asset');
const Channel = require('../models/Channel');
const auth = require('../middleware/auth');
const mongoose = require('mongoose');

// @route   GET /api/transactions/:channelId
// @desc    Get all transactions for a channel
// @access  Private
router.get('/:channelId', auth, async (req, res) => {
  try {
    const { channelId } = req.params;
    const { 
      type, category, status = 'completed', search, 
      startDate, endDate, memberId, assetId,
      sortBy = 'transactionDate', order = 'desc',
      page = 1, limit = 50
    } = req.query;
    
    // Check channel access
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
      query.status = status;
    }
    
    if (type) {
      query.type = type;
    }
    
    if (category) {
      query.category = category;
    }
    
    if (memberId) {
      query.relatedMember = memberId;
    }
    
    if (assetId) {
      query.relatedAsset = assetId;
    }
    
    if (startDate || endDate) {
      query.transactionDate = {};
      if (startDate) query.transactionDate.$gte = new Date(startDate);
      if (endDate) query.transactionDate.$lte = new Date(endDate);
    }
    
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { transactionNumber: { $regex: search, $options: 'i' } },
        { reference: { $regex: search, $options: 'i' } }
      ];
    }
    
    // Execute query with pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [transactions, totalCount] = await Promise.all([
      Transaction.find(query)
        .populate('createdBy', 'username')
        .populate('relatedMember', 'name memberNumber')
        .populate('relatedAsset', 'name category')
        .populate('approvedBy', 'username')
        .sort({ [sortBy]: order === 'desc' ? -1 : 1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Transaction.countDocuments(query)
    ]);
    
    // Calculate summary
    const summary = await Transaction.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalTransactions: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
          totalDebits: { $sum: '$debitAmount' },
          totalCredits: { $sum: '$creditAmount' }
        }
      }
    ]);
    
    // Get type breakdown
    const typeBreakdown = await Transaction.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' }
        }
      },
      { $sort: { totalAmount: -1 } }
    ]);
    
    const totalPages = Math.ceil(totalCount / parseInt(limit));
    
    res.json({
      transactions,
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalCount,
        hasNext: parseInt(page) < totalPages,
        hasPrev: parseInt(page) > 1
      },
      summary: summary[0] || {
        totalTransactions: 0,
        totalAmount: 0,
        totalDebits: 0,
        totalCredits: 0
      },
      typeBreakdown
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/transactions/transaction/:transactionId
// @desc    Get single transaction details
// @access  Private
router.get('/transaction/:transactionId', auth, async (req, res) => {
  try {
    const { transactionId } = req.params;
    
    const transaction = await Transaction.findById(transactionId)
      .populate('createdBy', 'username email')
      .populate('relatedMember', 'name memberNumber email')
      .populate('relatedAsset', 'name category currentValue')
      .populate('approvedBy', 'username')
      .populate('reversedBy', 'username')
      .populate('channel', 'name');
    
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    
    // Check channel access
    const channel = await Channel.findById(transaction.channel._id);
    const isMember = channel.members.some(m => 
      m.user.toString() === req.user._id.toString()
    );
    
    if (!isMember) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Get related transactions
    const relatedTransactions = await Transaction.find({
      $or: [
        { relatedTransaction: transactionId },
        { _id: transaction.relatedTransaction }
      ]
    })
    .populate('createdBy', 'username')
    .sort({ transactionDate: -1 });
    
    res.json({
      transaction,
      relatedTransactions,
      validation: {
        isDoubleEntryValid: transaction.validateDoubleEntry(),
        isReversed: transaction.isReversed,
        canReverse: !transaction.isReversed && transaction.status === 'completed'
      }
    });
  } catch (error) {
    console.error('Get transaction details error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/transactions
// @desc    Create new transaction
// @access  Private
router.post('/', auth, async (req, res) => {
  try {
    const {
      channelId, type, category, amount, debitAccount, creditAccount,
      title, description, reference, relatedMember, relatedAsset,
      transactionDate, paymentMethod, paymentReference, taxable,
      taxAmount, taxRate, requiresApproval, tags, notes
    } = req.body;
    
    // Validate required fields
    if (!channelId || !type || !category || !amount || !debitAccount || !creditAccount || !title) {
      return res.status(400).json({ 
        error: 'Channel ID, type, category, amount, accounts, and title are required' 
      });
    }
    
    // Check channel access
    const channel = await Channel.findById(channelId);
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }
    
    const userMember = channel.members.find(member => 
      member.user.toString() === req.user._id.toString()
    );
    
    if (!userMember) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // For certain transaction types, require admin access
    const adminRequiredTypes = ['profit_distribution', 'adjustment', 'equity_investment', 'equity_withdrawal'];
    if (adminRequiredTypes.includes(type) && userMember.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required for this transaction type' });
    }
    
    // Validate related entities
    if (relatedMember) {
      const member = await Member.findById(relatedMember);
      if (!member || member.channel.toString() !== channelId) {
        return res.status(400).json({ error: 'Invalid related member' });
      }
    }
    
    if (relatedAsset) {
      const asset = await Asset.findById(relatedAsset);
      if (!asset || asset.channel.toString() !== channelId) {
        return res.status(400).json({ error: 'Invalid related asset' });
      }
    }
    
    // Create transaction
    const transaction = new Transaction({
      channel: channelId,
      createdBy: req.user._id,
      type,
      category,
      amount: Math.abs(amount),
      debitAccount,
      creditAccount,
      title,
      description,
      reference,
      relatedMember,
      relatedAsset,
      transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
      paymentMethod: paymentMethod || 'cash',
      paymentReference,
      taxable: taxable || false,
      taxAmount: taxAmount || 0,
      taxRate: taxRate || 0,
      requiresApproval: requiresApproval || false,
      tags,
      notes,
      status: requiresApproval ? 'pending' : 'completed'
    });
    
    // Validate double entry
    if (!transaction.validateDoubleEntry()) {
      return res.status(400).json({ error: 'Invalid double entry: debit and credit amounts must be equal and accounts must be different' });
    }
    
    await transaction.save();
    
    // Update related entities if transaction is completed
    if (transaction.status === 'completed') {
      await updateRelatedEntities(transaction);
    }
    
    await transaction.populate([
      { path: 'createdBy', select: 'username' },
      { path: 'relatedMember', select: 'name memberNumber' },
      { path: 'relatedAsset', select: 'name category' }
    ]);
    
    res.status(201).json({ transaction });
  } catch (error) {
    console.error('Create transaction error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PUT /api/transactions/:transactionId
// @desc    Update transaction
// @access  Private
router.put('/:transactionId', auth, async (req, res) => {
  try {
    const { transactionId } = req.params;
    const updateData = req.body;
    
    const transaction = await Transaction.findById(transactionId);
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    
    // Check if user can edit
    const channel = await Channel.findById(transaction.channel);
    const userMember = channel.members.find(m => 
      m.user.toString() === req.user._id.toString()
    );
    
    const canEdit = userMember && (
      userMember.role === 'admin' || 
      transaction.createdBy.toString() === req.user._id.toString()
    );
    
    if (!canEdit) {
      return res.status(403).json({ error: 'Permission denied' });
    }
    
    // Can't edit completed transactions without admin access
    if (transaction.status === 'completed' && userMember.role !== 'admin') {
      return res.status(403).json({ error: 'Cannot edit completed transactions' });
    }
    
    // Can't edit reversed transactions
    if (transaction.isReversed) {
      return res.status(400).json({ error: 'Cannot edit reversed transactions' });
    }
    
    // Update transaction
    Object.assign(transaction, updateData);
    
    // Validate double entry if accounts or amount changed
    if (updateData.debitAccount || updateData.creditAccount || updateData.amount) {
      if (!transaction.validateDoubleEntry()) {
        return res.status(400).json({ error: 'Invalid double entry' });
      }
    }
    
    await transaction.save();
    
    // Update related entities if transaction is completed
    if (transaction.status === 'completed') {
      await updateRelatedEntities(transaction);
    }
    
    await transaction.populate([
      { path: 'createdBy', select: 'username' },
      { path: 'relatedMember', select: 'name memberNumber' },
      { path: 'relatedAsset', select: 'name category' }
    ]);
    
    res.json({ transaction });
  } catch (error) {
    console.error('Update transaction error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PUT /api/transactions/:transactionId/approve
// @desc    Approve pending transaction
// @access  Private
router.put('/:transactionId/approve', auth, async (req, res) => {
  try {
    const { transactionId } = req.params;
    
    const transaction = await Transaction.findById(transactionId);
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    
    // Check admin access
    const channel = await Channel.findById(transaction.channel);
    const userMember = channel.members.find(m => 
      m.user.toString() === req.user._id.toString()
    );
    
    if (!userMember || userMember.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    if (transaction.status !== 'pending') {
      return res.status(400).json({ error: 'Only pending transactions can be approved' });
    }
    
    // Approve transaction
    transaction.status = 'completed';
    transaction.approvedBy = req.user._id;
    transaction.approvedDate = new Date();
    
    await transaction.save();
    
    // Update related entities
    await updateRelatedEntities(transaction);
    
    res.json({ transaction, message: 'Transaction approved successfully' });
  } catch (error) {
    console.error('Approve transaction error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PUT /api/transactions/:transactionId/reverse
// @desc    Reverse transaction
// @access  Private
router.put('/:transactionId/reverse', auth, async (req, res) => {
  try {
    const { transactionId } = req.params;
    const { reason } = req.body;
    
    if (!reason) {
      return res.status(400).json({ error: 'Reversal reason is required' });
    }
    
    const transaction = await Transaction.findById(transactionId);
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    
    // Check admin access
    const channel = await Channel.findById(transaction.channel);
    const userMember = channel.members.find(m => 
      m.user.toString() === req.user._id.toString()
    );
    
    if (!userMember || userMember.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    if (transaction.status !== 'completed') {
      return res.status(400).json({ error: 'Only completed transactions can be reversed' });
    }
    
    if (transaction.isReversed) {
      return res.status(400).json({ error: 'Transaction is already reversed' });
    }
    
    // Create reversal transaction
    const reversalTransaction = new Transaction({
      channel: transaction.channel,
      createdBy: req.user._id,
      type: transaction.type,
      category: transaction.category,
      amount: transaction.amount,
      debitAccount: transaction.creditAccount, // Swap accounts
      creditAccount: transaction.debitAccount,
      title: `REVERSAL: ${transaction.title}`,
      description: `Reversal of transaction ${transaction.transactionNumber}: ${reason}`,
      reference: `REV-${transaction.transactionNumber}`,
      relatedMember: transaction.relatedMember,
      relatedAsset: transaction.relatedAsset,
      relatedTransaction: transaction._id,
      transactionDate: new Date(),
      paymentMethod: transaction.paymentMethod,
      status: 'completed'
    });
    
    await reversalTransaction.save();
    
    // Mark original transaction as reversed
    transaction.reverse(reason, req.user._id);
    await transaction.save();
    
    res.json({ 
      transaction, 
      reversalTransaction,
      message: 'Transaction reversed successfully' 
    });
  } catch (error) {
    console.error('Reverse transaction error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/transactions/:channelId/ledger
// @desc    Get ledger (trial balance)
// @access  Private
router.get('/:channelId/ledger', auth, async (req, res) => {
  try {
    const { channelId } = req.params;
    const { startDate, endDate } = req.query;
    
    // Check channel access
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
    
    // Build date filter
    let dateFilter = {};
    if (startDate || endDate) {
      dateFilter.transactionDate = {};
      if (startDate) dateFilter.transactionDate.$gte = new Date(startDate);
      if (endDate) dateFilter.transactionDate.$lte = new Date(endDate);
    }
    
    // Get account balances
    const ledger = await Transaction.aggregate([
      { 
        $match: { 
          channel: new mongoose.Types.ObjectId(channelId),
          status: 'completed',
          isReversed: false,
          ...dateFilter
        } 
      },
      {
        $group: {
          _id: '$debitAccount',
          debits: { $sum: '$debitAmount' },
          credits: { $sum: 0 }
        }
      },
      {
        $unionWith: {
          coll: 'transactions',
          pipeline: [
            { 
              $match: { 
                channel: new mongoose.Types.ObjectId(channelId),
                status: 'completed',
                isReversed: false,
                ...dateFilter
              } 
            },
            {
              $group: {
                _id: '$creditAccount',
                debits: { $sum: 0 },
                credits: { $sum: '$creditAmount' }
              }
            }
          ]
        }
      },
      {
        $group: {
          _id: '$_id',
          totalDebits: { $sum: '$debits' },
          totalCredits: { $sum: '$credits' }
        }
      },
      {
        $addFields: {
          balance: { $subtract: ['$totalDebits', '$totalCredits'] },
          accountType: {
            $switch: {
              branches: [
                { case: { $in: ['$_id', ['assets', 'expenses']] }, then: 'debit' },
                { case: { $in: ['$_id', ['equity', 'revenue', 'liabilities']] }, then: 'credit' }
              ],
              default: 'debit'
            }
          }
        }
      },
      { $sort: { '_id': 1 } }
    ]);
    
    // Calculate totals
    const totals = ledger.reduce((acc, account) => {
      acc.totalDebits += account.totalDebits;
      acc.totalCredits += account.totalCredits;
      return acc;
    }, { totalDebits: 0, totalCredits: 0 });
    
    const isBalanced = Math.abs(totals.totalDebits - totals.totalCredits) < 0.01;
    
    res.json({
      ledger,
      totals,
      isBalanced
    });
  } catch (error) {
    console.error('Get ledger error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Helper function to update related entities when transaction is completed
async function updateRelatedEntities(transaction) {
  try {
    // Update member investment if equity transaction
    if (transaction.relatedMember && ['equity_investment', 'equity_withdrawal'].includes(transaction.type)) {
      const member = await Member.findById(transaction.relatedMember);
      if (member) {
        if (transaction.type === 'equity_investment') {
          member.totalInvestment += transaction.amount;
        } else {
          member.totalInvestment = Math.max(0, member.totalInvestment - transaction.amount);
        }
        member.lastActivity = new Date();
        await member.save();
      }
    }
    
    // Update asset value if asset transaction
    if (transaction.relatedAsset && transaction.type === 'asset_purchase') {
      const asset = await Asset.findById(transaction.relatedAsset);
      if (asset && !asset.purchasePrice) {
        asset.purchasePrice = transaction.amount;
        asset.currentValue = transaction.amount;
        await asset.save();
      }
    }
  } catch (error) {
    console.error('Error updating related entities:', error);
  }
}

module.exports = router;