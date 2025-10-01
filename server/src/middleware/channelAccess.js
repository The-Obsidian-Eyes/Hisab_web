const Channel = require('../models/Channel');

const checkChannelAccess = async (req, res, next) => {
  try {
    const { channelId } = req.params;
    const userId = req.user._id;

    const channel = await Channel.findById(channelId);
    
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    // Check if user is a member of the channel
    const isMember = channel.members.some(member => 
      member.user.toString() === userId.toString()
    );

    if (!isMember) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this channel.' });
    }

    // Add channel and user role to request object
    req.channel = channel;
    req.userRole = channel.members.find(member => 
      member.user.toString() === userId.toString()
    ).role;

    next();
  } catch (error) {
    console.error('Channel access middleware error:', error);
    res.status(500).json({ error: 'Server error checking channel access' });
  }
};

const checkAdminAccess = (req, res, next) => {
  if (req.userRole !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Admin privileges required.' });
  }
  next();
};

module.exports = {
  checkChannelAccess,
  checkAdminAccess
};