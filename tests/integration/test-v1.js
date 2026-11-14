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

async function testV1() {
  const postData = JSON.stringify({
    contents: [{ parts: [{ text: "Hello" }] }]
  });

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: postData
  });

  console.log('v1beta Status:', res.status);
  const data = await res.json();
  console.log('Data:', JSON.stringify(data).slice(0, 300));
}

testV1();
