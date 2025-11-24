import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // Allow connections from mobile IP
    methods: ["GET", "POST"]
  }
});

// Serve static files from the dist directory
app.use(express.static(join(__dirname, 'dist')));

// Socket.io connection
io.on('connection', (socket) => {
  console.log('A user connected');

  socket.on('NEW_WISH', (message) => {
    console.log('Received NEW_WISH:', message);
    // Broadcast the wish to all connected clients
    io.emit('NEW_WISH', message);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected');
  });
});

// Catch-all route to serve index.html for client-side routing (if needed)
app.use((req, res) => {
  res.sendFile(join(__dirname, 'dist', 'index.html'));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`To access from mobile, use your computer's IP address: http://YOUR_IP:${PORT}`);
});
