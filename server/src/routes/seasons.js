const express = require('express');
const router = express.Router();
const Season = require('../models/Season');
const Member = require('../models/Member');
const Transaction = require('../models/Transaction');
const Channel = require('../models/Channel');
const auth = require('../middleware/auth');
const mongoose = require('mongoose');

// @route   GET /api/seasons/:channelId
// @desc    Get all seasons for a channel
// @access  Private
router.get('/:channelId', auth, async (req, res) => {
  try {
    const { channelId } = req.params;
    const { status = 'all', sortBy = 'startDate', order = 'desc' } = req.query;
    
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
    
    const seasons = await Season.find(query)
      .populate('createdBy', 'username')
      .populate('closedBy', 'username')
      .populate('initialEquitySnapshot.member', 'name memberNumber')
      .populate('finalEquitySnapshot.member', 'name memberNumber')
      .sort({ [sortBy]: order === 'desc' ? -1 : 1 });
    
    // Get current active season
    const activeSeason = await Season.findOne({ channel: channelId, status: 'active' });
    
    res.json({
      seasons,
      activeSeason,
      totalSeasons: seasons.length
    });
  } catch (error) {
    console.error('Get seasons error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/seasons/season/:seasonId
// @desc    Get single season details
// @access  Private
router.get('/season/:seasonId', auth, async (req, res) => {
  try {
    const { seasonId } = req.params;
    
    const season = await Season.findById(seasonId)
      .populate('channel', 'name')
      .populate('createdBy', 'username email')
      .populate('closedBy', 'username')
      .populate('initialEquitySnapshot.member', 'name memberNumber email')
      .populate('finalEquitySnapshot.member', 'name memberNumber email');
    
    if (!season) {
      return res.status(404).json({ error: 'Season not found' });
    }
    
    // Check access
    const channel = await Channel.findById(season.channel._id);
    const isMember = channel.members.some(m => 
      m.user.toString() === req.user._id.toString()
    );
    
    if (!isMember) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Get season transactions
    const transactions = await Transaction.find({
      season: seasonId,
      status: 'completed'
    })
    .populate('createdBy', 'username')
    .populate('relatedMember', 'name memberNumber')
    .populate('relatedAsset', 'name category')
    .sort({ transactionDate: -1 })
    .limit(100);
    
    // Calculate real-time summary if season is active
    if (season.status === 'active') {
      await season.calculateSummary();
      await season.save();
    }
    
    res.json({
      season,
      transactions,
      transactionCount: transactions.length
    });
  } catch (error) {
    console.error('Get season details error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/seasons
// @desc    Start new season
// @access  Private
router.post('/', auth, async (req, res) => {
  try {
    const {
      channelId, name, description, startDate, resetConfig, targets
    } = req.body;
    
    // Validate required fields
    if (!channelId || !name || !startDate) {
      return res.status(400).json({ 
        error: 'Channel ID, name, and start date are required' 
      });
    }
    
    // Check admin access
    const channel = await Channel.findById(channelId);
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }
    
    const userMember = channel.members.find(member => 
      member.user.toString() === req.user._id.toString()
    );
    
    if (!userMember || userMember.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    // Check if there's already an active season
    const activeSeason = await Season.findOne({ 
      channel: channelId, 
      status: 'active' 
    });
    
    if (activeSeason) {
      return res.status(400).json({ 
        error: 'There is already an active season. Please close it first.' 
      });
    }
    
    // Default reset configuration
    const defaultResetConfig = {
      preserveAssets: true,
      updateBaseEquity: true,
      clearTransactionHistory: false,
      clearNonAssetEntries: true,
      retainMemberData: true,
      ...resetConfig
    };
    
    // Start new season
    const newSeason = await Season.startNewSeason(
      channelId,
      {
        name,
        description,
        startDate: new Date(startDate),
        resetConfig: defaultResetConfig,
        targets: targets || {}
      },
      defaultResetConfig,
      req.user._id
    );
    
    await newSeason.populate([
      { path: 'createdBy', select: 'username' },
      { path: 'initialEquitySnapshot.member', select: 'name memberNumber' }
    ]);
    
    res.status(201).json({ 
      season: newSeason,
      message: 'New season started successfully' 
    });
  } catch (error) {
    console.error('Start season error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PUT /api/seasons/:seasonId
// @desc    Update season
// @access  Private
router.put('/:seasonId', auth, async (req, res) => {
  try {
    const { seasonId } = req.params;
    const updateData = req.body;
    
    const season = await Season.findById(seasonId);
    if (!season) {
      return res.status(404).json({ error: 'Season not found' });
    }
    
    // Check admin access
    const channel = await Channel.findById(season.channel);
    const userMember = channel.members.find(m => 
      m.user.toString() === req.user._id.toString()
    );
    
    if (!userMember || userMember.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    // Can't edit completed seasons except for notes
    if (season.status === 'completed' && Object.keys(updateData).some(key => key !== 'notes')) {
      return res.status(400).json({ error: 'Cannot edit completed seasons' });
    }
    
    // Update season
    Object.assign(season, updateData);
    await season.save();
    
    res.json({ season });
  } catch (error) {
    console.error('Update season error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PUT /api/seasons/:seasonId/close
// @desc    Close season
// @access  Private
router.put('/:seasonId/close', auth, async (req, res) => {
  try {
    const { seasonId } = req.params;
    const { closureNotes } = req.body;
    
    const season = await Season.findById(seasonId);
    if (!season) {
      return res.status(404).json({ error: 'Season not found' });
    }
    
    // Check admin access
    const channel = await Channel.findById(season.channel);
    const userMember = channel.members.find(m => 
      m.user.toString() === req.user._id.toString()
    );
    
    if (!userMember || userMember.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    if (season.status !== 'active') {
      return res.status(400).json({ error: 'Only active seasons can be closed' });
    }
    
    // Calculate final summary
    await season.calculateSummary();
    
    // Create final equity snapshot
    const members = await Member.find({ 
      channel: season.channel, 
      isActive: true 
    });
    
    season.finalEquitySnapshot = members.map(member => ({
      member: member._id,
      baseEquity: member.baseEquity,
      equityPercentage: member.equityPercentage,
      totalInvestment: member.totalInvestment,
      profitShare: 0, // Will be calculated during profit distribution
      lossShare: 0
    }));
    
    // Close season
    season.status = 'completed';
    season.endDate = new Date();
    season.closedBy = req.user._id;
    season.closedDate = new Date();
    season.closureNotes = closureNotes;
    
    await season.save();
    
    await season.populate([
      { path: 'closedBy', select: 'username' },
      { path: 'finalEquitySnapshot.member', select: 'name memberNumber' }
    ]);
    
    res.json({ 
      season,
      message: 'Season closed successfully' 
    });
  } catch (error) {
    console.error('Close season error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/seasons/:seasonId/distribute-profit
// @desc    Distribute profit among members
// @access  Private
router.post('/:seasonId/distribute-profit', auth, async (req, res) => {
  try {
    const { seasonId } = req.params;
    const { 
      distributionMethod = 'equity_based', // equity_based, equal, custom
      customDistribution = {},
      retainedPercentage = 0,
      notes 
    } = req.body;
    
    const season = await Season.findById(seasonId).populate('channel');
    if (!season) {
      return res.status(404).json({ error: 'Season not found' });
    }
    
    // Check admin access
    const channel = await Channel.findById(season.channel);
    const userMember = channel.members.find(m => 
      m.user.toString() === req.user._id.toString()
    );
    
    if (!userMember || userMember.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    // Calculate current summary
    await season.calculateSummary();
    
    const { netProfit } = season.summary;
    
    if (netProfit <= 0) {
      return res.status(400).json({ error: 'No profit available for distribution' });
    }
    
    // Calculate retained earnings
    const retainedAmount = (netProfit * retainedPercentage) / 100;
    const distributableProfit = netProfit - retainedAmount;
    
    if (distributableProfit <= 0) {
      return res.status(400).json({ error: 'No profit available after retained earnings' });
    }
    
    // Get active members
    const members = await Member.find({ 
      channel: season.channel, 
      isActive: true 
    });
    
    if (members.length === 0) {
      return res.status(400).json({ error: 'No active members found' });
    }
    
    // Calculate distribution
    let distribution = [];
    
    switch (distributionMethod) {
      case 'equity_based':
        const totalEquity = members.reduce((sum, member) => sum + member.equityPercentage, 0);
        distribution = members.map(member => ({
          member: member._id,
          memberName: member.name,
          equityPercentage: member.equityPercentage,
          amount: (distributableProfit * member.equityPercentage) / totalEquity
        }));
        break;
        
      case 'equal':
        const equalAmount = distributableProfit / members.length;
        distribution = members.map(member => ({
          member: member._id,
          memberName: member.name,
          equityPercentage: member.equityPercentage,
          amount: equalAmount
        }));
        break;
        
      case 'custom':
        distribution = members.map(member => ({
          member: member._id,
          memberName: member.name,
          equityPercentage: member.equityPercentage,
          amount: customDistribution[member._id.toString()] || 0
        }));
        
        // Validate custom distribution doesn't exceed available profit
        const totalCustom = distribution.reduce((sum, item) => sum + item.amount, 0);
        if (totalCustom > distributableProfit) {
          return res.status(400).json({ 
            error: 'Custom distribution exceeds available profit' 
          });
        }
        break;
        
      default:
        return res.status(400).json({ error: 'Invalid distribution method' });
    }
    
    // Create distribution transactions
    const transactions = [];
    
    for (const item of distribution) {
      if (item.amount > 0) {
        const transaction = new Transaction({
          channel: season.channel,
          createdBy: req.user._id,
          type: 'profit_distribution',
          category: 'distribution',
          amount: item.amount,
          debitAccount: 'retained_earnings',
          creditAccount: 'distributions',
          title: `Profit Distribution - ${item.memberName}`,
          description: `${distributionMethod} profit distribution for ${season.name}`,
          relatedMember: item.member,
          season: seasonId,
          transactionDate: new Date(),
          paymentMethod: 'cash',
          notes,
          status: 'completed'
        });
        
        await transaction.save();
        transactions.push(transaction);
        
        // Update member performance
        const member = await Member.findById(item.member);
        if (member) {
          member.performance.profitReceived += item.amount;
          member.lastActivity = new Date();
          await member.save();
        }
      }
    }
    
    // Create retained earnings transaction if any
    if (retainedAmount > 0) {
      const retainedTransaction = new Transaction({
        channel: season.channel,
        createdBy: req.user._id,
        type: 'adjustment',
        category: 'adjustment',
        amount: retainedAmount,
        debitAccount: 'revenue',
        creditAccount: 'retained_earnings',
        title: `Retained Earnings - ${season.name}`,
        description: `${retainedPercentage}% of profit retained for ${season.name}`,
        season: seasonId,
        transactionDate: new Date(),
        status: 'completed'
      });
      
      await retainedTransaction.save();
      transactions.push(retainedTransaction);
    }
    
    // Update season summary
    season.summary.profitDistributed = distributableProfit;
    season.summary.retainedEarnings = retainedAmount;
    
    // Update final equity snapshot with profit shares
    season.finalEquitySnapshot = season.finalEquitySnapshot.map(snapshot => {
      const distItem = distribution.find(d => d.member.toString() === snapshot.member.toString());
      return {
        ...snapshot,
        profitShare: distItem ? distItem.amount : 0
      };
    });
    
    await season.save();
    
    res.json({
      message: 'Profit distributed successfully',
      distribution,
      transactions,
      summary: {
        totalProfit: netProfit,
        distributedAmount: distributableProfit,
        retainedAmount,
        transactionCount: transactions.length
      }
    });
  } catch (error) {
    console.error('Distribute profit error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/seasons/:channelId/analytics
// @desc    Get seasonal analytics
// @access  Private
router.get('/:channelId/analytics', auth, async (req, res) => {
  try {
    const { channelId } = req.params;
    const { period = '12' } = req.query; // months
    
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
    
    const periodMonths = parseInt(period);
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - periodMonths);
    
    // Get seasons in period
    const seasons = await Season.find({
      channel: channelId,
      startDate: { $gte: startDate }
    })
    .sort({ startDate: 1 });
    
    // Calculate trends
    const trends = {
      revenue: [],
      profit: [],
      assets: [],
      equity: [],
      profitMargin: []
    };
    
    seasons.forEach(season => {
      const summary = season.summary;
      trends.revenue.push({
        season: season.name,
        date: season.startDate,
        value: summary.totalRevenue
      });
      trends.profit.push({
        season: season.name,
        date: season.startDate,
        value: summary.netProfit
      });
      trends.assets.push({
        season: season.name,
        date: season.startDate,
        value: summary.totalAssets
      });
      trends.equity.push({
        season: season.name,
        date: season.startDate,
        value: summary.totalEquity
      });
      trends.profitMargin.push({
        season: season.name,
        date: season.startDate,
        value: season.performance.profitMargin
      });
    });
    
    // Calculate growth rates
    const calculateGrowth = (data) => {
      if (data.length < 2) return 0;
      const latest = data[data.length - 1].value;
      const previous = data[data.length - 2].value;
      return previous > 0 ? ((latest - previous) / previous) * 100 : 0;
    };
    
    const growthRates = {
      revenue: calculateGrowth(trends.revenue),
      profit: calculateGrowth(trends.profit),
      assets: calculateGrowth(trends.assets),
      equity: calculateGrowth(trends.equity)
    };
    
    // Performance metrics
    const totalRevenue = seasons.reduce((sum, s) => sum + s.summary.totalRevenue, 0);
    const totalProfit = seasons.reduce((sum, s) => sum + s.summary.netProfit, 0);
    const avgProfitMargin = seasons.length > 0 ? 
      seasons.reduce((sum, s) => sum + s.performance.profitMargin, 0) / seasons.length : 0;
    
    res.json({
      trends,
      growthRates,
      performance: {
        totalRevenue,
        totalProfit,
        avgProfitMargin,
        totalSeasons: seasons.length,
        profitableSeasons: seasons.filter(s => s.summary.netProfit > 0).length
      },
      seasons: seasons.map(s => ({
        _id: s._id,
        name: s.name,
        startDate: s.startDate,
        endDate: s.endDate,
        status: s.status,
        summary: s.summary,
        performance: s.performance
      }))
    });
  } catch (error) {
    console.error('Get seasonal analytics error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;