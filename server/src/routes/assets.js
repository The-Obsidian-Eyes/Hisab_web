const express = require('express');
const router = express.Router();
const Asset = require('../models/Asset');
const Transaction = require('../models/Transaction');
const Channel = require('../models/Channel');
const auth = require('../middleware/auth');

// @route   GET /api/assets/:channelId
// @desc    Get all assets for a channel
// @access  Private
router.get('/:channelId', auth, async (req, res) => {
  try {
    const { channelId } = req.params;
    const { status = 'active', category, type, search, sortBy = 'purchaseDate', order = 'desc' } = req.query;
    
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
    
    if (category) {
      query.category = category;
    }
    
    if (type) {
      query.type = type;
    }
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { manufacturer: { $regex: search, $options: 'i' } },
        { model: { $regex: search, $options: 'i' } }
      ];
    }
    
    // Get assets
    const assets = await Asset.find(query)
      .populate('createdBy', 'username')
      .sort({ [sortBy]: order === 'desc' ? -1 : 1 });
    
    // Calculate totals
    const totals = await Asset.aggregate([
      { $match: { channel: channelId, status: 'active' } },
      {
        $group: {
          _id: null,
          totalAssets: { $sum: 1 },
          totalPurchaseValue: { $sum: '$purchasePrice' },
          totalCurrentValue: { $sum: '$currentValue' },
          totalDepreciation: { $sum: { $subtract: ['$purchasePrice', '$currentValue'] } }
        }
      }
    ]);
    
    // Get category breakdown
    const categoryBreakdown = await Asset.aggregate([
      { $match: { channel: channelId, status: 'active' } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          totalValue: { $sum: '$currentValue' },
          totalPurchasePrice: { $sum: '$purchasePrice' }
        }
      },
      { $sort: { totalValue: -1 } }
    ]);
    
    res.json({
      assets,
      totals: totals[0] || {
        totalAssets: 0,
        totalPurchaseValue: 0,
        totalCurrentValue: 0,
        totalDepreciation: 0
      },
      categoryBreakdown
    });
  } catch (error) {
    console.error('Get assets error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/assets/asset/:assetId
// @desc    Get single asset details
// @access  Private
router.get('/asset/:assetId', auth, async (req, res) => {
  try {
    const { assetId } = req.params;
    
    const asset = await Asset.findById(assetId)
      .populate('createdBy', 'username email')
      .populate('channel', 'name');
    
    if (!asset) {
      return res.status(404).json({ error: 'Asset not found' });
    }
    
    // Check access
    const channel = await Channel.findById(asset.channel._id);
    const isMember = channel.members.some(m => 
      m.user.toString() === req.user._id.toString()
    );
    
    if (!isMember) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Get related transactions
    const transactions = await Transaction.find({
      relatedAsset: assetId,
      status: 'completed'
    })
    .populate('createdBy', 'username')
    .sort({ transactionDate: -1 });
    
    // Calculate current depreciation
    const depreciation = asset.calculateDepreciation();
    const depreciationPercentage = asset.purchasePrice > 0 ? (depreciation / asset.purchasePrice) * 100 : 0;
    
    res.json({
      asset,
      transactions,
      analysis: {
        depreciation,
        depreciationPercentage,
        appreciationLoss: asset.purchasePrice - asset.currentValue,
        ageInMonths: Math.floor((Date.now() - asset.purchaseDate) / (1000 * 60 * 60 * 24 * 30)),
        maintenanceDue: asset.nextMaintenanceDate && asset.nextMaintenanceDate < Date.now(),
        insuranceExpired: asset.insuranceExpiry && asset.insuranceExpiry < Date.now()
      }
    });
  } catch (error) {
    console.error('Get asset details error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/assets
// @desc    Create new asset
// @access  Private
router.post('/', auth, async (req, res) => {
  try {
    const {
      channelId, name, description, category, type, purchasePrice, currentValue,
      depreciationRate, estimatedLifespan, purchaseDate, location, serialNumber,
      model, manufacturer, condition, insured, insuranceValue, insuranceExpiry,
      tags, notes
    } = req.body;
    
    // Validate required fields
    if (!channelId || !name || !purchasePrice || !currentValue || !purchaseDate) {
      return res.status(400).json({ 
        error: 'Channel ID, name, purchase price, current value, and purchase date are required' 
      });
    }
    
    // Check channel access and admin permissions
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
    
    // Create asset
    const asset = new Asset({
      name,
      description,
      channel: channelId,
      createdBy: req.user._id,
      category: category || 'other',
      type: type || 'fixed',
      purchasePrice,
      currentValue,
      depreciationRate: depreciationRate || 0,
      estimatedLifespan,
      purchaseDate: new Date(purchaseDate),
      location,
      serialNumber,
      model,
      manufacturer,
      condition: condition || 'good',
      insured: insured || false,
      insuranceValue,
      insuranceExpiry: insuranceExpiry ? new Date(insuranceExpiry) : null,
      tags,
      notes
    });
    
    // Add initial valuation to history
    asset.addValuation(currentValue, 'purchase', 'Initial purchase valuation', req.user._id);
    
    await asset.save();
    
    // Create asset purchase transaction
    const transaction = new Transaction({
      channel: channelId,
      createdBy: req.user._id,
      type: 'asset_purchase',
      category: 'asset',
      amount: purchasePrice,
      debitAccount: 'assets',
      creditAccount: 'cash',
      title: `Asset Purchase: ${name}`,
      description: `Purchase of ${name} - ${category}`,
      relatedAsset: asset._id,
      transactionDate: new Date(purchaseDate),
      paymentMethod: 'cash',
      status: 'completed'
    });
    
    await transaction.save();
    
    await asset.populate('createdBy', 'username');
    
    res.status(201).json({ asset, transaction });
  } catch (error) {
    console.error('Create asset error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PUT /api/assets/:assetId
// @desc    Update asset
// @access  Private
router.put('/:assetId', auth, async (req, res) => {
  try {
    const { assetId } = req.params;
    const updateData = req.body;
    
    const asset = await Asset.findById(assetId);
    if (!asset) {
      return res.status(404).json({ error: 'Asset not found' });
    }
    
    // Check admin access
    const channel = await Channel.findById(asset.channel);
    const userMember = channel.members.find(m => 
      m.user.toString() === req.user._id.toString()
    );
    
    if (!userMember || userMember.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    // If current value changed, add valuation entry
    if (updateData.currentValue && updateData.currentValue !== asset.currentValue) {
      asset.addValuation(
        updateData.currentValue, 
        'market_adjustment', 
        updateData.valuationNotes || 'Value updated',
        req.user._id
      );
    }
    
    // Update asset
    Object.assign(asset, updateData);
    
    await asset.save();
    
    await asset.populate('createdBy', 'username');
    
    res.json({ asset });
  } catch (error) {
    console.error('Update asset error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PUT /api/assets/:assetId/valuation
// @desc    Add new asset valuation
// @access  Private
router.put('/:assetId/valuation', auth, async (req, res) => {
  try {
    const { assetId } = req.params;
    const { value, reason, notes } = req.body;
    
    if (!value || !reason) {
      return res.status(400).json({ error: 'Value and reason are required' });
    }
    
    const asset = await Asset.findById(assetId);
    if (!asset) {
      return res.status(404).json({ error: 'Asset not found' });
    }
    
    // Check admin access
    const channel = await Channel.findById(asset.channel);
    const userMember = channel.members.find(m => 
      m.user.toString() === req.user._id.toString()
    );
    
    if (!userMember || userMember.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    // Add valuation
    asset.addValuation(value, reason, notes, req.user._id);
    await asset.save();
    
    // Create adjustment transaction if value changed
    if (value !== asset.currentValue) {
      const transaction = new Transaction({
        channel: asset.channel,
        createdBy: req.user._id,
        type: 'adjustment',
        category: 'asset',
        amount: Math.abs(value - asset.currentValue),
        debitAccount: value > asset.currentValue ? 'assets' : 'expenses',
        creditAccount: value > asset.currentValue ? 'retained_earnings' : 'assets',
        title: `Asset Revaluation: ${asset.name}`,
        description: `${reason} - ${notes || 'Asset revaluation'}`,
        relatedAsset: assetId,
        transactionDate: new Date(),
        status: 'completed'
      });
      
      await transaction.save();
    }
    
    res.json({ asset });
  } catch (error) {
    console.error('Asset valuation error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PUT /api/assets/:assetId/maintenance
// @desc    Update asset maintenance
// @access  Private
router.put('/:assetId/maintenance', auth, async (req, res) => {
  try {
    const { assetId } = req.params;
    const { maintenanceCost, maintenanceNotes, nextMaintenanceDate } = req.body;
    
    const asset = await Asset.findById(assetId);
    if (!asset) {
      return res.status(404).json({ error: 'Asset not found' });
    }
    
    // Check admin access
    const channel = await Channel.findById(asset.channel);
    const userMember = channel.members.find(m => 
      m.user.toString() === req.user._id.toString()
    );
    
    if (!userMember || userMember.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    // Update maintenance info
    asset.lastMaintenanceDate = new Date();
    asset.nextMaintenanceDate = nextMaintenanceDate ? new Date(nextMaintenanceDate) : null;
    asset.maintenanceCost = (asset.maintenanceCost || 0) + (maintenanceCost || 0);
    
    if (maintenanceNotes) {
      asset.notes = (asset.notes || '') + `\n[${new Date().toLocaleDateString()}] Maintenance: ${maintenanceNotes}`;
    }
    
    await asset.save();
    
    // Create maintenance expense transaction
    if (maintenanceCost && maintenanceCost > 0) {
      const transaction = new Transaction({
        channel: asset.channel,
        createdBy: req.user._id,
        type: 'expense',
        category: 'operational',
        amount: maintenanceCost,
        debitAccount: 'expenses',
        creditAccount: 'cash',
        title: `Maintenance: ${asset.name}`,
        description: maintenanceNotes || 'Asset maintenance',
        relatedAsset: assetId,
        transactionDate: new Date(),
        paymentMethod: 'cash',
        status: 'completed'
      });
      
      await transaction.save();
    }
    
    res.json({ asset });
  } catch (error) {
    console.error('Asset maintenance error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   DELETE /api/assets/:assetId
// @desc    Dispose of asset
// @access  Private
router.delete('/:assetId', auth, async (req, res) => {
  try {
    const { assetId } = req.params;
    const { reason, salePrice } = req.body;
    
    const asset = await Asset.findById(assetId);
    if (!asset) {
      return res.status(404).json({ error: 'Asset not found' });
    }
    
    // Check admin access
    const channel = await Channel.findById(asset.channel);
    const userMember = channel.members.find(m => 
      m.user.toString() === req.user._id.toString()
    );
    
    if (!userMember || userMember.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    // Update asset status
    asset.status = salePrice ? 'disposed' : 'lost';
    asset.notes = (asset.notes || '') + `\n[${new Date().toLocaleDateString()}] Disposed: ${reason || 'No reason provided'}`;
    
    await asset.save();
    
    // Create disposal transaction
    if (salePrice && salePrice > 0) {
      const transaction = new Transaction({
        channel: asset.channel,
        createdBy: req.user._id,
        type: 'asset_sale',
        category: 'asset',
        amount: salePrice,
        debitAccount: 'cash',
        creditAccount: 'assets',
        title: `Asset Sale: ${asset.name}`,
        description: `Sale of ${asset.name} - ${reason || 'Asset disposal'}`,
        relatedAsset: assetId,
        transactionDate: new Date(),
        status: 'completed'
      });
      
      await transaction.save();
    }
    
    res.json({ message: 'Asset disposed successfully', asset });
  } catch (error) {
    console.error('Asset disposal error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;