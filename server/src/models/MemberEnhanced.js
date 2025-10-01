const mongoose = require('mongoose');

// Enhanced Member Schema according to specification
const memberSchema = new mongoose.Schema({
  // Core identification
  id: {
    type: String,
    required: true,
    unique: true,
    default: () => 'member_' + Date.now().toString() + Math.random().toString(36).substr(2, 6)
  },
  
  // Basic member information
  name: {
    type: String,
    required: [true, 'Member name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
    match: [/^[\+]?[1-9][\d]{0,15}$/, 'Please enter a valid phone number']
  },
  
  // Initial capital contribution
  baseEquity: {
    type: Number,
    required: [true, 'Base equity is required'],
    min: [0, 'Base equity cannot be negative'],
    default: 0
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
  
  // Additional member details
  email: {
    type: String,
    trim: true,
    lowercase: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email']
  },
  address: {
    type: String,
    trim: true
  },
  joinDate: {
    type: Date,
    default: Date.now
  },
  
  // Member status
  isActive: {
    type: Boolean,
    default: true
  },
  isFounder: {
    type: Boolean,
    default: false
  },
  votingRights: {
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

// Pre-save middleware
memberSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Instance methods for equity calculations
memberSchema.methods.getBaseEquity = function() {
  return this.baseEquity;
};

memberSchema.methods.getEquityContributions = async function() {
  const Entry = mongoose.model('Entry');
  const contributions = await Entry.find({
    channel: this.channel,
    type: 'equity',
    memberId: this.id,
    isActive: true
  });
  
  return contributions.reduce((sum, entry) => sum + entry.amount, 0);
};

memberSchema.methods.getTotalBaseEquity = async function() {
  const Member = this.constructor;
  const members = await Member.find({ channel: this.channel, isActive: true });
  return members.reduce((sum, member) => sum + member.baseEquity, 0);
};

memberSchema.methods.getMemberBaseEquity = async function() {
  const equityContributions = await this.getEquityContributions();
  return this.baseEquity + equityContributions;
};

memberSchema.methods.getMemberProfitShare = async function() {
  const Entry = mongoose.model('Entry');
  const summary = await Entry.getFinancialSummary(this.channel);
  const totalBaseEquity = await this.getTotalBaseEquity();
  
  if (totalBaseEquity === 0) return 0;
  
  const equityPercentage = this.baseEquity / totalBaseEquity;
  return summary.netProfitBeforeSharing * equityPercentage;
};

memberSchema.methods.getMemberEffectiveEquity = async function() {
  const baseEquity = await this.getMemberBaseEquity();
  const profitShare = await this.getMemberProfitShare();
  return baseEquity + profitShare;
};

memberSchema.methods.getMemberEquityPercentage = async function() {
  const Member = this.constructor;
  const Entry = mongoose.model('Entry');
  
  // Get all members in the channel
  const members = await Member.find({ channel: this.channel, isActive: true });
  
  // Calculate total effective equity for all members
  let totalEffectiveEquity = 0;
  for (const member of members) {
    const effectiveEquity = await member.getMemberEffectiveEquity();
    totalEffectiveEquity += effectiveEquity;
  }
  
  if (totalEffectiveEquity === 0) return 0;
  
  const memberEffectiveEquity = await this.getMemberEffectiveEquity();
  return (memberEffectiveEquity / totalEffectiveEquity) * 100;
};

// Static methods for channel-wide calculations
memberSchema.statics.getChannelTotalBaseEquity = function(channelId) {
  return this.aggregate([
    { $match: { channel: new mongoose.Types.ObjectId(channelId), isActive: true } },
    { $group: { _id: null, total: { $sum: '$baseEquity' } } }
  ]).then(result => result.length > 0 ? result[0].total : 0);
};

memberSchema.statics.getChannelMemberStats = async function(channelId) {
  const members = await this.find({ channel: new mongoose.Types.ObjectId(channelId), isActive: true });
  const Entry = mongoose.model('Entry');
  
  const totalBaseEquity = await this.getChannelTotalBaseEquity(channelId);
  const totalEquityContributions = await Entry.getTotalByType(channelId, 'equity');
  const summary = await Entry.getFinancialSummary(channelId);
  
  const totalEffectiveEquity = totalBaseEquity + totalEquityContributions + summary.netProfitBeforeSharing;
  
  return {
    totalMembers: members.length,
    totalBaseEquity,
    totalEquityContributions,
    totalEffectiveEquity,
    avgBaseEquity: members.length > 0 ? totalBaseEquity / members.length : 0
  };
};

// Validation before deletion
memberSchema.pre('deleteOne', { document: true, query: false }, function(next) {
  // Validate that member can be deleted (positive equity, etc.)
  // This would contain business logic to prevent deletion if it would cause issues
  next();
});

module.exports = mongoose.model('MemberEnhanced', memberSchema);