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

  const getViewerCount = (code, excludeSocketId = null) => {
    const room = io.sockets.adapter.rooms.get(code);
    if (!room) return 0;
    let count = 0;
    for (const id of room) {
      if (id === excludeSocketId) continue;
      const s = io.sockets.sockets.get(id);
      if (s && !s.data?.isHost) {
        count++;
      }
    }
    return count;
  };

  io.on('connection', (socket) => {
    socket.on('join-room', (payload) => {
      const roomCode = typeof payload === 'string' ? payload : payload?.roomCode;
      const isHost = typeof payload === 'object' ? Boolean(payload?.isHost) : false;
      if (!roomCode) return;
      const code = String(roomCode).toUpperCase();
      socket.data.isHost = isHost;
      socket.join(code);
      io.to(code).emit('viewer-count', getViewerCount(code));
    });

    socket.on('score-update', ({ roomCode, matchState }) => {
      if (!roomCode || !matchState) return;
      const code = String(roomCode).toUpperCase();
      socket.to(code).emit('score-update', matchState);
    });

    socket.on('schedule-update', ({ roomCode, tournamentSchedule }) => {
      if (!roomCode || !tournamentSchedule) return;
      const code = String(roomCode).toUpperCase();
      socket.to(code).emit('schedule-update', { tournamentSchedule });
    });

    socket.on('voice-chunk', ({ roomCode, audio }) => {
      if (!roomCode || !audio) return;
      const code = String(roomCode).toUpperCase();
      socket.to(code).emit('voice-chunk', audio);
    });

    socket.on('disconnecting', () => {
      for (const roomCode of socket.rooms) {
        if (roomCode !== socket.id) {
          io.to(roomCode).emit('viewer-count', getViewerCount(roomCode, socket.id));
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
