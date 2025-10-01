const mongoose = require('mongoose');

const seasonSchema = new mongoose.Schema({
  // Basic Info
  name: {
    type: String,
    required: [true, 'Season name is required'],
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
  
  // Season Period
  startDate: {
    type: Date,
    required: [true, 'Season start date is required']
  },
  endDate: {
    type: Date
  },
  
  // Status
  status: {
    type: String,
    enum: ['active', 'completed', 'archived'],
    default: 'active'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  
  // Financial Summary (calculated at season end)
  summary: {
    totalRevenue: {
      type: Number,
      default: 0
    },
    totalExpenses: {
      type: Number,
      default: 0
    },
    totalAssets: {
      type: Number,
      default: 0
    },
    totalEquity: {
      type: Number,
      default: 0
    },
    totalCash: {
      type: Number,
      default: 0
    },
    netProfit: {
      type: Number,
      default: 0
    },
    profitDistributed: {
      type: Number,
      default: 0
    },
    retainedEarnings: {
      type: Number,
      default: 0
    }
  },
  
  // Member Equity at Season Start
  initialEquitySnapshot: [{
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Member',
      required: true
    },
    baseEquity: {
      type: Number,
      required: true
    },
    equityPercentage: {
      type: Number,
      required: true
    },
    totalInvestment: {
      type: Number,
      required: true
    }
  }],
  
  // Final Member Equity (calculated at season end)
  finalEquitySnapshot: [{
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Member',
      required: true
    },
    baseEquity: {
      type: Number,
      required: true
    },
    equityPercentage: {
      type: Number,
      required: true
    },
    totalInvestment: {
      type: Number,
      required: true
    },
    profitShare: {
      type: Number,
      default: 0
    },
    lossShare: {
      type: Number,
      default: 0
    }
  }],
  
  // Reset Configuration
  resetConfig: {
    preserveAssets: {
      type: Boolean,
      default: true
    },
    updateBaseEquity: {
      type: Boolean,
      default: true
    },
    clearTransactionHistory: {
      type: Boolean,
      default: false
    },
    clearNonAssetEntries: {
      type: Boolean,
      default: true
    },
    retainMemberData: {
      type: Boolean,
      default: true
    }
  },
  
  // Goals & Targets
  targets: {
    revenueTarget: {
      type: Number,
      default: 0
    },
    profitTarget: {
      type: Number,
      default: 0
    },
    assetTarget: {
      type: Number,
      default: 0
    },
    memberTarget: {
      type: Number,
      default: 0
    }
  },
  
  // Performance Metrics
  performance: {
    revenueGrowth: {
      type: Number,
      default: 0
    },
    profitMargin: {
      type: Number,
      default: 0
    },
    roi: {
      type: Number,
      default: 0
    },
    expenseRatio: {
      type: Number,
      default: 0
    }
  },
  
  // Additional Info
  notes: String,
  tags: [String],
  
  // Closure Information
  closedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  closedDate: Date,
  closureNotes: String
}, {
  timestamps: true
});

// Calculate season summary
seasonSchema.methods.calculateSummary = async function() {
  const Transaction = mongoose.model('Transaction');
  
  // Get all transactions for this season
  const transactions = await Transaction.find({
    channel: this.channel,
    season: this._id,
    status: 'completed',
    isReversed: false
  });
  
  let totalRevenue = 0;
  let totalExpenses = 0;
  let totalCash = 0;
  
  transactions.forEach(transaction => {
    switch (transaction.type) {
      case 'revenue':
        totalRevenue += transaction.amount;
        totalCash += transaction.amount;
        break;
      case 'expense':
        totalExpenses += transaction.amount;
        totalCash -= transaction.amount;
        break;
      case 'equity_investment':
        totalCash += transaction.amount;
        break;
      case 'cash_in':
        totalCash += transaction.amount;
        break;
      case 'cash_out':
        totalCash -= transaction.amount;
        break;
    }
  });
  
  // Get assets for this season
  const Asset = mongoose.model('Asset');
  const assets = await Asset.find({
    channel: this.channel,
    status: 'active'
  });
  
  const totalAssets = assets.reduce((sum, asset) => sum + asset.currentValue, 0);
  
  // Get member equity
  const Member = mongoose.model('Member');
  const members = await Member.find({
    channel: this.channel,
    isActive: true
  });
  
  const totalEquity = members.reduce((sum, member) => sum + member.totalInvestment, 0);
  
  // Calculate profit
  const netProfit = totalRevenue - totalExpenses;
  
  // Update summary
  this.summary = {
    totalRevenue,
    totalExpenses,
    totalAssets,
    totalEquity,
    totalCash,
    netProfit,
    profitDistributed: this.summary.profitDistributed || 0,
    retainedEarnings: netProfit - (this.summary.profitDistributed || 0)
  };
  
  // Calculate performance metrics
  this.performance = {
    revenueGrowth: 0, // Would need previous season data
    profitMargin: totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0,
    roi: totalEquity > 0 ? (netProfit / totalEquity) * 100 : 0,
    expenseRatio: totalRevenue > 0 ? (totalExpenses / totalRevenue) * 100 : 0
  };
  
  return this.summary;
};

// Start new season
seasonSchema.statics.startNewSeason = async function(channelId, seasonData, resetConfig, userId) {
  // Close current active season
  await this.updateMany(
    { channel: channelId, status: 'active' },
    { status: 'completed', endDate: new Date() }
  );
  
  // Create snapshot of current member equity
  const Member = mongoose.model('Member');
  const members = await Member.find({ channel: channelId, isActive: true });
  
  const equitySnapshot = members.map(member => ({
    member: member._id,
    baseEquity: member.baseEquity,
    equityPercentage: member.equityPercentage,
    totalInvestment: member.totalInvestment
  }));
  
  // Create new season
  const newSeason = new this({
    ...seasonData,
    channel: channelId,
    createdBy: userId,
    initialEquitySnapshot: equitySnapshot,
    status: 'active'
  });
  
  await newSeason.save();
  
  // Apply reset logic if configured
  if (resetConfig) {
    if (resetConfig.updateBaseEquity) {
      // Update base equity to effective equity
      await Member.updateMany(
        { channel: channelId, isActive: true },
        { $set: { baseEquity: '$effectiveEquity' } }
      );
    }
    
    if (resetConfig.clearTransactionHistory) {
      const Transaction = mongoose.model('Transaction');
      await Transaction.updateMany(
        { channel: channelId, season: { $ne: newSeason._id } },
        { $set: { season: null } }
      );
    }
  }
  
  return newSeason;
};

// Indexes
seasonSchema.index({ channel: 1, status: 1 });
seasonSchema.index({ startDate: -1, endDate: -1 });
seasonSchema.index({ channel: 1, isActive: 1 });

module.exports = mongoose.model('Season', seasonSchema);