const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');
const Channel = require('../models/Channel');

// Load environment variables
dotenv.config();

const clearData = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/hisab', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Channel.deleteMany({});
    
    // Clear GridFS files
    const { GridFSBucket } = require('mongodb');
    const db = mongoose.connection.db;
    const bucket = new GridFSBucket(db, {
      bucketName: 'files'
    });
    
    try {
      const files = await bucket.find({}).toArray();
      for (const file of files) {
        await bucket.delete(file._id);
      }
      console.log(`🗑️ Cleared ${files.length} files from GridFS`);
    } catch (error) {
      console.log('📁 No files to clear from GridFS');
    }

    console.log('🧹 All data cleared successfully!');
    console.log('\n🎉 Database is now clean and ready for fresh data');
    console.log('📝 You can now register new users and create channels dynamically');

  } catch (error) {
    console.error('❌ Error clearing data:', error);
  } finally {
    mongoose.connection.close();
  }
};

// Run clear script
if (require.main === module) {
  clearData();
}

module.exports = clearData;