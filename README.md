# CampusConnect-App

A comprehensive mobile application for campus networking, mentorship, and alumni engagement.

## Features

- 🔐 **Authentication System** - JWT-based login/register
- 📱 **Social Feed** - Posts with images and interactions
- 🎪 **Events Management** - Create and register for events
- 👥 **Mentorship Platform** - Connect mentors and mentees
- 🎓 **Alumni Network** - Professional networking
- 💬 **Real-time Chat** - Socket.IO messaging
- 📊 **Analytics Dashboard** - User engagement metrics

## Tech Stack

### Backend
- Node.js + Express
- MongoDB + Mongoose
- JWT Authentication
- Socket.IO for real-time features
- Multer for file uploads

### Mobile App
- React Native + Expo
- TypeScript
- React Navigation
- React Native Paper (UI)
- Axios for API calls

## Quick Start

### Backend Setup
```bash
cd backend
npm install
npm run dev
```

### Mobile App Setup
```bash
cd MentorMatchApp
npm install
npm start
```

## API Endpoints

- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/events` - Get events
- `POST /api/events/:id/register` - Register for event
- `GET /api/posts/feed` - Get posts feed
- `POST /api/posts/:id/like` - Like a post

## Environment Variables

Create `.env` file in backend directory:
```
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
PORT=5002
```

## Project Structure

```
mobile app/
├── backend/           # Node.js backend
│   ├── src/
│   │   ├── controllers/
│   │   ├── models/
│   │   ├── routes/
│   │   └── services/
│   └── uploads/       # File storage
└── MentorMatchApp/    # React Native app
    └── src/
        ├── screens/
        ├── services/
        ├── components/
        └── navigation/
```

## Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request