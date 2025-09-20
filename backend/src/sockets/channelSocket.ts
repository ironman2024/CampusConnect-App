import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from '../models/User';

export const setupChannelSocket = (io: Server) => {
  // Authentication middleware for socket connections
  io.use(async (socket: Socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication error: No token provided'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
      const user = await User.findById(decoded.userId);
      
      if (!user) {
        return next(new Error('Authentication error: User not found'));
      }

      (socket as any).userId = user._id.toString();
      (socket as any).user = user;
      next();
    } catch (error) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const userId = (socket as any).userId;
    const user = (socket as any).user;
    
    console.log(`User connected: ${user.name} (${userId})`);
    
    // Join user to their personal room
    socket.join(userId);
    
    // Handle joining specific rooms
    socket.on('join_room', (roomId: string) => {
      socket.join(roomId);
      console.log(`User ${userId} joined room: ${roomId}`);
    });

    // Handle leaving rooms
    socket.on('leave_room', (roomId: string) => {
      socket.leave(roomId);
      console.log(`User ${userId} left room: ${roomId}`);
    });

    // Handle direct messages
    socket.on('send_message', (data: { recipientId: string; message: any }) => {
      console.log(`Message from ${userId} to ${data.recipientId}`);
      
      // Send to recipient
      socket.to(data.recipientId).emit('new_message', {
        ...data.message,
        senderId: userId,
        timestamp: new Date()
      });
      
      // Confirm to sender
      socket.emit('message_sent', {
        ...data.message,
        recipientId: data.recipientId,
        timestamp: new Date()
      });
    });

    // Handle typing indicators
    socket.on('typing', (data: { recipientId: string; isTyping: boolean }) => {
      socket.to(data.recipientId).emit('user_typing', {
        userId,
        isTyping: data.isTyping
      });
    });

    // Handle group/channel messages
    socket.on('send_channel_message', (data: { channelId: string; message: any }) => {
      console.log(`Channel message from ${userId} to ${data.channelId}`);
      
      // Broadcast to all users in the channel except sender
      socket.to(data.channelId).emit('new_channel_message', {
        ...data.message,
        senderId: userId,
        channelId: data.channelId,
        timestamp: new Date()
      });
      
      // Confirm to sender
      socket.emit('channel_message_sent', {
        ...data.message,
        channelId: data.channelId,
        timestamp: new Date()
      });
    });

    // Handle user status updates
    socket.on('update_status', (status: 'online' | 'away' | 'busy' | 'offline') => {
      socket.broadcast.emit('user_status_changed', {
        userId,
        status,
        timestamp: new Date()
      });
    });

    // Handle notifications
    socket.on('send_notification', (data: { userId: string; notification: any }) => {
      socket.to(data.userId).emit('new_notification', {
        ...data.notification,
        timestamp: new Date()
      });
    });

    // Handle disconnect
    socket.on('disconnect', (reason) => {
      console.log(`User disconnected: ${user.name} (${userId}) - Reason: ${reason}`);
      
      // Notify others that user went offline
      socket.broadcast.emit('user_status_changed', {
        userId,
        status: 'offline',
        timestamp: new Date()
      });
    });

    // Handle connection errors
    socket.on('error', (error) => {
      console.error(`Socket error for user ${userId}:`, error);
    });
  });

  console.log('Socket.IO channel handlers initialized');
};