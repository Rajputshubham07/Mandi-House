const https = require('https');

const CEDA_BASE_URL = 'https://api.ceda.ashoka.edu.in/v1';
const CEDA_TOKEN = '561b1a29c41e3f0af312b2a6eeee8d2686adb79f101608b8321d362709a7f116';

function requestUrl(url, method = 'GET', headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const options = {
      hostname: urlObj.hostname,
      port: 443,
      path: urlObj.pathname + urlObj.search,
      method: method,
      headers: {
        'User-Agent': 'KisanMitra-Platform/1.0',
        'Accept': 'application/json',
        ...headers,
      },
      timeout: 10000,
    };

    const req = https.request(options, (res) => {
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
      reject(new Error('Timed out'));
    });

    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

async function testCeda() {
  console.log('Testing CEDA /agmarknet/commodities with different auth headers...');
  const endpoint = `${CEDA_BASE_URL}/agmarknet/commodities`;

  // Test 1: Bearer
  const res1 = await requestUrl(endpoint, 'GET', { 'Authorization': `Bearer ${CEDA_TOKEN}` });
  console.log('Bearer Auth -> Status:', res1.statusCode, 'Data:', res1.data.slice(0, 150));

  // Test 2: Raw Authorization
  const res2 = await requestUrl(endpoint, 'GET', { 'Authorization': CEDA_TOKEN });
  console.log('Raw Auth -> Status:', res2.statusCode, 'Data:', res2.data.slice(0, 150));

  // Test 3: x-api-key
  const res3 = await requestUrl(endpoint, 'GET', { 'x-api-key': CEDA_TOKEN });
  console.log('x-api-key -> Status:', res3.statusCode, 'Data:', res3.data.slice(0, 150));

  // Test 4: api-key
  const res4 = await requestUrl(endpoint, 'GET', { 'api-key': CEDA_TOKEN });
  console.log('api-key -> Status:', res4.statusCode, 'Data:', res4.data.slice(0, 150));
}

testCeda();

