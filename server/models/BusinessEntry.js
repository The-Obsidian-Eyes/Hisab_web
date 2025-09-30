const mongoose = require('mongoose');

// Business Entry Schema - Used for all section types
const businessEntrySchema = new mongoose.Schema({
  section: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Section',
    required: true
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
  
  // Common fields
  title: {
    type: String,
    required: [true, 'Entry title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [0, 'Amount cannot be negative'],
    validate: {
      validator: function(value) {
        return value > 0;
      },
      message: 'Amount must be greater than 0'
    }
  },
  date: {
    type: Date,
    required: true,
    default: Date.now
  },
  
  // Entry type specific fields
  entryType: {
    type: String,
    enum: ['expense', 'member_equity', 'sale', 'purchase', 'asset', 'profit'],
    required: true
  },
  
  // For expenses
  expenseCategory: {
    type: String,
    enum: ['office_rent', 'utilities', 'supplies', 'marketing', 'travel', 'meals', 'software', 'equipment', 'other'],
    required: function() { return this.entryType === 'expense'; }
  },
  
  // For member equity
  memberName: {
    type: String,
    trim: true,
    required: function() { return this.entryType === 'member_equity'; }
  },
  memberEmail: {
    type: String,
    trim: true,
    lowercase: true
  },
  memberPhone: {
    type: String,
    trim: true
  },
  memberAddress: {
    type: String,
    trim: true
  },
  equityPercentage: {
    type: Number,
    min: 0,
    max: 100,
    required: function() { return this.entryType === 'member_equity'; }
  },
  investmentAmount: {
    type: Number,
    min: 0,
    required: function() { return this.entryType === 'member_equity'; }
  },
  equityType: {
    type: String,
    enum: ['initial_investment', 'additional_capital', 'sweat_equity', 'reinvestment', 'other'],
    required: function() { return this.entryType === 'member_equity'; }
  },
  isFounder: {
    type: Boolean,
    default: false
  },
  joinDate: {
    type: Date,
    default: Date.now
  },
  votingRights: {
    type: Boolean,
    default: true
  },
  
  // For sales
  customerName: {
    type: String,
    trim: true
  },
  customerEmail: {
    type: String,
    trim: true,
    lowercase: true
  },
  productService: {
    type: String,
    trim: true
  },
  quantity: {
    type: Number,
    min: 0,
    default: 1
  },
  unitPrice: {
    type: Number,
    min: 0
  },
  
  // For purchases
  supplierName: {
    type: String,
    trim: true
  },
  supplierEmail: {
    type: String,
    trim: true,
    lowercase: true
  },
  itemName: {
    type: String,
    trim: true
  },
  purchaseCategory: {
    type: String,
    enum: ['raw_materials', 'inventory', 'equipment', 'supplies', 'services', 'other'],
    required: function() { return this.entryType === 'purchase'; }
  },
  
  // For assets
  assetName: {
    type: String,
    trim: true,
    required: function() { return this.entryType === 'asset'; }
  },
  assetType: {
    type: String,
    enum: ['equipment', 'furniture', 'vehicle', 'property', 'technology', 'inventory', 'cash', 'investment', 'other'],
    required: function() { return this.entryType === 'asset'; }
  },
  currentValue: {
    type: Number,
    min: 0,
    required: function() { return this.entryType === 'asset'; }
  },
  purchaseDate: {
    type: Date
  },
  depreciationRate: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  
  // For profits
  profitType: {
    type: String,
    enum: ['net_profit', 'gross_profit', 'dividend', 'capital_gain', 'interest', 'rental', 'other'],
    required: function() { return this.entryType === 'profit'; }
  },
  profitSource: {
    type: String,
    trim: true
  },
  taxableAmount: {
    type: Number,
    min: 0,
    default: function() { return this.amount; }
  },
  
  // Payment and status fields
  paymentMethod: {
    type: String,
    enum: ['cash', 'bank_transfer', 'credit_card', 'debit_card', 'cheque', 'online', 'other'],
    default: 'cash'
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'cancelled', 'refunded'],
    default: 'completed'
  },
  
  // Reference to related entries (for tracking relationships)
  relatedEntries: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'BusinessEntry'
  }],
  
  // Tags for better organization
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  
  // Attachments (receipts, invoices, etc.)
  attachments: [{
    filename: String,
    fileId: mongoose.Schema.Types.ObjectId,
    uploadDate: {
      type: Date,
      default: Date.now
    }
  }],
  
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes for better performance
businessEntrySchema.index({ section: 1, date: -1 });
businessEntrySchema.index({ channel: 1, entryType: 1 });
businessEntrySchema.index({ createdBy: 1, date: -1 });

// Virtual for calculated depreciated value (for assets)
businessEntrySchema.virtual('depreciatedValue').get(function() {
  if (this.entryType === 'asset' && this.purchaseDate && this.depreciationRate > 0) {
    const yearsOwned = (Date.now() - this.purchaseDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
    const depreciation = (this.amount * this.depreciationRate / 100) * yearsOwned;
    return Math.max(0, this.amount - depreciation);
  }
  return this.currentValue || this.amount;
});

// Virtual for profit margin (for sales)
businessEntrySchema.virtual('profitMargin').get(function() {
  if (this.entryType === 'sale' && this.unitPrice && this.quantity) {
    // This would need to be calculated against purchase costs
    // For now, return basic calculation
    return this.amount; // Total sale amount
  }
  return 0;
});

// Static methods for business analytics
businessEntrySchema.statics.getChannelSummary = async function(channelId) {
  const summary = await this.aggregate([
    { $match: { channel: new mongoose.Types.ObjectId(channelId), isActive: true } },
    {
      $group: {
        _id: '$entryType',
        total: { $sum: '$amount' },
        count: { $sum: 1 },
        avgAmount: { $avg: '$amount' }
      }
    }
  ]);
  
  return summary.reduce((acc, item) => {
    acc[item._id] = {
      total: item.total,
      count: item.count,
      average: item.avgAmount
    };
    return acc;
  }, {});
};

businessEntrySchema.statics.getMonthlyTrends = async function(channelId, months = 6) {
  const startDate = new Date();
  startDate.setMonth(startDate.getMonth() - months);
  
  return await this.aggregate([
    {
      $match: {
        channel: new mongoose.Types.ObjectId(channelId),
        isActive: true,
        date: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: {
          year: { $year: '$date' },
          month: { $month: '$date' },
          type: '$entryType'
        },
        total: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    },
    {
      $sort: { '_id.year': 1, '_id.month': 1 }
    }
  ]);
};

// Ensure virtuals are included in JSON
businessEntrySchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('BusinessEntry', businessEntrySchema);