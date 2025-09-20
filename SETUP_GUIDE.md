# MentorMatch App - Complete Setup Guide

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- MongoDB Atlas account (already configured)
- Expo CLI
- Android Studio (for Android development) or Xcode (for iOS development)

### 1. Backend Setup

```bash
cd backend
npm install
npm run dev
```

Or use the startup script:
```bash
cd backend
start-server.bat
```

The backend will be available at:
- http://localhost:5002
- http://172.20.10.7:5002 (for physical devices)
- http://10.0.2.2:5002 (for Android emulator)

### 2. Mobile App Setup

```bash
cd MentorMatchApp
npm install
npm start
```

Or use the startup script:
```bash
cd MentorMatchApp
start-app.bat
```

## 🔧 Configuration

### Backend Configuration
The backend is pre-configured with:
- ✅ MongoDB Atlas connection
- ✅ JWT authentication
- ✅ Socket.IO for real-time features
- ✅ CORS enabled for mobile app
- ✅ Multiple server URLs for connectivity

### Mobile App Configuration
The app automatically detects the best server URL:
- Tries localhost first
- Falls back to IP address
- Supports Android emulator mapping

## 🧪 Testing the Setup

### Test Backend
```bash
cd backend
node test-backend.js
```

This will test:
- Health endpoint
- Database connection
- User registration
- User login
- Protected routes
- JWT token validation

### Test Mobile App
1. Start the backend server
2. Start the mobile app
3. Try registering a new user
4. Try logging in
5. Check if real-time features work

## 📱 Running on Different Platforms

### Android Emulator
1. Start Android Studio
2. Create/start an AVD
3. In the Expo terminal, press 'a'

### Physical Device
1. Install Expo Go from Play Store/App Store
2. Scan the QR code from Expo terminal
3. Make sure your device is on the same network

### iOS Simulator (Mac only)
1. Install Xcode
2. In the Expo terminal, press 'i'

## 🔐 Authentication Features

### Implemented Features
- ✅ User registration with email/password
- ✅ User login with JWT tokens
- ✅ Token-based authentication
- ✅ Protected routes
- ✅ Password hashing with bcrypt
- ✅ Email verification (configured)
- ✅ Password reset (configured)
- ✅ Social login support (Google/LinkedIn)

### User Roles
- Student
- Alumni
- Faculty
- Admin
- Club
- Fundraiser

## 🌐 Real-time Features

### Socket.IO Implementation
- ✅ Real-time messaging
- ✅ Typing indicators
- ✅ User status updates
- ✅ Notifications
- ✅ Channel/group messaging
- ✅ Connection fallback handling

## 🗄️ Database

### MongoDB Atlas
- ✅ Connected and configured
- ✅ User authentication working
- ✅ All models defined
- ✅ Indexes optimized

### Available Collections
- Users
- Messages
- Events
- Projects
- Teams
- Mentorship requests
- And 50+ other collections

## 🛠️ Troubleshooting

### Backend Issues
1. **Port 5002 already in use**
   ```bash
   netstat -ano | findstr :5002
   taskkill /PID <PID> /F
   ```

2. **MongoDB connection failed**
   - Check internet connection
   - Verify MongoDB Atlas credentials
   - Check IP whitelist in MongoDB Atlas

3. **JWT errors**
   - Verify JWT_SECRET in .env file
   - Check token expiration

### Mobile App Issues
1. **Cannot connect to backend**
   - Ensure backend is running
   - Check network connectivity
   - Try different server URLs in config

2. **Expo issues**
   ```bash
   expo doctor
   expo install --fix
   ```

3. **Metro bundler issues**
   ```bash
   npx react-native start --reset-cache
   ```

## 📋 API Endpoints

### Authentication
- POST `/api/auth/register` - User registration
- POST `/api/auth/login` - User login
- GET `/api/auth/profile` - Get user profile
- POST `/api/auth/logout` - User logout
- POST `/api/auth/refresh-token` - Refresh JWT token

### Core Features
- `/api/mentorship` - Mentorship system
- `/api/events` - Event management
- `/api/messages` - Messaging system
- `/api/teams` - Team formation
- `/api/projects` - Project collaboration
- And 40+ other endpoint groups

## 🔒 Security Features

### Implemented Security
- ✅ JWT token authentication
- ✅ Password hashing (bcrypt)
- ✅ CORS configuration
- ✅ Input validation
- ✅ SQL injection prevention
- ✅ XSS protection
- ✅ Rate limiting ready
- ✅ HTTPS ready for production

## 🚀 Production Deployment

### Backend Deployment
1. Set production environment variables
2. Build the TypeScript code: `npm run build`
3. Start with: `npm start`

### Mobile App Deployment
1. Build for Android: `expo build:android`
2. Build for iOS: `expo build:ios`
3. Submit to app stores

## 📞 Support

If you encounter any issues:
1. Check this setup guide
2. Run the test scripts
3. Check console logs for errors
4. Verify network connectivity
5. Ensure all dependencies are installed

## 🎉 Success Indicators

Your setup is working correctly when:
- ✅ Backend health check returns 200
- ✅ Mobile app connects to backend
- ✅ User registration works
- ✅ User login works
- ✅ Socket connection establishes
- ✅ Real-time features work
- ✅ Database operations succeed

---

**Happy coding! 🚀**