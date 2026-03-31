const axios = require('axios');
const cheerio = require('cheerio');

async function testDSE() {
  try {
    console.log('Testing DSE scraper...');

    const response = await axios.get('https://www.dsebd.org/hts.php', {
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });

    const $ = cheerio.load(response.data);
    console.log('Page title:', $('title').text());
    console.log('Number of tables:', $('table').length);

    // Find holiday table
    let holidayTable = null;
    $('table').each((i, el) => {
      const text = $(el).text().toLowerCase();
      console.log(`Table ${i}: ${text.substring(0, 100)}...`);
      if (text.includes('list of holidays')) {
        holidayTable = $(el);
        console.log(`Found holiday table at index ${i}`);
        return false;
      }
    });

    if (holidayTable) {
      console.log('Holiday table found, parsing rows...');
      holidayTable.find('tr').each((i, row) => {
        const cells = $(row).find('td');
        if (cells.length >= 3) {
          const name = $(cells[0]).text().trim();
          const date = $(cells[1]).text().trim();
          console.log(`Row ${i}: ${name} - ${date}`);
        }
      });
    } else {
      console.log('No holiday table found');
    }

  } catch (error) {
    console.error('Error:', error.message);
  }
}

testDSE();