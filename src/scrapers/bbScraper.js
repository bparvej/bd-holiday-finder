/**
 * Bangladesh Bank (BB) Holiday Scraper
 * Scrapes Bangladesh Bank official holidays and circulars
 */

const axios = require('axios');
const cheerio = require('cheerio');
const logger = require('../utils/logger');

// Bangladesh Bank URLs
const BB_MAIN_URL = process.env.BB_URL || 'https://www.bb.org.bd/';
const BB_NEWS_URL = process.env.BB_NEWS_URL || 'https://www.bb.org.bd/en/index.php/news/all';

/**
 * Scrape Bangladesh Bank for official holidays
 * @param {string} startDate - YYYY-MM-DD
 * @param {string} endDate - YYYY-MM-DD
 * @returns {Promise<Array>}
 */
async function scrapeBB(startDate, endDate) {
  try {
    logger.info('Scraping Bangladesh Bank for official holidays...');

    const holidays = [];

    // Try to fetch from main BB website
    try {
      const mainResponse = await axios.get(BB_MAIN_URL, {
        timeout: parseInt(process.env.SCRAPER_TIMEOUT, 10) || 30000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
      });

      const $ = cheerio.load(mainResponse.data);

      // Look for holiday announcements
      $('div, section, article').each((index, element) => {
        const text = $(element).text().toLowerCase();
        if (
          text.includes('holiday') ||
          text.includes('closed') ||
          text.includes('eid') ||
          text.includes('poujja')
        ) {
          const fullText = $(element).text();
          const dates = extractDates(fullText);

          dates.forEach(date => {
            if (isInRange(date, startDate, endDate)) {
              holidays.push({
                date,
                name: extractHolidayName(fullText),
                type: 'National Holiday',
                source: 'bb',
                confidence: 0.90,
              });
            }
          });
        }
      });
    } catch (error) {
      logger.warn('Error scraping main BB site', { error: error.message });
    }

    // Try to fetch news/circular section
    try {
      const newsResponse = await axios.get(BB_NEWS_URL, {
        timeout: parseInt(process.env.SCRAPER_TIMEOUT, 10) || 30000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
      });

      const $ = cheerio.load(newsResponse.data);

      $('a, li, div').each((index, element) => {
        const text = $(element).text().toLowerCase();
        if (
          text.includes('holiday') ||
          text.includes('closure') ||
          text.includes('national') ||
          text.includes('eid')
        ) {
          const fullText = $(element).text();
          const dates = extractDates(fullText);

          dates.forEach(date => {
            if (isInRange(date, startDate, endDate)) {
              holidays.push({
                date,
                name: extractHolidayName(fullText),
                type: 'National Holiday',
                source: 'bb',
                confidence: 0.88,
              });
            }
          });
        }
      });
    } catch (error) {
      logger.warn('Error scraping BB news section', { error: error.message });
    }

    // Remove duplicates
    const uniqueHolidays = [];
    const seen = new Set();
    holidays.forEach(h => {
      const key = `${h.date}-${h.name}`;
      if (!seen.has(key)) {
        uniqueHolidays.push(h);
        seen.add(key);
      }
    });

    logger.info(`BB scraping completed: ${uniqueHolidays.length} holidays found`);
    return uniqueHolidays;
  } catch (error) {
    logger.error('BB scraper error', { error: error.message });
    return [];
  }
}

/**
 * Extract dates from text
 * @param {string} text
 * @returns {Array<string>}
 */
function extractDates(text) {
  const dates = [];
  const patterns = [
    /(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})/gi,
    /(\d{1,2})-(\d{1,2})-(\d{4})/g,
    /(\d{4})-(\d{1,2})-(\d{1,2})/g,
  ];

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      let date = null;

      if (pattern.source.includes('January')) {
        // Pattern: "15 January 2025"
        const day = match[1].padStart(2, '0');
        const monthStr = match[2];
        const year = match[3];
        const monthMap = {
          january: '01',
          february: '02',
          march: '03',
          april: '04',
          may: '05',
          june: '06',
          july: '07',
          august: '08',
          september: '09',
          october: '10',
          november: '11',
          december: '12',
        };
        const month = monthMap[monthStr.toLowerCase()];
        date = `${year}-${month}-${day}`;
      } else if (match[3].length === 4) {
        // Pattern: "15-06-2025"
        const day = String(match[1]).padStart(2, '0');
        const month = String(match[2]).padStart(2, '0');
        const year = match[3];
        date = `${year}-${month}-${day}`;
      } else if (match[1].length === 4) {
        // Pattern: "2025-06-15"
        const year = match[1];
        const month = String(match[2]).padStart(2, '0');
        const day = String(match[3]).padStart(2, '0');
        date = `${year}-${month}-${day}`;
      }

      if (date && !dates.includes(date)) {
        dates.push(date);
      }
    }
  }

  return dates;
}

/**
 * Extract holiday name from text
 * @param {string} text
 * @returns {string}
 */
function extractHolidayName(text) {
  // Try to find specific holiday names
  const holidayKeywords = [
    'Eid',
    'Independence Day',
    'Victory Day',
    'National Day',
    'Pohela Boishakh',
    'Labour Day',
    'Mother Language Day',
    'Bangabandhu',
    'Mourning Day',
    'Puja',
    'Durga Puja',
    'Christmas',
  ];

  for (const keyword of holidayKeywords) {
    if (text.toLowerCase().includes(keyword.toLowerCase())) {
      return keyword;
    }
  }

  // Return first 100 characters if no keyword matched
  return text.substring(0, 100).trim();
}

/**
 * Check if date is in range
 * @param {string} date - YYYY-MM-DD
 * @param {string} startDate - YYYY-MM-DD
 * @param {string} endDate - YYYY-MM-DD
 * @returns {boolean}
 */
function isInRange(date, startDate, endDate) {
  return date >= startDate && date <= endDate;
}

module.exports = {
  scrapeBB,
  extractDates,
  extractHolidayName,
  isInRange,
};
