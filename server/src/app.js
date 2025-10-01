const { configureServer } = require('./config/server');
const { connectDB } = require('./config/database');

// Import routes
const authRoutes = require('./routes/auth');
const channelRoutes = require('./routes/channels');
const sectionRoutes = require('./routes/sections');
const businessRoutes = require('./routes/business');
const fileRoutes = require('./routes/files');
const memberRoutes = require('./routes/members');
const assetRoutes = require('./routes/assets');
const transactionRoutes = require('./routes/transactions');
const seasonRoutes = require('./routes/seasons');
const financialRoutes = require('./routes/financial');
const accountingRoutes = require('./routes/accounting');

const createApp = () => {
  const app = configureServer();
  
  // Connect to MongoDB
  connectDB();
  
  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/channels', channelRoutes);
  app.use('/api/sections', sectionRoutes);
  app.use('/api/business', businessRoutes);
  app.use('/api/files', fileRoutes);
  app.use('/api/members', memberRoutes);
  app.use('/api/assets', assetRoutes);
  app.use('/api/transactions', transactionRoutes);
  app.use('/api/seasons', seasonRoutes);
  app.use('/api/financial', financialRoutes);
  app.use('/api/accounting', accountingRoutes);

  // Health check route
  app.get('/api/health', (req, res) => {
    res.json({ 
      status: 'OK', 
      message: 'Hisab server is running',
      timestamp: new Date().toISOString()
    });
  });

  // Test route
  app.get('/test', (req, res) => {
    console.log('Test route hit');
    res.json({ message: 'Server is working', timestamp: new Date().toISOString() });
  });

  // Error handling middleware
  app.use((error, req, res, next) => {
    console.error('❌ Server Error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
  });

  // 404 handler
  app.use('*', (req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  return app;
};

module.exports = { createApp };