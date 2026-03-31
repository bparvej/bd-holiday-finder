/**
 * Test file for Bangladesh Holiday Finder
 * Run with: npm test
 */

require('dotenv').config();
const logger = require('./utils/logger');
const {
  getAllHolidays,
  getHolidayByDate,
  isHoliday,
  getHolidaysInRange,
  getNextHoliday,
} = require('./holidayEngine');

async function runTests() {
  logger.info('Starting Holiday Finder Tests');

  try {
    // Test 1: Get all holidays in a specific range
    console.log('\n=== Test 1: Get holidays in February 2025 ===');
    const feb2025 = await getHolidaysInRange('2025-02-01', '2025-02-28');
    console.log(`Found ${feb2025.length} holidays in February 2025:`);
    feb2025.forEach(h => {
      console.log(`  ${h.date} - ${h.name} (${h.type})`);
    });

    // Test 2: Check if specific date is holiday
    console.log('\n=== Test 2: Check specific dates ===');
    const testDates = ['2025-02-21', '2025-02-22', '2025-12-25'];
    for (const date of testDates) {
      const isHolidayDate = await isHoliday(date);
      console.log(`  ${date}: ${isHolidayDate ? '✓ Holiday' : '✗ Not a holiday'}`);
    }

    // Test 3: Get specific holiday
    console.log('\n=== Test 3: Get specific holiday ===');
    const march26 = await getHolidayByDate('2025-03-26');
    if (march26) {
      console.log(`  ${march26.date}: ${march26.name}`);
      console.log(`  Type: ${march26.type}`);
      console.log(`  Sources: ${march26.sources.join(', ')}`);
      console.log(`  Confidence: ${march26.confidence}`);
    }

    // Test 4: Get next holiday
    console.log('\n=== Test 4: Get next holiday from today ===');
    const today = new Date().toISOString().split('T')[0];
    const nextHoliday = await getNextHoliday(today);
    if (nextHoliday) {
      console.log(`  From: ${today}`);
      console.log(`  Next: ${nextHoliday.date} - ${nextHoliday.name}`);
    } else {
      console.log('  No upcoming holidays found in the configured date range');
    }

    // Test 5: Get holidays by type
    console.log('\n=== Test 5: Get holidays by type ===');
    const religiousHolidays = await getHolidaysInRange('2025-01-01', '2025-12-31', 'Religious Holiday');
    console.log(`Found ${religiousHolidays.length} religious holidays in 2025:`);
    religiousHolidays.forEach(h => {
      console.log(`  ${h.date} - ${h.name}`);
    });

    // Test 6: Get all holidays in 2025
    console.log('\n=== Test 6: All holidays in 2025 ===');
    const all2025 = await getAllHolidays('2025-01-01', '2025-12-31');
    console.log(`Total holidays in 2025: ${all2025.length}`);
    console.log('First 5 holidays:');
    all2025.slice(0, 5).forEach(h => {
      console.log(`  ${h.date} - ${h.name} (${h.type})`);
    });

    logger.info('All tests completed successfully');
  } catch (error) {
    logger.error('Test error', { error: error.message });
    process.exit(1);
  }
}

// Run tests
runTests().then(() => {
  console.log('\n✅ Tests completed!');
  process.exit(0);
}).catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
