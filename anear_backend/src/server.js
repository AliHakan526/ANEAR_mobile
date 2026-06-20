require('dotenv').config();
const express = require('express');
const cors = require('cors');

// Import route handlers
const alertRoutes = require('./routes/alertRoutes');
const zoneRoutes = require('./routes/zoneRoutes');
const chatRoutes = require('./routes/chatRoutes');
const robotRoutes = require('./routes/robotRoutes');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check Endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'ANEAR Babysitter Backend is running',
    timestamp: new Date().toISOString()
  });
});

// API v1 Routes
app.use('/api/v1/alerts', alertRoutes);
app.use('/api/v1/zones', zoneRoutes);
app.use('/api/v1/chats', chatRoutes);
app.use('/api/v1/robots', robotRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Internal Server Error',
    message: err.message
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: 'The requested resource does not exist'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`ANEAR Babysitter Backend is running on http://localhost:${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
