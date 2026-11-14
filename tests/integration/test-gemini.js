const { GoogleGenerativeAI } = require('@google/generative-ai');

const apiKey = 'AQ.Ab8RN6lg-ajnfbB6hMegQWK07IuK8ZsRtfMIzZ4WMmh8u2-ieA';

async function testGemini() {
  console.log('Testing Gemini API key...');
  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent('Say "KisanMitra AI Gemini is connected!" in Hindi and English.');
    console.log('Gemini API Success!');
    console.log('Response:', result.response.text());
  } catch (err) {
    console.error('Gemini API call error:', err.message);
  }
}

testGemini();
