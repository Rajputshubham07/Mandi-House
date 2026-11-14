const https = require('https');

const DATA_GOV_API_KEY = '579b464db66ec23bdd00000110372b9bd2cd48f37d9bdbad22b8a86c';
const RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070';

async function testFilter() {
  const url = `https://api.data.gov.in/resource/${RESOURCE_ID}?api-key=${DATA_GOV_API_KEY}&format=json&limit=5&filters[state]=Madhya Pradesh`;
  https.get(url, { headers: { 'User-Agent': 'KisanMitra-Platform/1.0' } }, (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      const json = JSON.parse(data);
      console.log('Filtered total for MP:', json.total || json.count);
      console.log('MP records count:', json.records?.length);
      console.log('Sample record:', json.records?.[0]?.market, json.records?.[0]?.commodity, json.records?.[0]?.modal_price);
    });
  });
}

testFilter();

