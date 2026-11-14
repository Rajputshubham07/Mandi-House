const fs = require('fs');
const { GoogleGenAI } = require('@google/genai');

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

const apiKey = getApiKey();

async function testGemini() {
  console.log('Testing Gemini API with @google/genai SDK...');
  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: 'Say "KisanMitra AI Gemini is connected!" in Hindi and English.',
    });
    console.log('Gemini API Success!');
    console.log('Response:', response.text);
  } catch (err) {
    console.error('Gemini API call status:', err.status || err.statusCode || 'N/A');
    console.error('Gemini API call error:', err.message);
  }
}

testGemini();
