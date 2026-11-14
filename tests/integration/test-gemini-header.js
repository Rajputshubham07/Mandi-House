const https = require('https');

const key = 'AQ.Ab8RN6lg-ajnfbB6hMegQWK07IuK8ZsRtfMIzZ4WMmh8u2-ieA';

function testHeader() {
  const postData = JSON.stringify({
    contents: [{ parts: [{ text: "Respond in 5 words: 'KisanMitra Gemini Connected!'" }] }]
  });

  const options = {
    hostname: 'generativelanguage.googleapis.com',
    port: 443,
    path: '/v1beta/models/gemini-1.5-flash:generateContent',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': key,
      'Content-Length': Buffer.byteLength(postData)
    },
    timeout: 10000
  };

  const req = https.request(options, (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      console.log('x-goog-api-key Status:', res.statusCode);
      console.log('Response:', data);
    });
  });

  req.on('error', console.error);
  req.write(postData);
  req.end();
}

testHeader();
