# Bangladesh Holiday Finder Service

A comprehensive holiday finder service that scrapes multiple sources (DSE, CSE, Bangladesh Bank, FID) and uses Google's Gemini AI to intelligently identify and classify holidays in Bangladesh.

## Features

- **Multi-Source Scraping**
  - DSE (Dhaka Stock Exchange) - Stock market holidays
  - CSE (Chittagong Stock Exchange) - Regional market holidays
  - BB (Bangladesh Bank) - Official government holidays
  - FID (Financial Intelligence Division) - Additional financial holidays
  
- **AI-Powered Classification**
  - Uses free Google Gemini API
  - Identifies holiday types: Weekend, Eid, Religious holidays, National days, etc.
  - Confidence scoring for predictions
  
- **Intelligent Fallback System**
  - Multiple data sources ensure accuracy
  - Falls back through sources if primary fails
  - Returns "no" if all sources fail
  
- **Date Range Filtering**
  - Configurable via .env file
  - Find all holidays within any date range

## Project Structure

```
bd-holiday-finder/
├── .env                          ← Configure dates & API key here
├── .env.example                  ← Example configuration
├── package.json
├── README.md
└── src/
    ├── index.js                  ← Entry point (npm run dev)
    ├── holidayEngine.js          ← Core logic: merge all sources
    ├── routes/
    │   └── holidayRoutes.js      ← All REST endpoints
    ├── scrapers/
    │   ├── dseScraper.js         ← DSE live scraper
    │   ├── cseScraper.js         ← CSE live scraper
    │   ├── bbScraper.js          ← Bangladesh Bank / BanksBD scraper
    │   └── fidScraper.js         ← FID scraper
    ├── ai/
    │   └── gemini.js             ← Free Gemini AI integration
    └── utils/
        ├── staticHolidays.js     ← Full 2025 & 2026 data
        └── logger.js             ← Logging utility
```

## Installation

1. Clone or download the project
2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up configuration:
   ```bash
   cp .env.example .env
   ```

4. Get a free Gemini API key from [Google AI Studio](https://makersuite.google.com/app/apikey)
5. Add your API key to `.env` file:
   ```
   GEMINI_API_KEY=your_key_here
   ```

## Usage

### Start the service
```bash
npm run dev
```

The API will be available at `http://localhost:3000`

### API Endpoints

#### Get all holidays in date range
```bash
GET /api/holidays
```

Query parameters:
- `startDate` (optional): YYYY-MM-DD format (default: from .env)
- `endDate` (optional): YYYY-MM-DD format (default: from .env)

Response:
```json
{
  "success": true,
  "holidays": [
    {
      "date": "2025-02-26",
      "type": "National Day",
      "bengaliName": "স্বাধীনতা দিবস",
      "sources": ["bb", "static"],
      "confidence": 0.95,
      "description": "Independence Day of Bangladesh"
    },
    {
      "date": "2025-03-01",
      "type": "Weekend",
      "sources": ["calendar"],
      "confidence": 1.0
    }
  ],
  "dateRange": {
    "start": "2025-02-01",
    "end": "2025-03-31"
  }
}
```

#### Get holiday by specific date
```bash
GET /api/holidays/:date
```

Parameters:
- `date`: YYYY-MM-DD format

#### Get scraper status
```bash
GET /api/status
```

Returns health status of all scrapers

## Configuration (.env)

```
# Gemini AI Configuration
GEMINI_API_KEY=your_free_gemini_api_key_here

# Date Range for Holiday Search (YYYY-MM-DD)
START_DATE=2025-01-01
END_DATE=2026-12-31

# Server Configuration
PORT=3000
NODE_ENV=development

# Scraper Configuration
SCRAPER_TIMEOUT=30000
ENABLE_DSE_SCRAPER=true
ENABLE_CSE_SCRAPER=true
ENABLE_BB_SCRAPER=true
ENABLE_FID_SCRAPER=true

# Logging
LOG_LEVEL=info
```

## Holiday Types Identified

- **Weekend**: Saturday, Friday
- **National Holidays**: Independence Day, Victory Day, etc.
- **Religious Holidays**: Eid-ul-Fitr, Eid-ul-Adha, etc.
- **Cultural Events**: Pohela Boishakh, etc.
- **Stock Market Holidays**: DSE/CSE specific closures
- **Bank Holidays**: Official banking holidays

## How It Works

1. **Data Gathering**
   - Scrapers collect data from DSE, CSE, Bangladesh Bank websites
   - Static data for 2025-2026 loaded from local database
   - FID data fetched if available

2. **Data Merging**
   - Holiday Engine consolidates all sources
   - Deduplicates entries
   - Resolves conflicts using confidence scoring

3. **AI Classification**
   - Gemini AI analyzes each date
   - Identifies holiday type with confidence score
   - Provides Bengali translations
   - Tags data sources

4. **Response**
   - Returns filtered results for requested date range
   - Falls back to next source if primary fails
   - Returns "no" if no data found anywhere

## Error Handling

- If a scraper fails, system automatically tries the next source
- Static holidays always available as fallback
- If all sources fail for a date: returns "no holiday"
- Comprehensive logging of all scraping attempts

## Free API Keys Needed

1. **Gemini API Key** (free tier available)
   - Visit: https://makersuite.google.com/app/apikey
   - Sign in with Google account
   - Create new API key
   - No credit card required for free tier

## Supported Scrapers

| Source | Type | Priority | Fallback |
|--------|------|----------|----------|
| Bangladesh Bank | Official | 1 | Static data |
| DSE | Stock Exchange | 2 | CSE |
| CSE | Stock Exchange | 3 | Static |
| FID | Financial | 4 | Static |
| Static Database | Offline | 5 | None |

## Future Enhancements

- Cache results in Redis for performance
- Webhook notifications for holiday updates
- Mobile app integration
- Historical data archives
- Multi-language support

## Troubleshooting

### No holidays showing
- Check .env file is properly configured
- Verify API key is valid
- Check internet connection
- Review logs for scraper errors

### API key errors
- Regenerate key from Google AI Studio
- Ensure key has proper permissions
- Check for spaces/special characters in .env

### Scraper timeouts
- Increase `SCRAPER_TIMEOUT` in .env
- Check if target websites are accessible
- Verify internet connectivity

## License

MIT

## Support

For issues and questions, check the logs and verify all configuration is correct.
