const https = require('https');

const DATA_GOV_API_KEY = '579b464db66ec23bdd00000110372b9bd2cd48f37d9bdbad22b8a86c';
const RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070';
const CEDA_BASE_URL = 'https://api.ceda.ashoka.edu.in/v1';
const CEDA_TOKEN = '561b1a29c41e3f0af312b2a6eeee8d2686adb79f101608b8321d362709a7f116';

function fetchUrl(url, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers, timeout: 10000 }, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          data: data,
        });
      });
    });
    req.on('error', (err) => reject(err));
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timed out'));
    });
  });
}

async function run() {
  console.log('=== 1. Testing data.gov.in AGMARKNET API ===');
  const dataGovUrl = `https://api.data.gov.in/resource/${RESOURCE_ID}?api-key=${DATA_GOV_API_KEY}&format=json&limit=5`;
  try {
    const res = await fetchUrl(dataGovUrl, { 'User-Agent': 'KisanMitra-Platform/1.0' });
    console.log('data.gov.in Status:', res.statusCode);
    if (res.statusCode === 200) {
      const json = JSON.parse(res.data);
      console.log('data.gov.in total records available:', json.total || json.count);
      console.log('Sample record fields:', Object.keys(json.records?.[0] || {}));
      console.log('Sample record:', JSON.stringify(json.records?.[0], null, 2));
    } else {
      console.log('data.gov.in response:', res.data.slice(0, 300));
    }
  } catch (err) {
    console.error('data.gov.in error:', err.message);
  }

  console.log('\n=== 2. Testing CEDA Ashoka API ===');
  // Probe root or commodities / markets endpoint
  const cedaTestUrls = [
    `${CEDA_BASE_URL}/`,
    `${CEDA_BASE_URL}/agri/markets`,
    `${CEDA_BASE_URL}/agri/commodities`,
    `${CEDA_BASE_URL}/agri/prices`,
    `${CEDA_BASE_URL}/prices`,
  ];

  for (const cedaUrl of cedaTestUrls) {
    try {
      const res = await fetchUrl(cedaUrl, {
        'Authorization': `Bearer ${CEDA_TOKEN}`,
        'x-api-key': CEDA_TOKEN,
        'User-Agent': 'KisanMitra-Platform/1.0',
        'Accept': 'application/json',
      });
      console.log(`CEDA [${cedaUrl}] -> Status: ${res.statusCode}`);
      if (res.statusCode === 200 || res.statusCode === 400 || res.statusCode === 404) {
        console.log('Response excerpt:', res.data.slice(0, 200));
      }
    } catch (err) {
      console.log(`CEDA [${cedaUrl}] error:`, err.message);
    }
  }
}

run();

