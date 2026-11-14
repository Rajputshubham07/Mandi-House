const https = require('https');

const CEDA_BASE_URL = 'https://api.ceda.ashoka.edu.in/v1';
const CEDA_TOKEN = '561b1a29c41e3f0af312b2a6eeee8d2686adb79f101608b8321d362709a7f116';

function get(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'Authorization': `Bearer ${CEDA_TOKEN}` } }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    }).on('error', reject);
  });
}

async function run() {
  const geo = await get(`${CEDA_BASE_URL}/agmarknet/geographies`);
  console.log('Geographies sample:', JSON.stringify(geo.output?.data?.slice(0, 5), null, 2));
}

run();

