import { createServer } from 'http';
import { parse } from 'url';
import next from 'next';
import { Server } from 'socket.io';

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('internal server error');
    }
  });

  const io = new Server(httpServer, {
    path: '/api/socket',
    addTrailingSlash: false,
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    socket.on('join-room', (roomCode) => {
      if (!roomCode) return;
      const code = String(roomCode).toUpperCase();
      socket.join(code);
      const roomSize = io.sockets.adapter.rooms.get(code)?.size || 1;
      io.to(code).emit('viewer-count', Math.max(0, roomSize - 1));
    });

    socket.on('score-update', ({ roomCode, matchState }) => {
      if (!roomCode || !matchState) return;
      const code = String(roomCode).toUpperCase();
      socket.to(code).emit('score-update', matchState);
    });

    socket.on('voice-chunk', ({ roomCode, audio }) => {
      if (!roomCode || !audio) return;
      const code = String(roomCode).toUpperCase();
      socket.to(code).emit('voice-chunk', audio);
    });

    socket.on('disconnecting', () => {
      for (const roomCode of socket.rooms) {
        if (roomCode !== socket.id) {
          const currentSize = io.sockets.adapter.rooms.get(roomCode)?.size || 1;
          io.to(roomCode).emit('viewer-count', Math.max(0, currentSize - 2));
        }
      }
    });
  });

  httpServer
    .once('error', (err) => {
      console.error(err);
      process.exit(1);
    })
    .listen(port, () => {
      console.log(`> Ready on http://${hostname}:${port}`);
    });
});
