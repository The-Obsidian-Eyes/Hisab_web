const mongoose = require('mongoose');
const crypto = require('crypto');

const channelSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Channel name is required'],
    trim: true,
    minlength: [2, 'Channel name must be at least 2 characters long'],
    maxlength: [50, 'Channel name cannot exceed 50 characters']
  },
  inviteCode: {
    type: String,
    unique: true,
    required: true
  },
  admin: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['admin', 'member'],
      default: 'member'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }],
  description: {
    type: String,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Generate unique invite code before saving
channelSchema.pre('save', function(next) {
  if (!this.inviteCode) {
    this.inviteCode = crypto.randomBytes(4).toString('hex').toUpperCase();
  }
  next();
});

// Set default invite code for new documents
channelSchema.pre('validate', function(next) {
  if (this.isNew && !this.inviteCode) {
    this.inviteCode = crypto.randomBytes(4).toString('hex').toUpperCase();
  }
  next();
});

// Ensure invite code is unique
channelSchema.pre('save', async function(next) {
  if (this.isNew || this.isModified('inviteCode')) {
    let codeExists = true;
    let attempts = 0;
    const maxAttempts = 10;
    
    while (codeExists && attempts < maxAttempts) {
      const existingChannel = await this.constructor.findOne({ 
        inviteCode: this.inviteCode,
        _id: { $ne: this._id }
      });
      
      if (!existingChannel) {
        codeExists = false;
      } else {
        this.inviteCode = crypto.randomBytes(4).toString('hex').toUpperCase();
        attempts++;
      }
    }
    
    if (attempts >= maxAttempts) {
      return next(new Error('Unable to generate unique invite code'));
    }
  }
  next();
});

// Add admin as the first member when channel is created
channelSchema.pre('save', function(next) {
  if (this.isNew && this.admin) {
    this.members = [{
      user: this.admin,
      role: 'admin',
      joinedAt: new Date()
    }];
  }
  next();
});

// Virtual for member count
channelSchema.virtual('memberCount').get(function() {
  return this.members ? this.members.length : 0;
});

// Virtual for file count (will be populated by aggregation)
channelSchema.virtual('fileCount').get(function() {
  return this._fileCount || 0;
});

// Ensure virtuals are included in JSON
channelSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Channel', channelSchema);