const express = require('express');
const Channel = require('../models/Channel');
const User = require('../models/User');
const Section = require('../models/Section');
const auth = require('../middleware/auth');
const { checkChannelAccess, checkAdminAccess } = require('../middleware/channelAccess');
const validator = require('validator');

const router = express.Router();

// @route   POST /api/channels/create
// @desc    Create a new channel
// @access  Private
router.post('/create', auth, async (req, res) => {
  try {
    const { name, description } = req.body;
    const userId = req.user._id;

    // Validation
    if (!name) {
      return res.status(400).json({ error: 'Channel name is required' });
    }

    if (name.length < 2 || name.length > 50) {
      return res.status(400).json({ error: 'Channel name must be between 2 and 50 characters' });
    }

    // Sanitize inputs
    const sanitizedName = validator.escape(name.trim());
    const sanitizedDescription = description ? validator.escape(description.trim()) : '';

    // Create channel
    const channel = new Channel({
      name: sanitizedName,
      description: sanitizedDescription,
      admin: userId
    });

    await channel.save();

    // Create 6 initial sections automatically
    const initialSections = [
      {
        name: 'Expenses',
        description: 'Track all business expenses and costs',
        type: 'expenses',
        icon: '💰',
        color: '#EF4444',
        channel: channel._id,
        createdBy: userId
      },
      {
        name: 'Members & Equities',
        description: 'Manage team members and their equity shares',
        type: 'members',
        icon: '👥',
        color: '#10B981',
        channel: channel._id,
        createdBy: userId
      },
      {
        name: 'Sales',
        description: 'Record all sales transactions and revenue',
        type: 'sales',
        icon: '📈',
        color: '#059669',
        channel: channel._id,
        createdBy: userId
      },
      {
        name: 'Purchases',
        description: 'Track inventory purchases and supplies',
        type: 'purchases',
        icon: '🛒',
        color: '#F59E0B',
        channel: channel._id,
        createdBy: userId
      },
      {
        name: 'Assets',
        description: 'Manage business assets and valuations',
        type: 'assets',
        icon: '🏢',
        color: '#8B5CF6',
        channel: channel._id,
        createdBy: userId
      },
      {
        name: 'Profit & Income',
        description: 'Track business profits and income sources',
        type: 'profit',
        icon: '💎',
        color: '#06B6D4',
        channel: channel._id,
        createdBy: userId
      }
    ];

    // Create all initial sections
    await Section.insertMany(initialSections);

    // Add channel to user's channels list
    await User.findByIdAndUpdate(userId, {
      $addToSet: {
        channels: {
          channelId: channel._id,
          role: 'admin',
          joinedAt: new Date()
        }
      }
    });

    res.status(201).json({
      message: 'Channel created successfully',
      channel: {
        _id: channel._id,
        name: channel.name,
        description: channel.description,
        inviteCode: channel.inviteCode,
        memberCount: channel.memberCount,
        createdAt: channel.createdAt
      }
    });
  } catch (error) {
    console.error('Create channel error:', error);
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ error: messages.join('. ') });
    }
    
    res.status(500).json({ error: 'Server error creating channel' });
  }
});

// @route   POST /api/channels/join
// @desc    Join a channel using invite code
// @access  Private
router.post('/join', auth, async (req, res) => {
  try {
    const { inviteCode } = req.body;
    const userId = req.user._id;

    // Validation
    if (!inviteCode) {
      return res.status(400).json({ error: 'Invite code is required' });
    }

    // Find channel by invite code
    const channel = await Channel.findOne({ 
      inviteCode: inviteCode.toUpperCase().trim(),
      isActive: true 
    });

    if (!channel) {
      return res.status(404).json({ error: 'Invalid invite code' });
    }

    // Check if user is already a member
    const isAlreadyMember = channel.members.some(member => 
      member.user.toString() === userId.toString()
    );

    if (isAlreadyMember) {
      return res.status(400).json({ error: 'You are already a member of this channel' });
    }

    // Add user to channel members
    channel.members.push({
      user: userId,
      role: 'member',
      joinedAt: new Date()
    });

    await channel.save();

    // Add channel to user's channels list
    await User.findByIdAndUpdate(userId, {
      $addToSet: {
        channels: {
          channelId: channel._id,
          role: 'member',
          joinedAt: new Date()
        }
      }
    });

    res.json({
      message: 'Successfully joined the channel',
      channel: {
        _id: channel._id,
        name: channel.name,
        description: channel.description,
        memberCount: channel.memberCount
      }
    });
  } catch (error) {
    console.error('Join channel error:', error);
    res.status(500).json({ error: 'Server error joining channel' });
  }
});

