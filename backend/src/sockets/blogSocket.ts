import { Server, Socket } from 'socket.io';

export const setupBlogSocket = (io: Server) => {
  io.on('connection', (socket: Socket) => {
    console.log(`User connected to blog socket: ${socket.id}`);

    socket.on('blog:join_room', () => {
      socket.join('blog_room');
      console.log(`User ${socket.id} joined blog room`);
    });

    socket.on('blog:leave_room', () => {
      socket.leave('blog_room');
    });

    socket.on('blog:create_post', async (postData: any) => {
      try {
        console.log('New blog post created:', postData);
        socket.to('blog_room').emit('blog:new_post', postData);
      } catch (error) {
        socket.emit('blog:error', { message: 'Failed to create post' });
      }
    });

    socket.on('blog:vote_post', async ({ postId, voteType, upvotes, downvotes }: { 
      postId: string; 
      voteType: 'up' | 'down' | null;
      upvotes: number;
      downvotes: number;
    }) => {
      try {
        socket.to('blog_room').emit('blog:post_voted', { postId, upvotes, downvotes });
      } catch (error) {
        socket.emit('blog:error', { message: 'Failed to vote on post' });
      }
    });

    socket.on('blog:add_comment', async ({ postId, comment }: { postId: string; comment: any }) => {
      try {
        socket.to('blog_room').emit('blog:new_comment', { postId, comment });
      } catch (error) {
        socket.emit('blog:error', { message: 'Failed to add comment' });
      }
    });

    socket.on('blog:vote_comment', async ({ postId, commentId, voteType, upvotes, downvotes }: { 
      postId: string; 
      commentId: string;
      voteType: 'up' | 'down' | null;
      upvotes: number;
      downvotes: number;
    }) => {
      try {
        socket.to('blog_room').emit('blog:comment_voted', { postId, commentId, upvotes, downvotes });
      } catch (error) {
        socket.emit('blog:error', { message: 'Failed to vote on comment' });
      }
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.id}`);
    });
  });
};