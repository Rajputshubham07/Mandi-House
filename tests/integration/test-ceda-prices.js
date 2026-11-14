const https = require('https');

const CEDA_BASE_URL = 'https://api.ceda.ashoka.edu.in/v1';
const CEDA_TOKEN = '561b1a29c41e3f0af312b2a6eeee8d2686adb79f101608b8321d362709a7f116';

function requestUrl(url, method = 'GET', headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const bodyStr = body ? JSON.stringify(body) : null;
    const reqHeaders = {
      'User-Agent': 'KisanMitra-Platform/1.0',
      'Accept': 'application/json',
      'Authorization': `Bearer ${CEDA_TOKEN}`,
      ...headers,
    };
    if (bodyStr) {
      reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = Buffer.byteLength(bodyStr);
    }

    const options = {
      hostname: urlObj.hostname,
      port: 443,
      path: urlObj.pathname + urlObj.search,
      method: method,
      headers: reqHeaders,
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

    if (bodyStr) {
      req.write(bodyStr);
    }
    req.end();
  });
}

async function testCedaPrices() {
  console.log('Testing CEDA /agmarknet/prices POST with sample payload...');
  // Try with wheat commodity_id: 1
  const payload = {
    commodity_id: 1, // Wheat
    state: "Madhya Pradesh",
    frequency: "monthly"
  };

  const res = await requestUrl(`${CEDA_BASE_URL}/agmarknet/prices`, 'POST', {}, payload);
  console.log('Prices POST Status:', res.statusCode);
  console.log('Prices Data:', res.data.slice(0, 300));
}

testCedaPrices();

