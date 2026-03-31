/**
 * Holiday Engine - Core logic for merging all data sources
 * Consolidates holidays from multiple scrapers and AI classification
 */

const { scrapeDSE } = require('./scrapers/dseScraper');
const { scrapeCSE } = require('./scrapers/cseScraper');
const { scrapeBB } = require('./scrapers/bbScraper');
const { scrapeFID } = require('./scrapers/fidScraper');
const { classifyHoliday } = require('./ai/gemini');
const staticHolidays = require('./utils/staticHolidays');
const logger = require('./utils/logger');

/**
 * Get all holidays in date range from all sources
 * @param {string} startDate - YYYY-MM-DD
 * @param {string} endDate - YYYY-MM-DD
 * @returns {Promise<Array>}
 */
async function getAllHolidays(startDate, endDate) {
  try {
    logger.info('Starting holiday collection from all sources', { startDate, endDate });

    const allHolidays = [];

    // Collect from all scrapers in parallel
    const [dseHolidays, cseHolidays, bbHolidays, fidHolidays] = await Promise.all([
      process.env.ENABLE_DSE_SCRAPER !== 'false' ? scrapeDSE(startDate, endDate) : Promise.resolve([]),
      process.env.ENABLE_CSE_SCRAPER !== 'false' ? scrapeCSE(startDate, endDate) : Promise.resolve([]),
      process.env.ENABLE_BB_SCRAPER !== 'false' ? scrapeBB(startDate, endDate) : Promise.resolve([]),
      //process.env.ENABLE_FID_SCRAPER !== 'false' ? scrapeFID(startDate, endDate) : Promise.resolve([]),
    ]);

    logger.info('Web scraping completed', {
      dse: dseHolidays.length,
      cse: cseHolidays.length,
      bb: bbHolidays.length,
      fid: fidHolidays.length,
    });

    // Merge all scraped data
    allHolidays.push(...dseHolidays, ...cseHolidays, ...bbHolidays, ...fidHolidays);

    // Add static holidays as fallback
    const staticInRange = staticHolidays.filter(h => h.date >= startDate && h.date <= endDate);
    allHolidays.push(...staticInRange);

    logger.info(`Total holidays before deduplication: ${allHolidays.length}`);

    // Consolidate and deduplicate
    const consolidated = consolidateHolidays(allHolidays);

    logger.info(`Final consolidated holidays: ${consolidated.length}`);

    // Classify holidays with AI
    const classified = await classifyHolidaysWithAI(consolidated);

    return classified;
  } catch (error) {
    logger.error('Error in getAllHolidays', { error: error.message });

    // If all fails, try static data
    const staticInRange = staticHolidays.filter(
      h => h.date >= startDate && h.date <= endDate
    );

    if (staticInRange.length === 0) {
      return [];
    }

    logger.info('Falling back to static data');
    return staticInRange;
  }
}

/**
 * Consolidate holidays from multiple sources, removing duplicates
 * Prioritizes DSE data over other sources
 * @param {Array} holidays
 * @returns {Array}
 */
