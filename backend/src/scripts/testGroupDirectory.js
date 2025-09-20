const axios = require('axios');

// Test script to verify the group directory endpoint
async function testGroupDirectory() {
  try {
    // Test with a sample group ID
    const groupId = '68c7df92f709fd9beac51de2';
    const response = await axios.get(`http://localhost:5002/api/networking/groups/${groupId}/directory`, {
      headers: {
        'Authorization': 'Bearer your_test_token_here'
      }
    });
    
    console.log('✅ API Response:', response.data);
  } catch (error) {
    console.error('❌ API Error:', error.response?.data || error.message);
  }
}

testGroupDirectory();