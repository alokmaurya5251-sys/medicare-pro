import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import { seedSampleData } from './seed/seedData.js';
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import doctorRoutes from './routes/doctorRoutes.js';
import appointmentRoutes from './routes/appointmentRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import interpreterRoutes from './routes/interpreterRoutes.js';

dotenv.config();

const app = express();
const server = http.createServer(app);
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const corsOriginCheck = (origin, callback) => {
  // Allow requests with no origin (mobile apps, curl) or matching allowedOrigins / dev tunnels
  if (
    !origin ||
    allowedOrigins.includes(origin) ||
    origin.includes('localhost') ||
    origin.includes('127.0.0.1') ||
    origin.endsWith('.trycloudflare.com') ||
    origin.endsWith('.ngrok-free.app') ||
    origin.endsWith('.ngrok-free.dev') ||
    origin.endsWith('.ngrok.io') ||
    /^https?:\/\/(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(origin)
  ) {
    return callback(null, true);
  }
  return callback(null, true);
};

const io = new SocketIOServer(server, {
  cors: {
    origin: corsOriginCheck,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

const roomHistory = new Map();
const roomParticipants = new Map();

io.on('connection', (socket) => {
  socket.on('join-consultation', ({ appointmentId, role, name, language }) => {
    if (!appointmentId) return;
    const room = `consult_${appointmentId}`;
    socket.join(room);
    socket.data.room = room;
    socket.data.role = role;
    socket.data.name = name;

    if (!roomParticipants.has(room)) {
      roomParticipants.set(room, new Map());
    }
    const participants = roomParticipants.get(room);
    participants.set(socket.id, { role, name, language });

    // Send existing history & peer language to the newly joined client
    const history = roomHistory.get(room) || [];
    if (history.length > 0) {
      socket.emit('interpreter-history', history);
    }
    for (const [peerId, peerInfo] of participants.entries()) {
      if (peerId !== socket.id) {
        socket.emit('participant-joined', peerInfo);
      }
    }

    socket.to(room).emit('participant-joined', { role, name, language });
  });

  socket.on('leave-consultation', ({ appointmentId, role, name }) => {
    if (!appointmentId) return;
    const room = `consult_${appointmentId}`;
    socket.leave(room);
    roomParticipants.get(room)?.delete(socket.id);
    socket.to(room).emit('participant-left', { role, name });
  });

  socket.on('language-changed', ({ appointmentId, role, language }) => {
    if (!appointmentId) return;
    const room = `consult_${appointmentId}`;
    const participants = roomParticipants.get(room);
    if (participants?.has(socket.id)) {
      participants.get(socket.id).language = language;
    }
    socket.to(room).emit('participant-language', { role, language });
  });

  socket.on('interpreter-message', (payload) => {
    if (!payload?.appointmentId) return;
    const room = `consult_${payload.appointmentId}`;
    const history = roomHistory.get(room) || [];
    history.push(payload);
    if (history.length > 50) history.shift();
    roomHistory.set(room, history);
    io.to(room).emit('interpreter-message', payload);
  });

  socket.on('interpreter-typing', ({ appointmentId, role, name, isSpeaking }) => {
    if (!appointmentId) return;
    socket.to(`consult_${appointmentId}`).emit('interpreter-typing', {
      role,
      name,
      isSpeaking,
    });
  });

  // WebRTC Peer-to-Peer Video Consultation Signaling
  socket.on('webrtc-join', ({ appointmentId, role, name }) => {
    if (!appointmentId) return;
    const room = `consult_${appointmentId}`;
    socket.join(room);
    socket.to(room).emit('webrtc-peer-joined', { socketId: socket.id, role, name });
  });

  socket.on('webrtc-offer', ({ appointmentId, offer }) => {
    if (!appointmentId || !offer) return;
    socket.to(`consult_${appointmentId}`).emit('webrtc-offer', { offer, from: socket.id });
  });

  socket.on('webrtc-answer', ({ appointmentId, answer }) => {
    if (!appointmentId || !answer) return;
    socket.to(`consult_${appointmentId}`).emit('webrtc-answer', { answer, from: socket.id });
  });

  socket.on('webrtc-ice-candidate', ({ appointmentId, candidate }) => {
    if (!appointmentId || !candidate) return;
    socket.to(`consult_${appointmentId}`).emit('webrtc-ice-candidate', { candidate, from: socket.id });
  });

  socket.on('webrtc-leave', ({ appointmentId }) => {
    if (!appointmentId) return;
    socket.to(`consult_${appointmentId}`).emit('webrtc-peer-left', { socketId: socket.id });
  });

  socket.on('disconnect', () => {
    const room = socket.data?.room;
    if (room && roomParticipants.has(room)) {
      roomParticipants.get(room).delete(socket.id);
      socket.to(room).emit('participant-left', {
        role: socket.data.role,
        name: socket.data.name,
      });
    }
  });
});

connectDB().then(async () => {
  try {
    await seedSampleData(false);
  } catch (err) {
    console.error('Auto-seed check failed:', err.message);
  }
});

app.use(
  cors({
    origin: corsOriginCheck,
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));
app.use(morgan('dev'));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'MediCare Doctor Appointment API',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/interpreter', interpreterRoutes);

// Serve built React frontend in production
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
if (process.env.NODE_ENV === 'production' && fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
      return next();
    }
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
  });
});

const PORT = process.env.PORT || 5001;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
