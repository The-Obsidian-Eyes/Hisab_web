const mongoose = require('mongoose');

const assetSchema = new mongoose.Schema({
  // Basic Info
  name: {
    type: String,
    required: [true, 'Asset name is required'],
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  channel: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Channel',
    required: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Asset Classification
  category: {
    type: String,
    enum: [
      'real_estate', 'equipment', 'vehicles', 'technology', 'furniture',
      'inventory', 'intellectual_property', 'investments', 'cash_equivalents', 'other'
    ],
    default: 'other'
  },
  type: {
    type: String,
    enum: ['fixed', 'current', 'intangible'],
    default: 'fixed'
  },
  
  // Financial Information
  purchasePrice: {
    type: Number,
    min: 0,
    required: [true, 'Purchase price is required']
  },
  currentValue: {
    type: Number,
    min: 0,
    required: [true, 'Current value is required']
  },
  depreciationRate: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  estimatedLifespan: {
    type: Number,
    min: 0 // in months
  },
  
  // Dates
  purchaseDate: {
    type: Date,
    required: [true, 'Purchase date is required']
  },
  lastValuationDate: {
    type: Date,
    default: Date.now
  },
  
  // Location & Details
  location: {
    type: String,
    trim: true
  },
  serialNumber: {
    type: String,
    trim: true
  },
  model: {
    type: String,
    trim: true
  },
  manufacturer: {
    type: String,
    trim: true
  },
  
  // Status
  status: {
    type: String,
    enum: ['active', 'disposed', 'lost', 'damaged', 'maintenance'],
    default: 'active'
  },
  condition: {
    type: String,
    enum: ['excellent', 'good', 'fair', 'poor'],
    default: 'good'
  },
  
  // Insurance & Legal
  insured: {
    type: Boolean,
    default: false
  },
  insuranceValue: {
    type: Number,
    min: 0
  },
  insuranceExpiry: Date,
  
  // Maintenance
  lastMaintenanceDate: Date,
  nextMaintenanceDate: Date,
  maintenanceCost: {
    type: Number,
    min: 0,
    default: 0
  },
  
  // Additional Info
  tags: [String],
  notes: String,
  documents: [{
    name: String,
    url: String,
    type: {
      type: String,
      enum: ['invoice', 'warranty', 'insurance', 'manual', 'certificate', 'other']
    }
  }],
  
  // Valuation History
  valuationHistory: [{
    value: {
      type: Number,
      required: true
    },
    date: {
      type: Date,
      default: Date.now
    },
    reason: {
      type: String,
      enum: ['purchase', 'appreciation', 'depreciation', 'market_adjustment', 'damage', 'improvement', 'professional_valuation']
    },
    notes: String,
    valuedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }]
}, {
  timestamps: true
});

// Calculate depreciation
assetSchema.methods.calculateDepreciation = function() {
  if (this.depreciationRate === 0 || !this.estimatedLifespan) return 0;
  
  const monthsSincePurchase = Math.floor((Date.now() - this.purchaseDate) / (1000 * 60 * 60 * 24 * 30));
  const monthlyDepreciation = (this.purchasePrice * this.depreciationRate / 100) / 12;
  
  return Math.min(monthlyDepreciation * monthsSincePurchase, this.purchasePrice);
};

// Update current value based on depreciation
assetSchema.methods.updateCurrentValue = function() {
  const depreciation = this.calculateDepreciation();
  this.currentValue = Math.max(0, this.purchasePrice - depreciation);
  return this.currentValue;
};

// Add valuation entry
assetSchema.methods.addValuation = function(value, reason, notes, userId) {
  this.valuationHistory.push({
    value,
    reason,
    notes,
    valuedBy: userId
  });
  this.currentValue = value;
  this.lastValuationDate = new Date();
};

// Indexes
assetSchema.index({ channel: 1, status: 1 });
assetSchema.index({ category: 1, type: 1 });
assetSchema.index({ 'valuationHistory.date': -1 });

module.exports = mongoose.model('Asset', assetSchema);