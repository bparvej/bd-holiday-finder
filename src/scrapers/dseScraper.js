/**
 * Dhaka Stock Exchange (DSE) Holiday Scraper
 * Scrapes DSE website for stock exchange holidays
 */

const axios = require('axios');
const cheerio = require('cheerio');
const logger = require('../utils/logger');

const DSE_URL = 'https://www.dsebd.org/';

/**
 * Scrape DSE for holidays
 * @param {string} startDate - YYYY-MM-DD
 * @param {string} endDate - YYYY-MM-DD
 * @returns {Promise<Array>}
 */
async function scrapeDSE(startDate, endDate) {
  try {
    logger.info('Scraping DSE for holidays...');

    const response = await axios.get(DSE_URL, {
      timeout: parseInt(process.env.SCRAPER_TIMEOUT, 10) || 30000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });

    const $ = cheerio.load(response.data);
    const holidays = [];

    // DSE typically lists holidays in tables or announcements
    // Look for holiday-related content
    $('table').each((index, element) => {
      const rows = $(element).find('tr');
      rows.each((i, row) => {
        const text = $(row).text().toLowerCase();
        if (text.includes('holiday') || text.includes('closed') || text.includes('closure')) {
          const cells = $(row).find('td');
          if (cells.length >= 2) {
            const dateStr = $(cells[0]).text().trim();
            const reason = $(cells[1]).text().trim();

            // Try to parse date
            const parsedDate = parseDate(dateStr);
            if (parsedDate && isInRange(parsedDate, startDate, endDate)) {
              holidays.push({
                date: parsedDate,
                name: reason || 'DSE Holiday',
                type: 'Stock Market Holiday',
                source: 'dse',
                confidence: 0.85,
              });
            }
          }
        }
      });
    });

    // Also check announcements section
    $('.announcement, .news, .notice').each((index, element) => {
      const text = $(element).text();
      if (text.toLowerCase().includes('holiday') || text.toLowerCase().includes('closed')) {
        // Extract holiday info
        const dateMatch = text.match(/\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4}/);
        if (dateMatch) {
          const parsedDate = parseDate(dateMatch[0]);
          if (parsedDate && isInRange(parsedDate, startDate, endDate)) {
            holidays.push({
              date: parsedDate,
              name: text.substring(0, 100),
              type: 'Stock Market Holiday',
              source: 'dse',
              confidence: 0.75,
            });
          }
        }
      }
    });

    logger.info(`DSE scraping completed: ${holidays.length} holidays found`);
    return holidays;
  } catch (error) {
    logger.error('DSE scraper error', { error: error.message });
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
  scrapeDSE,
  parseDate,
  isInRange,
};
