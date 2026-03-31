/**
 * Gemini AI Integration for Holiday Classification
 * Uses free Google Generative AI API
 * Identifies holiday types and provides confidence scores
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
const logger = require('../utils/logger');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * Classify a holiday using Gemini AI
 * @param {string} date - Date in YYYY-MM-DD format
 * @param {string} holidayName - Name of the holiday
 * @returns {Promise<{type: string, confidence: number, description: string}>}
 */
async function classifyHoliday(date, holidayName) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      logger.warn('Gemini API key not configured, using basic classification');
      return getBasicClassification(date, holidayName);
    }

    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

    const prompt = `You are an expert in Bangladesh holidays and calendar events.
    
Analyze the following date and holiday name and provide:
1. Holiday type (e.g., Religious Holiday, National Holiday, Weekend, Cultural Holiday, Bank Holiday, Stock Market Holiday, Shab-e-Barat, Eid, etc.)
2. Confidence score (0.0 to 1.0)
3. Brief description

Date: ${date}
Holiday Name: ${holidayName}

Respond in JSON format:
{
  "type": "holiday type",
  "confidence": 0.95,
  "description": "short description"
}`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    // Parse JSON from response
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      logger.debug('AI Classification result', { date, ...parsed });
      return parsed;
    }

    return getBasicClassification(date, holidayName);
  } catch (error) {
    logger.error('Gemini API error', { error: error.message, date, holidayName });
    return getBasicClassification(date, holidayName);
  }
}

/**
 * Basic classification fallback
 * @param {string} date - Date in YYYY-MM-DD format
 * @param {string} holidayName - Name of the holiday
 * @returns {object} Classification result
 */
function getBasicClassification(date, holidayName) {
  const name = holidayName.toLowerCase();
  
  // Check if it's a weekend
  const dateObj = new Date(date + 'T00:00:00');
  const dayOfWeek = dateObj.getDay();
  if (dayOfWeek === 5 || dayOfWeek === 6) { // Friday = 5, Saturday = 6
    return {
      type: 'Weekend',
      confidence: 1.0,
      description: dayOfWeek === 5 ? 'Friday' : 'Saturday',
    };
  }

  // Keyword-based classification
  const Classifications = [
    { keywords: ['eid', 'eidus', 'fitr', 'adha'], type: 'Religious Holiday' },
    { keywords: ['shab', 'barat', 'night', 'ashura'], type: 'Religious Holiday' },
    { keywords: ['independence', 'victory', 'mourning'], type: 'National Holiday' },
    { keywords: ['independence', 'declaration'], type: 'National Holiday' },
    { keywords: ['labour', 'labor', 'labor day'], type: 'National Holiday' },
    { keywords: ['pohela', 'boishakh', 'bengali', 'new year'], type: 'Cultural Holiday' },
    { keywords: ['christmas', 'bangabandhu', 'mujibur', 'rahman'], type: 'Cultural Holiday' },
    { keywords: ['mother language', 'language day'], type: 'Cultural Holiday' },
    { keywords: ['dse', 'cse', 'stock', 'market', 'exchange'], type: 'Stock Market Holiday' },
    { keywords: ['bank', 'banking'], type: 'Bank Holiday' },
  ];

  for (const classification of Classifications) {
    if (classification.keywords.some(keyword => name.includes(keyword))) {
      return {
        type: classification.type,
        confidence: 0.75,
        description: `Based on keyword analysis: ${holidayName}`,
      };
    }
  }

  // Default classification
  return {
    type: 'Public Holiday',
    confidence: 0.60,
    description: holidayName,
  };
}

/**
 * Batch classify multiple holidays
 * @param {Array<{date: string, name: string}>} holidays
 * @returns {Promise<Array>}
 */
async function classifyHolidays(holidays) {
  const results = [];

  for (const holiday of holidays) {
    const classification = await classifyHoliday(holiday.date, holiday.name);
    results.push({
      ...holiday,
      ...classification,
    });

    // Add delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  return results;
}

module.exports = {
  classifyHoliday,
  classifyHolidays,
  getBasicClassification,
};
