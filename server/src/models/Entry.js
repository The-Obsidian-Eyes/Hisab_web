const mongoose = require('mongoose');

// Enhanced Entry Schema according to specification
const entrySchema = new mongoose.Schema({
  // Core identification - using microseconds timestamp as specified
  id: {
    type: String,
    required: true,
    unique: true,
    default: () => Date.now().toString() + Math.random().toString(36).substr(2, 9)
  },
  
  // Transaction details
  date: {
    type: Date,
    required: true,
    default: Date.now
  },
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [0, 'Amount cannot be negative']
  },
  
  // Entry type as per specification
  type: {
    type: String,
    enum: ['sale', 'purchase', 'expense', 'asset', 'interest', 'equity', 'cash'],
    required: true
  },
  
  // Optional linked member for equity transactions
  memberId: {
    type: String,
    required: function() { return this.type === 'equity'; }
  },
  
  // Transaction description/notes
  notes: {
    type: String,
    trim: true,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  },
  
  // Business context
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
  
  // Additional metadata
  category: {
    type: String,
    trim: true
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'bank_transfer', 'credit_card', 'check', 'other'],
    default: 'cash'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  
  // Audit trail
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Pre-save middleware to update timestamps
entrySchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Virtual for financial impact based on type
entrySchema.virtual('financialImpact').get(function() {
  const positiveTypes = ['sale', 'interest'];
  const negativeTypes = ['purchase', 'expense'];
  const neutralTypes = ['asset', 'equity', 'cash'];
  
  if (positiveTypes.includes(this.type)) return 'positive';
  if (negativeTypes.includes(this.type)) return 'negative';
  return 'neutral';
});

// Virtual for signed amount (positive/negative based on type)
entrySchema.virtual('signedAmount').get(function() {
  const negativeTypes = ['purchase', 'expense'];
  return negativeTypes.includes(this.type) ? -this.amount : this.amount;
});

// Static methods for financial calculations
entrySchema.statics.getTotalByType = function(channelId, type) {
  return this.aggregate([
    { $match: { channel: new mongoose.Types.ObjectId(channelId), type: type, isActive: true } },
    { $group: { _id: null, total: { $sum: '$amount' } } }
  ]).then(result => result.length > 0 ? result[0].total : 0);
};

entrySchema.statics.getFinancialSummary = async function(channelId) {
  const types = ['sale', 'purchase', 'expense', 'asset', 'interest', 'equity'];
  const summary = {};
  
  for (const type of types) {
    summary[type] = await this.getTotalByType(channelId, type);
  }
  
  // Calculate derived metrics
  summary.grossProfit = summary.sale - summary.purchase;
  summary.netProfitBeforeSharing = summary.grossProfit - summary.expense + summary.interest;
  summary.cashBalance = summary.sale + summary.interest - summary.purchase - summary.expense - summary.asset;
  
  return summary;
};

entrySchema.statics.getEntriesByPeriod = function(channelId, startDate, endDate, type = null) {
  const match = {
    channel: new mongoose.Types.ObjectId(channelId),
    isActive: true,
    date: { $gte: new Date(startDate), $lte: new Date(endDate) }
  };
  
  if (type) match.type = type;
  
  return this.find(match).sort({ date: -1 });
};

// Ensure virtuals are included in JSON
entrySchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Entry', entrySchema);