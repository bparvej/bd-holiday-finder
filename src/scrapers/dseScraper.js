/**
 * Dhaka Stock Exchange (DSE) Holiday Scraper
 * Scrapes DSE website for stock exchange holidays
 */

const axios = require('axios');
const cheerio = require('cheerio');
const logger = require('../utils/logger');

const DSE_URL = process.env.DSE_URL || 'https://www.dsebd.org/hts.php';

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

    logger.debug('DSE page loaded, looking for tables...');
    console.log('DEBUG: Page title:', $('title').text());
    console.log('DEBUG: Number of tables found:', $('table').length);
    console.log('DEBUG: Page contains "List of Holidays":', response.data.includes('List of Holidays'));

    // Find the holiday table - look for the specific text about holidays
    let holidayTable = null;
    $('table').each((i, el) => {
      const text = $(el).text().toLowerCase();
      console.log(`DEBUG: Checking table ${i}: ${text.substring(0, 150)}`);
      if (text.includes('list of holidays') || text.includes('dse will observe') || text.includes('calendar year 2026')) {
        holidayTable = $(el);
        console.log(`DEBUG: Found holiday table at index ${i}`);
        return false; // Break out of each loop
      }
    });

    if (holidayTable.length === 0) {
      console.log('DEBUG: No holiday table found');
      return holidays;
    }

    console.log('DEBUG: Found holiday table');

    // Parse holiday rows
    holidayTable.find('tr').each((i, row) => {
      const cells = $(row).find('td');
      if (cells.length >= 3) {
        const holidayName = $(cells[0]).text().trim();
        const dateText = $(cells[1]).text().trim();
        const daysText = $(cells[3]).text().trim();

        console.log(`DEBUG: Processing holiday: ${holidayName} - ${dateText} - ${daysText}`);

        if (holidayName && dateText && holidayName !== 'Name of Holidays') {
          // Handle date ranges like "17 March - 23 March"
          if (dateText.includes('-')) {
            const dateRange = dateText.split('-').map(d => d.trim());
            if (dateRange.length === 2) {
              const startDateStr = dateRange[0];
              const endDateStr = dateRange[1];

              // Parse start date
              const startParsed = parseDate(startDateStr);
              if (startParsed && isInRange(startParsed, startDate, endDate)) {
                holidays.push({
                  date: startParsed,
                  name: holidayName,
                  type: 'Stock Market Holiday',
                  source: 'dse',
                  confidence: 0.95,
                });
              }

              // Parse end date if different from start
              const endParsed = parseDate(endDateStr);
              if (endParsed && endParsed.getTime() !== startParsed?.getTime() && isInRange(endParsed, startDate, endDate)) {
                holidays.push({
                  date: endParsed,
                  name: `${holidayName} (End)`,
                  type: 'Stock Market Holiday',
                  source: 'dse',
                  confidence: 0.95,
                });
              }
            }
          } else {
            // Single date
            const parsedDate = parseDate(dateText);
            if (parsedDate && isInRange(parsedDate, startDate, endDate)) {
              holidays.push({
                date: parsedDate,
                name: holidayName,
                type: 'Stock Market Holiday',
                source: 'dse',
                confidence: 0.95,
              });
            }
          }
        }
      }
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
  // Handle formats like "04 February", "17 March - 23 March", "11-12 February"
  const monthNames = {
    'january': '01', 'february': '02', 'march': '03', 'april': '04',
    'may': '05', 'june': '06', 'july': '07', 'august': '08',
    'september': '09', 'october': '10', 'november': '11', 'december': '12'
  };

  // First try month name format: "04 February"
  const monthNamePattern = /(\d{1,2})\s+([a-zA-Z]+)(?:\s+(\d{4}))?/i;
  const monthMatch = dateStr.match(monthNamePattern);
  if (monthMatch) {
    const [, day, monthName, year] = monthMatch;
    const month = monthNames[monthName.toLowerCase()];
    if (month) {
      const fullYear = year || '2026'; // Default to 2026 if no year specified
      return `${fullYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
  }

  // Fallback to original numeric patterns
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
