const mongoose = require('mongoose');

const memberSchema = new mongoose.Schema({
  // Basic Info
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  channel: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Channel',
    required: true
  },
  memberNumber: {
    type: String,
    unique: true,
    required: true
  },
  
  // Member Details
  name: {
    type: String,
    required: [true, 'Member name is required'],
    trim: true
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email']
  },
  phone: {
    type: String,
    trim: true
  },
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String
  },
  
  // Equity Information
  baseEquity: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  effectiveEquity: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  equityPercentage: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  totalInvestment: {
    type: Number,
    min: 0,
    default: 0
  },
  currentValue: {
    type: Number,
    min: 0,
    default: 0
  },
  profitLossShare: {
    type: Number,
    default: 0
  },
  
  // Status & Roles
  isFounder: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  hasVotingRights: {
    type: Boolean,
    default: true
  },
  role: {
    type: String,
    enum: ['founder', 'partner', 'investor', 'employee', 'advisor'],
    default: 'partner'
  },
  
  // Dates
  joinDate: {
    type: Date,
    default: Date.now
  },
  exitDate: Date,
  lastActivity: {
    type: Date,
    default: Date.now
  },
  
  // Additional Info
  notes: String,
  tags: [String],
  
  // Performance Metrics
  performance: {
    totalContributions: {
      type: Number,
      default: 0
    },
    totalWithdrawals: {
      type: Number,
      default: 0
    },
    profitReceived: {
      type: Number,
      default: 0
    },
    lossShare: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Generate unique member number
memberSchema.pre('save', async function(next) {
  if (this.isNew && !this.memberNumber) {
    const count = await this.constructor.countDocuments({ channel: this.channel });
    this.memberNumber = `MEM${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

// Update effective equity based on base equity and other factors
memberSchema.methods.calculateEffectiveEquity = function() {
  // This could include factors like vesting, performance bonuses, etc.
  this.effectiveEquity = this.baseEquity;
  return this.effectiveEquity;
};

// Calculate current member value
memberSchema.methods.calculateCurrentValue = function(totalBusinessValue) {
  this.currentValue = (totalBusinessValue * this.equityPercentage) / 100;
  return this.currentValue;
};

// Indexes
memberSchema.index({ channel: 1, isActive: 1 });
memberSchema.index({ user: 1, channel: 1 }, { unique: true });
memberSchema.index({ memberNumber: 1 }, { unique: true });

module.exports = mongoose.model('Member', memberSchema);