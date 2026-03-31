/**
 * Chittagong Stock Exchange (CSE) Holiday Scraper
 * Scrapes CSE website for stock exchange holidays
 */

const axios = require('axios');
const cheerio = require('cheerio');
const logger = require('../utils/logger');

const CSE_URL = process.env.CSE_URL || 'https://www.cse.com.bd/about/holidays';

/**
 * Scrape CSE for holidays
 * @param {string} startDate - YYYY-MM-DD
 * @param {string} endDate - YYYY-MM-DD
 * @returns {Promise<Array>}
 */
async function scrapeCSE(startDate, endDate) {
  try {
    logger.info('Scraping CSE for holidays...');

    const response = await axios.get(CSE_URL, {
      timeout: parseInt(process.env.SCRAPER_TIMEOUT, 10) || 30000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });

    const $ = cheerio.load(response.data);
    const holidays = [];

    // CSE holiday page has a specific table structure for holidays
    // Look for tables containing holiday information
    $('table, .holiday-table, .trading-holidays, #holidays').each((index, element) => {
      const rows = $(element).find('tr');
      rows.each((i, row) => {
        const cells = $(row).find('td, th');
        if (cells.length >= 2) {
          const dateStr = $(cells[0]).text().trim();
          const reason = $(cells[1]).text().trim();

          // Check if this looks like a holiday entry
          const text = $(row).text().toLowerCase();
          if (text.includes('holiday') || text.includes('closed') || text.includes('closure') ||
              text.includes('trading') || text.includes('market') || text.includes('suspension') ||
              reason.toLowerCase().includes('holiday') || reason.toLowerCase().includes('closed') ||
              reason.toLowerCase().includes('trading') || reason.toLowerCase().includes('market')) {

            const parsedDate = parseDate(dateStr);
            if (parsedDate && isInRange(parsedDate, startDate, endDate)) {
              holidays.push({
                date: parsedDate,
                name: reason || 'CSE Holiday',
                type: 'Stock Market Holiday',
                source: 'cse',
                confidence: 0.85,
              });
            }
          }
        }
      });
    });

    // Check announcements and notices on holiday page
    $('.announcement, .news, .notice, .holiday-info, .trading-notice').each((index, element) => {
      const text = $(element).text();
      if (text.toLowerCase().includes('holiday') || text.toLowerCase().includes('closed') ||
          text.toLowerCase().includes('trading') || text.toLowerCase().includes('market')) {
        const dateMatch = text.match(/\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4}/);
        if (dateMatch) {
          const parsedDate = parseDate(dateMatch[0]);
          if (parsedDate && isInRange(parsedDate, startDate, endDate)) {
            holidays.push({
              date: parsedDate,
              name: text.substring(0, 100),
              type: 'Stock Market Holiday',
              source: 'cse',
              confidence: 0.75,
            });
          }
        }
      }
    });

    logger.info(`CSE scraping completed: ${holidays.length} holidays found`);
    return holidays;
  } catch (error) {
    logger.error('CSE scraper error', { error: error.message });
    return [];
  }
}

/**
 * Parse date string to YYYY-MM-DD format
 * @param {string} dateStr
 * @returns {string|null}
 */
function parseDate(dateStr) {
  const patterns = [
    /(\d{4})-(\d{1,2})-(\d{1,2})/,
    /(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/,
    /(\d{1,2})[-\/](\d{1,2})[-\/](\d{2})/,
  ];

  for (const pattern of patterns) {
    const match = dateStr.match(pattern);
    if (match) {
      let year, month, day;

      if (match[1].length === 4) {
        [, year, month, day] = match;
      } else if (match[3].length === 4) {
        [, day, month, year] = match;
      } else {
        [, day, month, year] = match;
        year = parseInt(year) < 50 ? 2000 + parseInt(year) : 1900 + parseInt(year);
      }

      month = String(month).padStart(2, '0');
      day = String(day).padStart(2, '0');

      return `${year}-${month}-${day}`;
    }
  }

  return null;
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
  scrapeCSE,
  parseDate,
  isInRange,
};