// @route   GET /api/channels/user
// @desc    Get all channels for the current user
// @access  Private
router.get('/user', auth, async (req, res) => {
  try {
    const userId = req.user._id;

    // Get user's channels with aggregation to include file count
    const channels = await Channel.aggregate([
      {
        $match: {
          'members.user': userId,
          isActive: true
        }
      },
      {
        $lookup: {
          from: 'fs.files',
          localField: '_id',
          foreignField: 'metadata.channelId',
          as: 'files'
        }
      },
      {
        $addFields: {
          fileCount: { $size: '$files' },
          isAdmin: {
            $in: [userId, {
              $map: {
                input: {
                  $filter: {
                    input: '$members',
                    cond: { $eq: ['$$this.role', 'admin'] }
                  }
                },
                as: 'member',
                in: '$$member.user'
              }
            }]
          }
        }
      },
      {
        $project: {
          _id: 1,
          name: 1,
          description: 1,
          inviteCode: 1,
          memberCount: { $size: '$members' },
          fileCount: 1,
          isAdmin: 1,
          createdAt: 1
        }
      },
      {
        $sort: { createdAt: -1 }
      }
    ]);

    res.json({ channels });
  } catch (error) {
    console.error('Get user channels error:', error);
    res.status(500).json({ error: 'Server error fetching channels' });
  }
});

// @route   GET /api/channels/:channelId
// @desc    Get channel details
// @access  Private (Channel members only)
router.get('/:channelId', auth, checkChannelAccess, async (req, res) => {
  try {
    const channel = req.channel;
    const userRole = req.userRole;

    // Populate member details
    await channel.populate('members.user', 'username createdAt');
    await channel.populate('admin', 'username');

    const channelData = {
      _id: channel._id,
      name: channel.name,
      description: channel.description,
      inviteCode: userRole === 'admin' ? channel.inviteCode : undefined,
      isAdmin: userRole === 'admin',
      admin: channel.admin,
      members: channel.members.map(member => ({
        _id: member.user._id,
        username: member.user.username,
        role: member.role,
        joinedAt: member.joinedAt
      })),
      memberCount: channel.memberCount,
      createdAt: channel.createdAt
    };

    res.json({ channel: channelData });
  } catch (error) {
    console.error('Get channel details error:', error);
    res.status(500).json({ error: 'Server error fetching channel details' });
  }
});

// @route   PUT /api/channels/:channelId
// @desc    Update channel details
// @access  Private (Admin only)
router.put('/:channelId', auth, checkChannelAccess, checkAdminAccess, async (req, res) => {
  try {
    const { name, description } = req.body;
    const channel = req.channel;

    const updates = {};
    
    if (name) {
      if (name.length < 2 || name.length > 50) {
        return res.status(400).json({ error: 'Channel name must be between 2 and 50 characters' });
      }
      updates.name = validator.escape(name.trim());
    }
    
    if (description !== undefined) {
      updates.description = description ? validator.escape(description.trim()) : '';
    }

    const updatedChannel = await Channel.findByIdAndUpdate(
      channel._id,
      updates,
      { new: true, runValidators: true }
    );

    res.json({
      message: 'Channel updated successfully',
      channel: updatedChannel
    });
  } catch (error) {
    console.error('Update channel error:', error);
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ error: messages.join('. ') });
    }
    
    res.status(500).json({ error: 'Server error updating channel' });
  }
});

