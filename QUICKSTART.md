# Quick Start Guide

## 1. Installation

```bash
# Install dependencies
npm install
```

## 2. Configuration

### Copy the example .env file
```bash
cp .env.example .env
```

### Edit .env and add your Gemini API key

**How to get a free Gemini API key:**
1. Visit: https://makersuite.google.com/app/apikey
2. Sign in with your Google account (no credit card needed)
3. Click "Create API Key"
4. Copy the key to your `.env` file

```env
GEMINI_API_KEY=your_key_here
```

### Configure date range (optional)
```env
# Default is 2025-01-01 to 2026-12-31
START_DATE=2025-01-01
END_DATE=2026-12-31
```

## 3. Run the Service

```bash
# Start development server
npm run dev
```

Server will start at **http://localhost:3000**

## 4. Test the API

### Get all holidays in February 2025
```bash
curl "http://localhost:3000/api/holidays?startDate=2025-02-01&endDate=2025-02-28"
```

### Check if a specific date is a holiday
```bash
curl "http://localhost:3000/api/holidays/2025-02-26"
```

### Check if today is a holiday
```bash
curl "http://localhost:3000/api/check/2025-03-26"
```

### Get the next upcoming holiday
```bash
curl "http://localhost:3000/api/next-holiday"
```

### Get service status
```bash
curl "http://localhost:3000/api/status"
```

## 5. Test the Core Functions

```bash
npm test
```

This will run various tests to verify:
- Holiday collection from all sources
- Holiday date checking
- Next holiday detection
- Holiday type filtering
- Specific date retrieval

## How It Works

### Data Collection
1. **Web Scrapers** - Collect from DSE, CSE, Bangladesh Bank, FID websites
2. **Static Database** - Fallback data for 2025-2026
3. **Consolidation** - Merge and deduplicate from all sources
4. **AI Classification** - Gemini AI identifies holiday types

### Holiday Types Identified
- National Holidays (Independence Day, Victory Day, etc.)
- Religious Holidays (Eid, Shab-e-Barat, etc.)
- Cultural Events (Pohela Boishakh, etc.)
- Stock Market Holidays (DSE/CSE closures)
- Bank Holidays (Banking sector closures)
- Weekends (Friday, Saturday)

### Response Format

```json
{
  "success": true,
  "holiday": {
    "date": "2025-02-26",
    "name": "Independence Day",
    "bengaliName": "স্বাধীনতা দিবস",
    "type": "National Holiday",
    "sources": ["bb", "static"],
    "confidence": 0.95,
    "description": "Independence Day of Bangladesh"
  }
}
```

If a date is NOT a holiday:
```json
{
  "success": false,
  "message": "no",
  "error": "No holiday found for this date"
}
```

## Troubleshooting

### "API key not found" error
- Check `.env` file exists and has `GEMINI_API_KEY` set
- Verify the key is valid from Google AI Studio

### "No holidays found" 
- Check the date range in your query
- Verify `START_DATE` and `END_DATE` in .env cover the range you're querying
- Try `/api/status` to verify service is running

### Scraper timeouts
- Increase `SCRAPER_TIMEOUT` in `.env` (default: 30000ms)
- Check your internet connection
- Verify target websites are accessible

## Environment Variables Reference

```env
# Required
GEMINI_API_KEY=your_api_key_here

# Date range
START_DATE=2025-01-01
END_DATE=2026-12-31

# Server
PORT=3000
NODE_ENV=development

# Scrapers
SCRAPER_TIMEOUT=30000
ENABLE_DSE_SCRAPER=true
ENABLE_CSE_SCRAPER=true
ENABLE_BB_SCRAPER=true
ENABLE_FID_SCRAPER=true

# Logging
LOG_LEVEL=info
```

## API Endpoints Summary

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | API information |
| `/health` | GET | Health check |
| `/api/status` | GET | Service status |
| `/api/holidays` | GET | Get holidays in date range |
| `/api/holidays/:date` | GET | Get specific holiday |
| `/api/check/:date` | GET | Check if date is holiday |
| `/api/next-holiday` | GET | Get next upcoming holiday |

## Example API Calls

### Python
```python
import requests

# Get all holidays in March 2025
response = requests.get('http://localhost:3000/api/holidays', params={
    'startDate': '2025-03-01',
    'endDate': '2025-03-31'
})

holidays = response.json()['holidays']
for holiday in holidays:
    print(f"{holiday['date']}: {holiday['name']}")
```

### JavaScript/Node.js
```javascript
const axios = require('axios');

const response = await axios.get('http://localhost:3000/api/holidays', {
  params: { startDate: '2025-03-01', endDate: '2025-03-31' }
});

console.log(response.data.holidays);
```

### Node.js Direct (No HTTP)
```javascript
const { getAllHolidays } = require('./src/holidayEngine');

const holidays = await getAllHolidays('2025-03-01', '2025-03-31');
holidays.forEach(h => console.log(`${h.date}: ${h.name}`));
```

## Performance Notes

- First call takes longer (scrapers run)
- Consider caching results for repeated queries
- Gemini API calls may have rate limits (free tier)
- Static data always available as fallback

## Support

For detailed documentation, see `README.md`
For API documentation, see endpoint responses
