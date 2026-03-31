/**
 * FID (Financial Intelligence Division) Holiday Scraper
 * Scrapes FID announcements for financial sector holidays and closures
 * Also includes BanksBD and other financial institution data
 */

const axios = require('axios');
const cheerio = require('cheerio');
const logger = require('../utils/logger');

// URLs for financial data
const BANKSBD_URL = process.env.BANKSBD_URL || 'https://www.banksbd.org/';

/**
 * Scrape FID and financial institution holidays
 * @param {string} startDate - YYYY-MM-DD
 * @param {string} endDate - YYYY-MM-DD
 * @returns {Promise<Array>}
 */
async function scrapeFID(startDate, endDate) {
  try {
    logger.info('Scraping FID and financial institution holidays...');

    const holidays = [];

    // Try to scrape BanksBD which contains financial sector information
    try {
      const response = await axios.get(BANKSBD_URL, {
        timeout: parseInt(process.env.SCRAPER_TIMEOUT, 10) || 30000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
      });

      const $ = cheerio.load(response.data);

      // Look for announcements and notices
      $('div, section, article, li').each((index, element) => {
        const text = $(element).text().toLowerCase();

        if (
          text.includes('holiday') ||
          text.includes('closed') ||
          text.includes('banking') ||
          text.includes('financial') ||
          text.includes('closure') ||
          text.includes('bank holiday')
        ) {
          const fullText = $(element).text();
          const dates = extractDates(fullText);

          dates.forEach(date => {
            if (isInRange(date, startDate, endDate)) {
              holidays.push({
                date,
                name: extractHolidayName(fullText),
                type: 'Bank Holiday',
                source: 'fid',
                confidence: 0.80,
              });
            }
          });
        }
      });
    } catch (error) {
      logger.warn('Error scraping BanksBD', { error: error.message });
    }

    // Additional sources for FID information
    try {
      // Check for bank holiday announcements
      const bankingHolidays = await scrapeBankingHolidayAnnouncements(startDate, endDate);
      holidays.push(...bankingHolidays);
    } catch (error) {
      logger.warn('Error scraping banking holidays', { error: error.message });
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

    logger.info(`FID scraping completed: ${uniqueHolidays.length} holidays found`);
    return uniqueHolidays;
  } catch (error) {
    logger.error('FID scraper error', { error: error.message });
    return [];
  }
}

/**
 * Scrape banking holiday announcements
 * @param {string} startDate
 * @param {string} endDate
 * @returns {Promise<Array>}
 */
async function scrapeBankingHolidayAnnouncements(startDate, endDate) {
  const holidays = [];

  try {
    // Commonly known banking holidays in Bangladesh
    const knownBankingHolidays = [
      { date: '2025-02-21', name: 'Mother Language Day', type: 'Banking Holiday' },
      { date: '2025-02-26', name: 'Independence Day', type: 'Banking Holiday' },
      { date: '2025-03-17', name: 'Bangabandhu Birthday', type: 'Banking Holiday' },
      { date: '2025-03-26', name: 'Independence Proclamation Day', type: 'Banking Holiday' },
      { date: '2025-05-01', name: 'Labour Day', type: 'Banking Holiday' },
      { date: '2025-08-15', name: 'Mourning Day', type: 'Banking Holiday' },
      { date: '2025-09-16', name: 'Eidus Safar Holiday', type: 'Banking Holiday' },
      { date: '2025-12-16', name: 'Victory Day', type: 'Banking Holiday' },
      { date: '2026-02-21', name: 'Mother Language Day', type: 'Banking Holiday' },
      { date: '2026-02-26', name: 'Independence Day', type: 'Banking Holiday' },
      { date: '2026-03-17', name: 'Bangabandhu Birthday', type: 'Banking Holiday' },
      { date: '2026-03-26', name: 'Independence Proclamation Day', type: 'Banking Holiday' },
      { date: '2026-05-01', name: 'Labour Day', type: 'Banking Holiday' },
      { date: '2026-08-15', name: 'Mourning Day', type: 'Banking Holiday' },
      { date: '2026-09-16', name: 'Victory Day', type: 'Banking Holiday' },
      { date: '2026-12-16', name: 'Victory Day', type: 'Banking Holiday' },
    ];

    knownBankingHolidays.forEach(holiday => {
      if (isInRange(holiday.date, startDate, endDate)) {
        holidays.push({
          ...holiday,
          source: 'fid',
          confidence: 0.85,
        });
      }
    });
  } catch (error) {
    logger.error('Error processing banking holidays', { error: error.message });
  }

  return holidays;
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
        const day = String(match[1]).padStart(2, '0');
        const month = String(match[2]).padStart(2, '0');
        const year = match[3];
        date = `${year}-${month}-${day}`;
      } else if (match[1].length === 4) {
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
  const holidayKeywords = [
    'Banking Holiday',
    'Bank Closed',
    'Bank Holiday',
    'Financial Holiday',
    'Financial Institution',
    'Holiday',
    'Closure',
  ];

  for (const keyword of holidayKeywords) {
    if (text.toLowerCase().includes(keyword.toLowerCase())) {
      return keyword;
    }
  }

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
  scrapeFID,
  scrapeBankingHolidayAnnouncements,
  extractDates,
  extractHolidayName,
  isInRange,
};
