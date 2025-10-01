const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  transactionNumber: {
    type: String,
    unique: true,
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
  type: {
    type: String,
    enum: ['cash_in', 'cash_out', 'expense', 'revenue'],
    required: true
  },
  description: {
    type: String,
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  date: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Add instance method to get transaction impact on balance
transactionSchema.methods.getBalanceImpact = function() {
  switch (this.type) {
    case 'cash_in':
    case 'revenue':
      return this.amount; // Positive impact
    case 'cash_out':
    case 'expense':
      return -this.amount; // Negative impact
    default:
      return 0;
  }
};

// Static method to calculate channel balance
transactionSchema.statics.getChannelBalance = async function(channelId) {
  const transactions = await this.find({ channel: channelId });
  return transactions.reduce((balance, transaction) => {
    return balance + transaction.getBalanceImpact();
  }, 0);
};

const Transaction = mongoose.model('Transaction', transactionSchema);

module.exports = Transaction;