function consolidateHolidays(holidays) {
  const consolidated = new Map();

  // First pass: prioritize DSE data
  const dseHolidays = holidays.filter(h => h.source === 'dse');
  const otherHolidays = holidays.filter(h => h.source !== 'dse');

  // Process DSE holidays first
  dseHolidays.forEach(holiday => {
    const key = holiday.date;
    consolidated.set(key, {
      date: holiday.date,
      name: holiday.name,
      bengaliName: holiday.bengaliName || '',
      type: holiday.type || 'Stock Market Holiday',
      sources: [holiday.source],
      confidence: holiday.confidence || 0.85,
      description: holiday.description || holiday.name,
    });
  });

  // Second pass: merge other sources, but don't override DSE data
  otherHolidays.forEach(holiday => {
    const key = holiday.date;

    if (!consolidated.has(key)) {
      // No DSE data for this date, add it
      consolidated.set(key, {
        date: holiday.date,
        name: holiday.name,
        bengaliName: holiday.bengaliName || '',
        type: holiday.type || 'Public Holiday',
        sources: [holiday.source || 'unknown'],
        confidence: holiday.confidence || 0.70,
        description: holiday.description || holiday.name,
      });
    } else {
      // DSE data exists, only add source if not already present
      const existing = consolidated.get(key);
      if (!existing.sources.includes(holiday.source)) {
        existing.sources.push(holiday.source);

        // If this source has higher confidence, update some fields
        if (holiday.confidence && holiday.confidence > existing.confidence) {
          existing.confidence = holiday.confidence;
          if (holiday.name && holiday.name.length > existing.name.length) {
            existing.name = holiday.name;
          }
          if (!existing.bengaliName && holiday.bengaliName) {
            existing.bengaliName = holiday.bengaliName;
          }
        }
      }
    }
  });

  return Array.from(consolidated.values()).sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Classify holidays with AI
 * @param {Array} holidays
 * @returns {Promise<Array>}
 */
async function classifyHolidaysWithAI(holidays) {
  const classified = [];

  for (const holiday of holidays) {
    try {
      // Skip if already has good classification
      if (holiday.type && holiday.type !== 'Public Holiday') {
        classified.push(holiday);
        continue;
      }

      const aiClassification = await classifyHoliday(holiday.date, holiday.name);

      classified.push({
        ...holiday,
        type: aiClassification.type,
        confidence: Math.max(
          holiday.confidence || 0,
          aiClassification.confidence || 0.5
        ),
        description: aiClassification.description || holiday.description,
      });

      // Add small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 50));
    } catch (error) {
      logger.warn('Error classifying holiday', { error: error.message, date: holiday.date });
      classified.push(holiday);
    }
  }

  return classified;
}

/**
 * Get holiday by specific date
 * @param {string} date - YYYY-MM-DD
 * @returns {Promise<Object|null>}
 */
async function getHolidayByDate(date) {
  try {
    const startDate = date;
    const endDate = date;

    const holidays = await getAllHolidays(startDate, endDate);

    if (holidays.length === 0) {
      return null;
    }

    return holidays[0];
  } catch (error) {
    logger.error('Error getting holiday by date', { error: error.message, date });
    return null;
  }
}

/**
 * Check if a date is a holiday
 * @param {string} date - YYYY-MM-DD
 * @returns {Promise<boolean>}
 */
async function isHoliday(date) {
  const holiday = await getHolidayByDate(date);
  return holiday !== null;
}

/**
 * Get holidays in date range with filtering
 * @param {string} startDate - YYYY-MM-DD
 * @param {string} endDate - YYYY-MM-DD
 * @param {string} type - Filter by type (optional)
 * @returns {Promise<Array>}
 */
async function getHolidaysInRange(startDate, endDate, type = null) {
  try {
    let holidays = await getAllHolidays(startDate, endDate);

    if (type) {
      holidays = holidays.filter(h => h.type && h.type.toLowerCase() === type.toLowerCase());
    }

    return holidays;
  } catch (error) {
    logger.error('Error getting holidays in range', { error: error.message });
    return [];
  }
}

/**
 * Get next holiday from a given date
 * @param {string} fromDate - YYYY-MM-DD
 * @returns {Promise<Object|null>}
 */
async function getNextHoliday(fromDate) {
  try {
    const endDate = new Date(fromDate);
    endDate.setFullYear(endDate.getFullYear() + 1);
    const endDateStr = endDate.toISOString().split('T')[0];

    const holidays = await getAllHolidays(fromDate, endDateStr);

    if (holidays.length === 0) {
      return null;
    }

    // Filter to only future holidays
    const futureHolidays = holidays.filter(h => h.date > fromDate);

    if (futureHolidays.length === 0) {
      return null;
    }

    return futureHolidays[0];
  } catch (error) {
    logger.error('Error getting next holiday', { error: error.message });
    return null;
  }
}

module.exports = {
  getAllHolidays,
  getHolidayByDate,
  isHoliday,
  getHolidaysInRange,
  getNextHoliday,
  consolidateHolidays,
  classifyHolidaysWithAI,
};
