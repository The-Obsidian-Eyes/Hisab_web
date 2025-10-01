const mongoose = require('mongoose');

const sectionSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Section name is required'],
    trim: true,
    minlength: [2, 'Section name must be at least 2 characters long'],
    maxlength: [50, 'Section name cannot exceed 50 characters']
  },
  description: {
    type: String,
    maxlength: [200, 'Description cannot exceed 200 characters'],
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
  type: {
    type: String,
    enum: ['expenses', 'members', 'sales', 'purchases', 'assets', 'profit', 'general', 'custom'],
    default: 'custom'
  },
  icon: {
    type: String,
    default: '📁'
  },
  color: {
    type: String,
    default: '#3B82F6' // Blue
  },
  isActive: {
    type: Boolean,
    default: true
  },
  // For storing section-specific data
  data: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  // Order for display
  order: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Compound index for channel and order
sectionSchema.index({ channel: 1, order: 1 });

// Pre-save middleware to set order
sectionSchema.pre('save', async function(next) {
  if (this.isNew && this.order === 0) {
    const lastSection = await this.constructor
      .findOne({ channel: this.channel })
      .sort({ order: -1 });
    
    this.order = lastSection ? lastSection.order + 1 : 1;
  }
  next();
});

// Virtual for item count (will be populated by aggregation if needed)
sectionSchema.virtual('itemCount').get(function() {
  return this._itemCount || 0;
});

// Ensure virtuals are included in JSON
sectionSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Section', sectionSchema);