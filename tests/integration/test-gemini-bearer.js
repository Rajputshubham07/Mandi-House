const https = require('https');

const key = 'AQ.Ab8RN6lg-ajnfbB6hMegQWK07IuK8ZsRtfMIzZ4WMmh8u2-ieA';

function testBearer() {
  return new Promise((resolve) => {
    const postData = JSON.stringify({
      contents: [{ parts: [{ text: "Hello" }] }]
    });

    const options = {
      hostname: 'generativelanguage.googleapis.com',
      port: 443,
      path: '/v1beta/models/gemini-1.5-flash:generateContent',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${key}`,
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        console.log('Bearer test status:', res.statusCode);
        console.log('Bearer test response:', data.slice(0, 300));
        resolve();
      });
    });

    req.on('error', (e) => {
      console.error('Request error:', e);
      resolve();
    });

    req.write(postData);
    req.end();
  });
}

testBearer();
