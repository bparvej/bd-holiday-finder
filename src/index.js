/**
 * Bangladesh Holiday Finder - Entry Point
 * Starts Express server and initializes all components
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const logger = require('./utils/logger');
const holidayRoutes = require('./routes/holidayRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, { query: req.query });
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// Main API routes
app.use('/api', holidayRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Bangladesh Holiday Finder Service',
    version: '1.0.0',
    description: 'Complete holiday finder with multiple data sources and AI classification',
    endpoints: {
      health: '/health',
      status: '/api/status',
      holidays: '/api/holidays',
      holidayByDate: '/api/holidays/:date',
      checkDate: '/api/check/:date',
      nextHoliday: '/api/next-holiday',
    },
    documentation: 'See README.md for complete API documentation',
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found. Check /api/holidays for available endpoints.',
  });
});

// Error handler
app.use((error, req, res, next) => {
  logger.error('Unhandled error', { error: error.message });
  res.status(500).json({
    success: false,
    error: 'Internal server error',
  });
});

// Start server
app.listen(PORT, () => {
  logger.info(`Bangladesh Holiday Finder Service started`, {
    port: PORT,
    environment: process.env.NODE_ENV || 'development',
    startDate: process.env.START_DATE,
    endDate: process.env.END_DATE,
  });

  // Log configuration
  logger.info('Enabled scrapers:', {
    dse: process.env.ENABLE_DSE_SCRAPER !== 'false',
    cse: process.env.ENABLE_CSE_SCRAPER !== 'false',
    bb: process.env.ENABLE_BB_SCRAPER !== 'false',
    fid: process.env.ENABLE_FID_SCRAPER !== 'false',
  });

  logger.info('AI enabled:', { enabled: !!process.env.GEMINI_API_KEY });

  console.log(`\n🎉 Server running at http://localhost:${PORT}`);
  console.log(`📝 API Docs: http://localhost:${PORT}/`);
  console.log(`🏥 Health: http://localhost:${PORT}/health`);
  console.log(`📊 Status: http://localhost:${PORT}/api/status`);
});

module.exports = app;
