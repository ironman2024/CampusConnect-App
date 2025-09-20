import mongoose from 'mongoose';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';

dotenv.config();

// Simulate checking a JWT token
function checkToken() {
  // This would be the token from localStorage in the browser
  // You can get this from the browser's developer tools -> Application -> Local Storage
  const sampleToken = 'YOUR_TOKEN_HERE'; // Replace with actual token from browser
  
  try {
    const decoded = jwt.verify(sampleToken, process.env.JWT_SECRET || 'default_jwt_secret_for_development') as any;
    console.log('✅ Token is valid');
    console.log('🔍 Decoded token:', decoded);
    console.log('👤 User ID:', decoded.userId);
    return decoded.userId;
  } catch (error) {
    console.log('❌ Token is invalid:', error.message);
    return null;
  }
}

async function main() {
  console.log('🔍 To debug the connection requests issue:');
  console.log('1. Open browser developer tools');
  console.log('2. Go to Application -> Local Storage');
  console.log('3. Find the "token" key and copy its value');
  console.log('4. Replace YOUR_TOKEN_HERE in this script with that token');
  console.log('5. Run this script again');
  
  // For now, just check if JWT_SECRET is set
  console.log('🔑 JWT_SECRET is set:', !!process.env.JWT_SECRET);
  
  // checkToken(); // Uncomment after adding real token
}

main();