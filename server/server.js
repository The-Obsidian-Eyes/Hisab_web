const { createApp } = require('./src/app');

const PORT = process.env.PORT || 3000;

const app = createApp();

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🌐 API available at http://localhost:${PORT}/api`);
  console.log(`📡 Server binding to 0.0.0.0:${PORT} (IPv4)`);
  console.log(`🔑 JWT_SECRET loaded: ${process.env.JWT_SECRET ? 'Yes' : 'No'}`);
  console.log(`🏠 NODE_ENV: ${process.env.NODE_ENV || 'not set'}`);
  console.log(`📊 Server address: ${JSON.stringify(server.address())}`);
});

server.on('error', (error) => {
  console.error('❌ Server error:', error);
  if (error.code === 'EADDRINUSE') {
    console.error(`❌ Port ${PORT} is already in use`);
  }
});