const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const { GridFSBucket } = require('mongodb');
const auth = require('../middleware/auth');
const { checkChannelAccess, checkAdminAccess } = require('../middleware/channelAccess');

const router = express.Router();

// Initialize GridFS
let bucket;

mongoose.connection.once('open', () => {
  bucket = new GridFSBucket(mongoose.connection.db, {
    bucketName: 'files'
  });
});

// Configure multer for memory storage
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow specific file types
    const allowedTypes = [
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/pdf',
      'text/plain',
      'text/markdown'
    ];
    
    const allowedExtensions = ['.doc', '.docx', '.pdf', '.txt', '.md'];
    const fileExtension = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'));
    
    if (allowedTypes.includes(file.mimetype) || allowedExtensions.includes(fileExtension)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only DOC, DOCX, PDF, TXT, and MD files are allowed.'), false);
    }
  }
});

// @route   POST /api/files/upload
// @desc    Upload file to channel
// @access  Private (Admin only)
router.post('/upload', auth, upload.single('file'), async (req, res) => {
  try {
    const { channelId } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    if (!channelId) {
      return res.status(400).json({ error: 'Channel ID is required' });
    }

    // Verify channel access and admin privileges
    const Channel = require('../models/Channel');
    const channel = await Channel.findById(channelId);
    
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    const userId = req.user._id;
    const member = channel.members.find(m => m.user.toString() === userId.toString());
    
    if (!member) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this channel.' });
    }

    if (member.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied. Admin privileges required.' });
    }

    // Create upload stream to GridFS
    const uploadStream = bucket.openUploadStream(file.originalname, {
      metadata: {
        channelId: new mongoose.Types.ObjectId(channelId),
        uploadedBy: req.user.username,
        uploadedByUserId: userId,
        originalName: file.originalname,
        mimetype: file.mimetype,
        uploadDate: new Date()
      }
    });

    // Handle upload completion
    uploadStream.on('finish', () => {
      res.status(201).json({
        message: 'File uploaded successfully',
        file: {
          _id: uploadStream.id,
          filename: file.originalname,
          length: file.size,
          uploadDate: new Date(),
          uploadedBy: req.user.username
        }
      });
    });

    // Handle upload errors
    uploadStream.on('error', (error) => {
      console.error('Upload stream error:', error);
      res.status(500).json({ error: 'Error uploading file' });
    });

    // Start upload
    uploadStream.end(file.buffer);

  } catch (error) {
    console.error('File upload error:', error);
    
    if (error.message.includes('Invalid file type')) {
      return res.status(400).json({ error: error.message });
    }
    
    res.status(500).json({ error: 'Server error uploading file' });
  }
});

// @route   GET /api/files/:channelId
// @desc    Get all files in a channel
// @access  Private (Channel members only)
router.get('/:channelId', auth, checkChannelAccess, async (req, res) => {
  try {
    const { channelId } = req.params;

    // Find all files for this channel
    const files = await bucket.find({
      'metadata.channelId': new mongoose.Types.ObjectId(channelId)
    }).sort({ uploadDate: -1 }).toArray();

    const fileList = files.map(file => ({
      _id: file._id,
      filename: file.filename,
      length: file.length,
      uploadDate: file.uploadDate || file.metadata.uploadDate,
      uploadedBy: file.metadata.uploadedBy,
      mimetype: file.metadata.mimetype
    }));

    res.json({ files: fileList });
  } catch (error) {
    console.error('Get files error:', error);
    res.status(500).json({ error: 'Server error fetching files' });
  }
});

// @route   GET /api/files/download/:fileId
// @desc    Download a file
// @access  Private (Channel members only)
router.get('/download/:fileId', auth, async (req, res) => {
  try {
    const { fileId } = req.params;

    // Find file metadata
    const file = await bucket.find({ _id: new mongoose.Types.ObjectId(fileId) }).next();
    
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Check channel access
    const Channel = require('../models/Channel');
    const channel = await Channel.findById(file.metadata.channelId);
    
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    const userId = req.user._id;
    const isMember = channel.members.some(member => 
      member.user.toString() === userId.toString()
    );

    if (!isMember) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this channel.' });
    }

    // Set response headers
    res.set({
      'Content-Type': file.metadata.mimetype || 'application/octet-stream',
      'Content-Length': file.length,
      'Content-Disposition': `attachment; filename="${file.filename}"`
    });

    // Create download stream
    const downloadStream = bucket.openDownloadStream(new mongoose.Types.ObjectId(fileId));
    
    downloadStream.on('error', (error) => {
      console.error('Download stream error:', error);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Error downloading file' });
      }
    });

    // Pipe file to response
    downloadStream.pipe(res);

  } catch (error) {
    console.error('File download error:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Server error downloading file' });
    }
  }
});

// @route   DELETE /api/files/:fileId
// @desc    Delete a file
// @access  Private (Admin only)
router.delete('/:fileId', auth, async (req, res) => {
  try {
    const { fileId } = req.params;

    // Find file metadata
    const file = await bucket.find({ _id: new mongoose.Types.ObjectId(fileId) }).next();
    
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Check channel access and admin privileges
    const Channel = require('../models/Channel');
    const channel = await Channel.findById(file.metadata.channelId);
    
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    const userId = req.user._id;
    const member = channel.members.find(m => m.user.toString() === userId.toString());
    
    if (!member) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this channel.' });
    }

    if (member.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied. Admin privileges required.' });
    }

    // Delete file from GridFS
    await bucket.delete(new mongoose.Types.ObjectId(fileId));

    res.json({ message: 'File deleted successfully' });
  } catch (error) {
    console.error('File delete error:', error);
    
    if (error.message && error.message.includes('FileNotFound')) {
      return res.status(404).json({ error: 'File not found' });
    }
    
    res.status(500).json({ error: 'Server error deleting file' });
  }
});

// @route   GET /api/files/info/:fileId
// @desc    Get file information
// @access  Private (Channel members only)
router.get('/info/:fileId', auth, async (req, res) => {
  try {
    const { fileId } = req.params;

    // Find file metadata
    const file = await bucket.find({ _id: new mongoose.Types.ObjectId(fileId) }).next();
    
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Check channel access
    const Channel = require('../models/Channel');
    const channel = await Channel.findById(file.metadata.channelId);
    
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    const userId = req.user._id;
    const isMember = channel.members.some(member => 
      member.user.toString() === userId.toString()
    );

    if (!isMember) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this channel.' });
    }

    const fileInfo = {
      _id: file._id,
      filename: file.filename,
      length: file.length,
      uploadDate: file.uploadDate || file.metadata.uploadDate,
      uploadedBy: file.metadata.uploadedBy,
      mimetype: file.metadata.mimetype,
      channelName: channel.name
    };

    res.json({ file: fileInfo });
  } catch (error) {
    console.error('Get file info error:', error);
    res.status(500).json({ error: 'Server error fetching file information' });
  }
});

module.exports = router;