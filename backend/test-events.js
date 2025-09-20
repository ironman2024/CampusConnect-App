const axios = require('axios');

async function testEvents() {
  try {
    console.log('Testing events API...');
    
    // Test events endpoint
    const response = await axios.get('http://172.20.10.7:5002/api/events');
    console.log('Events response:', response.data);
    
    // Test alumni events endpoint
    const alumniResponse = await axios.get('http://172.20.10.7:5002/api/alumni/events');
    console.log('Alumni events response:', alumniResponse.data);
    
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

testEvents();