const express = require('express');
const Section = require('../models/Section');
const Channel = require('../models/Channel');
const auth = require('../middleware/auth');
const { checkChannelAccess } = require('../middleware/channelAccess');

const router = express.Router();

// @route   GET /api/sections/channel/:channelId
// @desc    Get all sections for a channel
// @access  Private (Channel Members)
router.get('/channel/:channelId', auth, checkChannelAccess, async (req, res) => {
  try {
    const sections = await Section.find({ 
      channel: req.params.channelId, 
      isActive: true 
    })
    .populate('createdBy', 'username')
    .sort({ order: 1 });

    res.json(sections);
  } catch (error) {
    console.error('Get sections error:', error);
    res.status(500).json({ error: 'Server error fetching sections' });
  }
});

// @route   POST /api/sections
// @desc    Create a new section
// @access  Private (Channel Members)
router.post('/', auth, async (req, res) => {
  try {
    const { name, description, channelId, type, icon, color } = req.body;

    // Validation
    if (!name || !channelId) {
      return res.status(400).json({ error: 'Section name and channel ID are required' });
    }

    // Check if user has access to the channel
    const channel = await Channel.findById(channelId);
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    const isMember = channel.members.some(member => 
      member.user.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this channel' });
    }

    // Check if section with same name already exists in this channel
    const existingSection = await Section.findOne({
      channel: channelId,
      name: { $regex: new RegExp(`^${name.trim()}$`, 'i') },
      isActive: true
    });

    if (existingSection) {
      return res.status(400).json({ error: 'A section with this name already exists in this channel' });
    }

    // Create section
    const section = new Section({
      name: name.trim(),
      description: description?.trim(),
      channel: channelId,
      createdBy: req.user._id,
      type: type || 'custom',
      icon: icon || '📁',
      color: color || '#3B82F6'
    });

    await section.save();
    await section.populate('createdBy', 'username');

    res.status(201).json({
      message: 'Section created successfully',
      section
    });
  } catch (error) {
    console.error('Create section error:', error);
    res.status(500).json({ error: 'Server error creating section' });
  }
});

// @route   PUT /api/sections/:sectionId
// @desc    Update a section
// @access  Private (Channel Members)
router.put('/:sectionId', auth, async (req, res) => {
  try {
    const { name, description, icon, color, type } = req.body;
    const sectionId = req.params.sectionId;

    // Find section and populate channel
    const section = await Section.findById(sectionId).populate('channel');
    if (!section) {
      return res.status(404).json({ error: 'Section not found' });
    }

    // Check if user has access to the channel
    const isMember = section.channel.members.some(member => 
      member.user.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this channel' });
    }

    // Only admin or section creator can edit
    const isAdmin = section.channel.admin.toString() === req.user._id.toString();
    const isCreator = section.createdBy.toString() === req.user._id.toString();

    if (!isAdmin && !isCreator) {
      return res.status(403).json({ error: 'Only the channel admin or section creator can edit this section' });
    }

    // Check if new name conflicts with existing sections
    if (name && name.trim() !== section.name) {
      const existingSection = await Section.findOne({
        channel: section.channel._id,
        name: { $regex: new RegExp(`^${name.trim()}$`, 'i') },
        isActive: true,
        _id: { $ne: sectionId }
      });

      if (existingSection) {
        return res.status(400).json({ error: 'A section with this name already exists in this channel' });
      }
    }

    // Update section
    const updateData = {};
    if (name) updateData.name = name.trim();
    if (description !== undefined) updateData.description = description?.trim();
    if (icon) updateData.icon = icon;
    if (color) updateData.color = color;
    if (type) updateData.type = type;

    const updatedSection = await Section.findByIdAndUpdate(
      sectionId,
      updateData,
      { new: true, runValidators: true }
    ).populate('createdBy', 'username');

    res.json({
      message: 'Section updated successfully',
      section: updatedSection
    });
  } catch (error) {
    console.error('Update section error:', error);
    res.status(500).json({ error: 'Server error updating section' });
  }
});

// @route   DELETE /api/sections/:sectionId
// @desc    Delete a section (soft delete)
// @access  Private (Channel Admin or Section Creator)
router.delete('/:sectionId', auth, async (req, res) => {
  try {
    const sectionId = req.params.sectionId;

    // Find section and populate channel
    const section = await Section.findById(sectionId).populate('channel');
    if (!section) {
      return res.status(404).json({ error: 'Section not found' });
    }

    // Check if user has access to the channel
    const isMember = section.channel.members.some(member => 
      member.user.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this channel' });
    }

    // Only admin or section creator can delete
    const isAdmin = section.channel.admin.toString() === req.user._id.toString();
    const isCreator = section.createdBy.toString() === req.user._id.toString();

    if (!isAdmin && !isCreator) {
      return res.status(403).json({ error: 'Only the channel admin or section creator can delete this section' });
    }

    // Soft delete
    section.isActive = false;
    await section.save();

    res.json({ message: 'Section deleted successfully' });
  } catch (error) {
    console.error('Delete section error:', error);
    res.status(500).json({ error: 'Server error deleting section' });
  }
});

// @route   PUT /api/sections/:sectionId/reorder
// @desc    Reorder sections
// @access  Private (Channel Members)
router.put('/:sectionId/reorder', auth, async (req, res) => {
  try {
    const { newOrder } = req.body;
    const sectionId = req.params.sectionId;

    if (typeof newOrder !== 'number' || newOrder < 1) {
      return res.status(400).json({ error: 'Valid order number is required' });
    }

    // Find section and populate channel
    const section = await Section.findById(sectionId).populate('channel');
    if (!section) {
      return res.status(404).json({ error: 'Section not found' });
    }

    // Check if user has access to the channel
    const isMember = section.channel.members.some(member => 
      member.user.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this channel' });
    }

    // Update order
    const oldOrder = section.order;
    section.order = newOrder;
    await section.save();

    // Adjust other sections' orders
    if (newOrder > oldOrder) {
      // Moving down: decrease order of sections between old and new position
      await Section.updateMany(
        {
          channel: section.channel._id,
          order: { $gt: oldOrder, $lte: newOrder },
          _id: { $ne: sectionId },
          isActive: true
        },
        { $inc: { order: -1 } }
      );
    } else if (newOrder < oldOrder) {
      // Moving up: increase order of sections between new and old position
      await Section.updateMany(
        {
          channel: section.channel._id,
          order: { $gte: newOrder, $lt: oldOrder },
          _id: { $ne: sectionId },
          isActive: true
        },
        { $inc: { order: 1 } }
      );
    }

    res.json({ message: 'Section reordered successfully' });
  } catch (error) {
    console.error('Reorder section error:', error);
    res.status(500).json({ error: 'Server error reordering section' });
  }
});

module.exports = router;