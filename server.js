const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// الغرف النشطة
const rooms = {};

app.get('/', (req, res) => res.send('WatchNoveen Server ✓'));

io.on('connection', (socket) => {

  // انضمام لغرفة
  socket.on('join-room', ({ room, username, role, videoUrl }) => {
    socket.join(room);
    socket.data.room = room;
    socket.data.username = username;
    socket.data.role = role;

    if (!rooms[room]) rooms[room] = { users: {}, videoUrl: videoUrl || '' };
    if (videoUrl) rooms[room].videoUrl = videoUrl;
    rooms[room].users[socket.id] = username;

    const userCount = Object.keys(rooms[room].users).length;

    // أرسل حالة الغرفة للمنضم الجديد
    socket.emit('room-state', {
      users: userCount,
      videoUrl: rooms[room].videoUrl
    });

    // أعلم الآخرين
    socket.to(room).emit('user-joined', { username, users: userCount });
  });

  // تشغيل
  socket.on('play', ({ room, time }) => {
    socket.to(room).emit('play', { time });
  });

  // إيقاف
  socket.on('pause', ({ room, time }) => {
    socket.to(room).emit('pause', { time });
  });

  // تخطي
  socket.on('seek', ({ room, time }) => {
    socket.to(room).emit('seek', { time });
  });

  // مزامنة الوقت
  socket.on('sync-time', ({ room, time, playing }) => {
    socket.to(room).emit('sync-time', { time, playing });
  });

  // رسالة دردشة
  socket.on('chat-message', ({ room, username, text }) => {
    socket.to(room).emit('chat-message', { username, text });
  });

  // مغادرة
  socket.on('disconnect', () => {
    const { room, username } = socket.data;
    if (!room || !rooms[room]) return;
    delete rooms[room].users[socket.id];
    const userCount = Object.keys(rooms[room].users).length;
    if (userCount === 0) delete rooms[room];
    else io.to(room).emit('user-left', { username, users: userCount });
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('WatchNoveen server running on port ' + PORT));