// @route   DELETE /api/channels/:channelId/members/:memberId
// @desc    Remove member from channel
// @access  Private (Admin only)
router.delete('/:channelId/members/:memberId', auth, checkChannelAccess, checkAdminAccess, async (req, res) => {
  try {
    const { memberId } = req.params;
    const channel = req.channel;

    // Cannot remove admin
    if (channel.admin.toString() === memberId) {
      return res.status(400).json({ error: 'Cannot remove channel admin' });
    }

    // Remove member from channel
    channel.members = channel.members.filter(member => 
      member.user.toString() !== memberId
    );

    await channel.save();

    // Remove channel from user's channels list
    await User.findByIdAndUpdate(memberId, {
      $pull: { channels: { channelId: channel._id } }
    });

    res.json({ message: 'Member removed successfully' });
  } catch (error) {
    console.error('Remove member error:', error);
    res.status(500).json({ error: 'Server error removing member' });
  }
});

// @route   DELETE /api/channels/:channelId
// @desc    Delete channel
// @access  Private (Admin only)
router.delete('/:channelId', auth, checkChannelAccess, checkAdminAccess, async (req, res) => {
  try {
    const channel = req.channel;

    // Mark channel as inactive instead of deleting
    await Channel.findByIdAndUpdate(channel._id, { isActive: false });

    // Remove channel from all users' channels lists
    await User.updateMany(
      { 'channels.channelId': channel._id },
      { $pull: { channels: { channelId: channel._id } } }
    );

    res.json({ message: 'Channel deleted successfully' });
  } catch (error) {
    console.error('Delete channel error:', error);
    res.status(500).json({ error: 'Server error deleting channel' });
  }
});

// @route   GET /api/channels/:channelId/statistics
// @desc    Get channel-wide statistics (all entries across all sections)
// @access  Private (Channel members only)
router.get('/:channelId/statistics', auth, checkChannelAccess, async (req, res) => {
  try {
    const channelId = req.params.channelId;
    const BusinessEntry = require('../models/BusinessEntry');
    
    // Get all entries for this channel across all sections
    const allEntries = await BusinessEntry.find({
      channel: channelId,
      isActive: true
    }).select('amount date createdAt entryType');
    
    // Calculate statistics with proper financial logic
    const totalEntries = allEntries.length;
    
    // Calculate net total: Income types (+) vs Expense types (-)
    const totalAmount = allEntries.reduce((sum, entry) => {
      const amount = entry.amount || 0;
      // Income entries: sales, member_equity, profit, asset sales
      if (['sale', 'member_equity', 'profit'].includes(entry.entryType)) {
        return sum + amount;
      }
      // Expense entries: expenses, purchases
      else if (['expense', 'purchase'].includes(entry.entryType)) {
        return sum - amount;
      }
      // Assets are neutral (investment, not income/expense)
      return sum;
    }, 0);
    
    // Calculate average of absolute amounts (for meaningful average)
    const averageAmount = totalEntries > 0 ? 
      allEntries.reduce((sum, entry) => sum + Math.abs(entry.amount || 0), 0) / totalEntries : 0;
    
    // Calculate this month's entries
    const now = new Date();
    const thisMonthEntries = allEntries.filter(entry => {
      const entryDate = new Date(entry.date || entry.createdAt);
      return entryDate.getMonth() === now.getMonth() && 
             entryDate.getFullYear() === now.getFullYear();
    }).length;
    
    res.json({
      totalEntries,
      totalAmount,
      averageAmount,
      thisMonth: thisMonthEntries
    });
  } catch (error) {
    console.error('Get channel statistics error:', error);
    res.status(500).json({ error: 'Server error fetching channel statistics' });
  }
});

module.exports = router;