const fs = require('fs');

function getApiKey() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY;
  if (fs.existsSync('.env.local')) {
    const lines = fs.readFileSync('.env.local', 'utf8').split('\n');
    for (const line of lines) {
      if (line.startsWith('GEMINI_API_KEY=')) {
        return line.split('=')[1].trim();
      }
    }
  }
  return '';
}

const key = getApiKey();

async function testHeader() {
  const postData = JSON.stringify({
    contents: [{ parts: [{ text: "Respond in 5 words: 'KisanMitra Gemini Connected!'" }] }]
  });

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': key
    },
    body: postData
  });

  console.log('x-goog-api-key Status:', res.status);
  const data = await res.json();
  console.log('Response:', JSON.stringify(data));
}

testHeader();
