const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const FinancialService = require('../services/FinancialService');
const Entry = require('../models/Entry');
const Member = require('../models/MemberEnhanced');
const auth = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// Middleware to check channel access
const checkChannelAccess = async (req, res, next) => {
  try {
    // This would be implemented based on your existing channel access logic
    next();
  } catch (error) {
    res.status(403).json({ error: 'Access denied to channel' });
  }
};

/**
 * DASHBOARD MODULE API
 * Central financial overview and key metrics display
 */

// @route   GET /api/financial/dashboard/:channelId
// @desc    Get comprehensive financial dashboard
// @access  Private
router.get('/dashboard/:channelId', auth, checkChannelAccess, async (req, res) => {
  try {
    const { channelId } = req.params;
    const summary = await FinancialService.getFinancialSummary(channelId);
    
    res.json({
      success: true,
      data: summary
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// @route   GET /api/financial/profit-trend/:channelId
// @desc    Get historical profit analysis
// @access  Private
router.get('/profit-trend/:channelId', auth, checkChannelAccess, async (req, res) => {
  try {
    const { channelId } = req.params;
    const { months = 6 } = req.query;
    
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(endDate.getMonth() - parseInt(months));
    
    const entries = await Entry.getEntriesByPeriod(channelId, startDate, endDate);
    
    // Group by month and calculate profit trends
    const monthlyData = {};
    entries.forEach(entry => {
      const monthKey = entry.date.toISOString().substring(0, 7); // YYYY-MM
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { sales: 0, purchases: 0, expenses: 0, interest: 0 };
      }
      monthlyData[monthKey][entry.type] = (monthlyData[monthKey][entry.type] || 0) + entry.amount;
    });
    
    const trendData = Object.keys(monthlyData).map(month => ({
      month,
      ...monthlyData[month],
      grossProfit: monthlyData[month].sales - monthlyData[month].purchases,
      netProfit: monthlyData[month].sales - monthlyData[month].purchases - monthlyData[month].expenses + monthlyData[month].interest
    }));
    
    res.json({ success: true, data: trendData });
  } catch (error) {
    console.error('Profit trend error:', error);
    res.status(500).json({ error: 'Failed to fetch profit trend data' });
  }
});

/**
 * MEMBER MANAGEMENT MODULE API
 * Manage business partners and their equity
 */

// @route   GET /api/financial/members/:channelId
// @desc    Get all members with equity details
// @access  Private
router.get('/members/:channelId', auth, checkChannelAccess, async (req, res) => {
  try {
    const { channelId } = req.params;
    const members = await Member.find({ channel: new mongoose.Types.ObjectId(channelId), isActive: true });
    
    const memberDetails = await Promise.all(
      members.map(async (member) => {
        const summary = await FinancialService.getMemberFinancialSummary(member.id, channelId);
        return summary;
      })
    );
    
    const channelStats = await Member.getChannelMemberStats(channelId);
    
    res.json({
      success: true,
      data: {
        members: memberDetails,
        channelStats
      }
    });
  } catch (error) {
    console.error('Members list error:', error);
    res.status(500).json({ error: 'Failed to fetch members data' });
  }
});

// @route   POST /api/financial/members/:channelId
// @desc    Add new member
// @access  Private
router.post('/members/:channelId', [
  auth,
  checkChannelAccess,
  body('name').notEmpty().withMessage('Member name is required'),
  body('phone').notEmpty().withMessage('Phone number is required'),
  body('baseEquity').isNumeric().withMessage('Base equity must be a number')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    
    const { channelId } = req.params;
    const { name, phone, baseEquity, email, address, isFounder } = req.body;
    
    const member = await FinancialService.addMember(
      channelId,
      name,
      phone,
      parseFloat(baseEquity),
      req.user._id,
      { email, address, isFounder }
    );
    
    const memberSummary = await FinancialService.getMemberFinancialSummary(member.id, channelId);
    
    res.status(201).json({
      success: true,
      data: memberSummary
    });
  } catch (error) {
    console.error('Add member error:', error);
    res.status(500).json({ error: 'Failed to add member' });
  }
});

// @route   PUT /api/financial/members/:channelId/:memberId
// @desc    Update member details
// @access  Private
router.put('/members/:channelId/:memberId', [
  auth,
  checkChannelAccess
], async (req, res) => {
  try {
    const { channelId, memberId } = req.params;
    const updates = req.body;
    
    const member = await FinancialService.updateMember(memberId, channelId, updates);
    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }
    
    const memberSummary = await FinancialService.getMemberFinancialSummary(memberId, channelId);
    
    res.json({
      success: true,
      data: memberSummary
    });
  } catch (error) {
    console.error('Update member error:', error);
    res.status(500).json({ error: 'Failed to update member' });
  }
});

// @route   DELETE /api/financial/members/:channelId/:memberId
// @desc    Delete member
// @access  Private
router.delete('/members/:channelId/:memberId', auth, checkChannelAccess, async (req, res) => {
  try {
    const { channelId, memberId } = req.params;
    
    await FinancialService.deleteMember(memberId, channelId);
    
    res.json({
      success: true,
      message: 'Member deleted successfully'
    });
  } catch (error) {
    console.error('Delete member error:', error);
    res.status(400).json({ error: error.message || 'Failed to delete member' });
  }
});

// @route   GET /api/financial/members/:channelId/:memberId/equity-history
// @desc    Get member equity history
// @access  Private
router.get('/members/:channelId/:memberId/equity-history', auth, checkChannelAccess, async (req, res) => {
  try {
    const { channelId, memberId } = req.params;
    const history = await FinancialService.getMemberEquityHistory(memberId, channelId);
    
    res.json({
      success: true,
      data: history
    });
  } catch (error) {
    console.error('Member equity history error:', error);
    res.status(500).json({ error: 'Failed to fetch equity history' });
  }
});

/**
 * TRANSACTION MANAGEMENT API
 * Sales, Purchases, Expenses, Assets, Interest
 */

// @route   POST /api/financial/transactions/:channelId
// @desc    Add new transaction
// @access  Private
router.post('/transactions/:channelId', [
  auth,
  checkChannelAccess,
  body('type').isIn(['sale', 'purchase', 'expense', 'asset', 'interest', 'equity']).withMessage('Invalid transaction type'),
  body('amount').isNumeric().withMessage('Amount must be a number'),
  body('notes').optional().isLength({ max: 500 }).withMessage('Notes cannot exceed 500 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    
    const { channelId } = req.params;
    const { type, amount, notes, memberId, category, paymentMethod, date } = req.body;
    
    const transaction = await FinancialService.addTransaction(
      channelId,
      type,
      parseFloat(amount),
      notes,
      req.user._id,
      { memberId, category, paymentMethod, date }
    );
    
    res.status(201).json({
      success: true,
      data: transaction
    });
  } catch (error) {
    console.error('Add transaction error:', error);
    res.status(500).json({ error: 'Failed to add transaction' });
  }
});

// @route   GET /api/financial/transactions/:channelId
// @desc    Get all transactions with filtering
// @access  Private
router.get('/transactions/:channelId', auth, checkChannelAccess, async (req, res) => {
  try {
    const { channelId } = req.params;
    const { type, startDate, endDate, limit = 50 } = req.query;
    
    let transactions;
    if (type) {
      transactions = await FinancialService.getTransactionsByType(channelId, type, startDate, endDate);
    } else {
      transactions = await FinancialService.getAllTransactions(channelId, startDate, endDate);
    }
    
    // Apply limit
    transactions = transactions.slice(0, parseInt(limit));
    
    res.json({
      success: true,
      data: transactions
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

// @route   PUT /api/financial/transactions/:transactionId
// @desc    Update transaction
// @access  Private
router.put('/transactions/:transactionId', auth, async (req, res) => {
  try {
    const { transactionId } = req.params;
    const updates = req.body;
    
    const transaction = await FinancialService.updateTransaction(transactionId, updates);
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    
    res.json({
      success: true,
      data: transaction
    });
  } catch (error) {
    console.error('Update transaction error:', error);
    res.status(500).json({ error: 'Failed to update transaction' });
  }
});

// @route   DELETE /api/financial/transactions/:transactionId
// @desc    Delete transaction
// @access  Private
router.delete('/transactions/:transactionId', auth, async (req, res) => {
  try {
    const { transactionId } = req.params;
    
    await FinancialService.deleteTransaction(transactionId);
    
    res.json({
      success: true,
      message: 'Transaction deleted successfully'
    });
  } catch (error) {
    console.error('Delete transaction error:', error);
    res.status(500).json({ error: 'Failed to delete transaction' });
  }
});

/**
 * PROFIT DISTRIBUTION API
 */

// @route   GET /api/financial/profit-shares/:channelId
// @desc    Calculate profit shares for all members
// @access  Private
router.get('/profit-shares/:channelId', auth, checkChannelAccess, async (req, res) => {
  try {
    const { channelId } = req.params;
    const profitShares = await FinancialService.calculateProfitShares(channelId);
    
    res.json({
      success: true,
      data: profitShares
    });
  } catch (error) {
    console.error('Calculate profit shares error:', error);
    res.status(500).json({ error: 'Failed to calculate profit shares' });
  }
});

// @route   POST /api/financial/distribute-profits/:channelId
// @desc    Execute profit distribution
// @access  Private
router.post('/distribute-profits/:channelId', auth, checkChannelAccess, async (req, res) => {
  try {
    const { channelId } = req.params;
    const distributions = await FinancialService.distributeProfits(channelId, req.user._id);
    
    res.json({
      success: true,
      data: distributions,
      message: 'Profits distributed successfully'
    });
  } catch (error) {
    console.error('Distribute profits error:', error);
    res.status(500).json({ error: 'Failed to distribute profits' });
  }
});

/**
 * VALIDATION API
 */

// @route   GET /api/financial/validate/:channelId
// @desc    Validate financial data integrity
// @access  Private
router.get('/validate/:channelId', auth, checkChannelAccess, async (req, res) => {
  try {
    const { channelId } = req.params;
    
    const [
      equityValid,
      cashBalanceValid
    ] = await Promise.all([
      FinancialService.validateEquityDistribution(channelId),
      FinancialService.validateCashBalance(channelId)
    ]);
    
    res.json({
      success: true,
      data: {
        equityDistributionValid: equityValid,
        cashBalanceValid: cashBalanceValid,
        allValid: equityValid && cashBalanceValid
      }
    });
  } catch (error) {
    console.error('Validation error:', error);
    res.status(500).json({ error: 'Failed to validate financial data' });
  }
});

/**
 * REPORTING API
 */

// @route   GET /api/financial/reports/profit-loss/:channelId
// @desc    Generate profit & loss statement
// @access  Private
router.get('/reports/profit-loss/:channelId', auth, checkChannelAccess, async (req, res) => {
  try {
    const { channelId } = req.params;
    const { startDate, endDate } = req.query;
    
    const summary = await FinancialService.getFinancialSummary(channelId);
    
    const profitLossStatement = {
      revenue: {
        sales: summary.totalSales,
        interest: summary.totalInterest,
        total: summary.totalSales + summary.totalInterest
      },
      costOfGoodsSold: summary.totalPurchases,
      grossProfit: summary.grossProfit,
      operatingExpenses: summary.totalExpenses,
      netProfitBeforeSharing: summary.netProfitBeforeSharing,
      netProfitLoss: summary.netProfitLoss
    };
    
    res.json({
      success: true,
      data: profitLossStatement
    });
  } catch (error) {
    console.error('Profit loss report error:', error);
    res.status(500).json({ error: 'Failed to generate profit & loss statement' });
  }
});

// @route   GET /api/financial/reports/balance-sheet/:channelId
// @desc    Generate balance sheet
// @access  Private
router.get('/reports/balance-sheet/:channelId', auth, checkChannelAccess, async (req, res) => {
  try {
    const { channelId } = req.params;
    const summary = await FinancialService.getFinancialSummary(channelId);
    
    const balanceSheet = {
      assets: {
        cash: summary.cashBalance,
        fixedAssets: summary.totalAssets,
        total: summary.cashBalance + summary.totalAssets
      },
      equity: {
        baseEquity: summary.totalBaseEquity,
        retainedEarnings: summary.netProfitLoss,
        total: summary.totalEffectiveEquity
      }
    };
    
    res.json({
      success: true,
      data: balanceSheet
    });
  } catch (error) {
    console.error('Balance sheet report error:', error);
    res.status(500).json({ error: 'Failed to generate balance sheet' });
  }
});

module.exports = router;