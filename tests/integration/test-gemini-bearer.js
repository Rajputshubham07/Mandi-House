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

async function testBearer() {
  const postData = JSON.stringify({
    contents: [{ parts: [{ text: "Hello" }] }]
  });

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${key}`
    },
    body: postData
  });

  console.log('Bearer test status:', res.status);
  const data = await res.json();
  console.log('Bearer test response:', JSON.stringify(data).slice(0, 300));
}

testBearer();
