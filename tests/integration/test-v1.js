const https = require('https');

const key = 'AQ.Ab8RN6lg-ajnfbB6hMegQWK07IuK8ZsRtfMIzZ4WMmh8u2-ieA';

function testV1() {
  const postData = JSON.stringify({
    contents: [{ parts: [{ text: "Hello" }] }]
  });

  const url = `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${key}`;
  const req = https.request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, (res) => {
    let d = '';
    res.on('data', c => d += c);
    res.on('end', () => console.log('v1 Status:', res.statusCode, 'Data:', d.slice(0, 200)));
  });
  req.write(postData);
  req.end();
}

testV1();
