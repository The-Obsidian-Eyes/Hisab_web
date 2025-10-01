const mongoose = require('mongoose');
const Section = require('../models/Section');
const Channel = require('../models/Channel');
const User = require('../models/User');
require('dotenv').config();

const createSampleSections = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/hisab');
    console.log('✅ Connected to MongoDB');

    // Find a channel and user to work with
    const channel = await Channel.findOne().populate('admin');
    if (!channel) {
      console.log('❌ No channel found. Please create a channel first.');
      return;
    }

    // Sample sections for business
    const sampleSections = [
      {
        name: 'Expenses',
        description: 'Track all business expenses and costs',
        type: 'expenses',
        icon: '💰',
        color: '#EF4444',
        channel: channel._id,
        createdBy: channel.admin
      },
      {
        name: 'Members & Equities',
        description: 'Manage team members and their equity shares',
        type: 'members',
        icon: '👥',
        color: '#10B981',
        channel: channel._id,
        createdBy: channel.admin
      },
      {
        name: 'Sales',
        description: 'Record all sales transactions and revenue',
        type: 'sales',
        icon: '📈',
        color: '#059669',
        channel: channel._id,
        createdBy: channel.admin
      },
      {
        name: 'Purchases',
        description: 'Track inventory purchases and supplies',
        type: 'purchases',
        icon: '🛒',
        color: '#F59E0B',
        channel: channel._id,
        createdBy: channel.admin
      },
      {
        name: 'Assets',
        description: 'Manage business assets and valuations',
        type: 'assets',
        icon: '🏢',
        color: '#8B5CF6',
        channel: channel._id,
        createdBy: channel.admin
      },
      {
        name: 'Profit & Income',
        description: 'Track business profits and income sources',
        type: 'profit',
        icon: '💎',
        color: '#06B6D4',
        channel: channel._id,
        createdBy: channel.admin
      }
    ];

    console.log(`📝 Creating sample sections for channel: ${channel.name}`);

    for (const sectionData of sampleSections) {
      // Check if section already exists
      const existingSection = await Section.findOne({
        channel: channel._id,
        name: sectionData.name,
        isActive: true
      });

      if (!existingSection) {
        const section = new Section(sectionData);
        await section.save();
        console.log(`✅ Created section: ${section.name}`);
      } else {
        console.log(`⚠️ Section already exists: ${sectionData.name}`);
      }
    }

    console.log('🎉 Sample sections created successfully!');
    console.log(`📍 Channel: ${channel.name} (Invite Code: ${channel.inviteCode})`);
    
  } catch (error) {
    console.error('❌ Error creating sample sections:', error);
  } finally {
    mongoose.connection.close();
  }
};

// Only run if called directly
if (require.main === module) {
  createSampleSections();
}

module.exports = createSampleSections;