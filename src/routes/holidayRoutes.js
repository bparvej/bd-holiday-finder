/**
 * Holiday REST API Routes
 * Provides endpoints to query holidays
 */

const express = require('express');
const router = express.Router();
const logger = require('../utils/logger');
const {
  getAllHolidays,
  getHolidayByDate,
  isHoliday,
  getHolidaysInRange,
  getNextHoliday,
} = require('../holidayEngine');

/**
 * GET /api/holidays
 * Get all holidays in date range
 * Query params: startDate, endDate, type (optional)
 */
router.get('/holidays', async (req, res) => {
  try {
    const startDate = req.query.startDate || process.env.START_DATE || '2025-01-01';
    const endDate = req.query.endDate || process.env.END_DATE || '2026-12-31';
    const type = req.query.type || null;

    logger.info('GET /holidays request', { startDate, endDate, type });

    // Validate dates
    if (!isValidDate(startDate) || !isValidDate(endDate)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid date format. Use YYYY-MM-DD',
      });
    }

    if (startDate > endDate) {
      return res.status(400).json({
        success: false,
        error: 'startDate must be before endDate',
      });
    }

    const holidays = await getHolidaysInRange(startDate, endDate, type);

    res.json({
      success: true,
      holidays,
      dateRange: {
        start: startDate,
        end: endDate,
      },
      count: holidays.length,
      filtered: type ? { type } : null,
    });
  } catch (error) {
    logger.error('Error in GET /holidays', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

/**
 * GET /api/holidays/:date
 * Get specific holiday by date
 */
router.get('/holidays/:date', async (req, res) => {
  try {
    const date = req.params.date;

    logger.info('GET /holidays/:date request', { date });

    if (!isValidDate(date)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid date format. Use YYYY-MM-DD',
      });
    }

    const holiday = await getHolidayByDate(date);

    if (!holiday) {
      return res.status(404).json({
        success: false,
        message: 'no',
        error: 'No holiday found for this date',
      });
    }

    res.json({
      success: true,
      holiday,
    });
  } catch (error) {
    logger.error('Error in GET /holidays/:date', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

/**
 * GET /api/check/:date
 * Check if a date is a holiday
 */
router.get('/check/:date', async (req, res) => {
  try {
    const date = req.params.date;

    logger.info('GET /check/:date request', { date });

    if (!isValidDate(date)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid date format. Use YYYY-MM-DD',
      });
    }

    const isHolidayDate = await isHoliday(date);

    res.json({
      success: true,
      date,
      isHoliday: isHolidayDate,
    });
  } catch (error) {
    logger.error('Error in GET /check/:date', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

/**
 * GET /api/next-holiday
 * Get the next holiday from a given date
 * Query params: fromDate (optional, defaults to today)
 */
router.get('/next-holiday', async (req, res) => {
  try {
    const fromDate = req.query.fromDate || new Date().toISOString().split('T')[0];

    logger.info('GET /next-holiday request', { fromDate });

    if (!isValidDate(fromDate)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid date format. Use YYYY-MM-DD',
      });
    }

    const nextHoliday = await getNextHoliday(fromDate);

    if (!nextHoliday) {
      return res.status(404).json({
        success: false,
        message: 'no',
        error: 'No upcoming holiday found',
      });
    }

    res.json({
      success: true,
      fromDate,
      nextHoliday,
    });
  } catch (error) {
    logger.error('Error in GET /next-holiday', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

/**
 * GET /api/status
 * Get status of all scrapers
 */
router.get('/status', async (req, res) => {
  try {
    logger.info('GET /status request');

    const status = {
      success: true,
      service: 'Bangladesh Holiday Finder',
      version: '1.0.0',
      status: 'operational',
      scrapers: {
        dse: process.env.ENABLE_DSE_SCRAPER !== 'false' ? 'enabled' : 'disabled',
        cse: process.env.ENABLE_CSE_SCRAPER !== 'false' ? 'enabled' : 'disabled',
        bb: process.env.ENABLE_BB_SCRAPER !== 'false' ? 'enabled' : 'disabled',
        fid: process.env.ENABLE_FID_SCRAPER !== 'false' ? 'enabled' : 'disabled',
      },
      ai: {
        enabled: !!process.env.GEMINI_API_KEY,
        provider: 'Google Gemini',
      },
      dateRange: {
        start: process.env.START_DATE,
        end: process.env.END_DATE,
      },
      timestamp: new Date().toISOString(),
    };

    res.json(status);
  } catch (error) {
    logger.error('Error in GET /status', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

/**
 * Validate date format
 * @param {string} dateStr - YYYY-MM-DD
 * @returns {boolean}
 */
function isValidDate(dateStr) {
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  if (!regex.test(dateStr)) return false;

  const date = new Date(dateStr + 'T00:00:00');
  return date instanceof Date && !isNaN(date);
}

module.exports = router;
