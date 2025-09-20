import dotenv from 'dotenv';
import connectDB from './config/db';
import app from './app';
import { Server } from 'socket.io';
import { createServer } from 'http';
import SchedulerService from './services/SchedulerService';
import jwt from 'jsonwebtoken';
import User from './models/User';
import { validateEnvironmentVariables } from './utils/validateEnv';
import { setupChannelSocket } from './sockets/channelSocket';


dotenv.config();
validateEnvironmentVariables();

const PORT = parseInt(process.env.PORT || '5002', 10);

if (!process.env.JWT_SECRET) {
  console.warn('WARNING: JWT_SECRET not set. Using default for development.');
  process.env.JWT_SECRET = 'default_jwt_secret_for_development';
}

let io: any;

const getIO = () => {
  if (!io) {
    throw new Error('Socket.io not initialized!');
  }
  return io;
};

export { io, getIO };

const startServer = async () => {
  try {
    await connectDB();
    SchedulerService.init();
    
    const server = createServer(app);
    
    // Initialize Socket.IO with proper CORS
    const socketIO = new Server(server, {
      cors: {
        origin: [
          process.env.FRONTEND_URL || 'http://localhost:3000',
          'http://localhost:3002',
          'http://172.20.10.7:3000',
          'http://10.0.2.2:3000' // Android emulator
        ],
        methods: ['GET', 'POST'],
        credentials: true
      },
      transports: ['websocket', 'polling']
    });
    
    // Setup socket handlers
    setupChannelSocket(socketIO);
    io = socketIO;
    
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📡 Socket.IO server ready`);
    });

    const shutdown = () => {
      console.log('Shutting down gracefully...');
      socketIO.close();
      server.close(() => process.exit(0));
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);

  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
