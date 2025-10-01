const express = require('express');
const app = express();
const PORT = 3000;

app.get('/test', (req, res) => {
  console.log('Test route hit');
  res.json({ message: 'Test server working' });
});

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Test server running on port ${PORT}`);
  console.log(`Address: ${JSON.stringify(server.address())}`);
});

server.on('error', (error) => {
  console.error('Server error:', error);
});