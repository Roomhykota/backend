import express from 'express';
import cors from 'cors';
import passport from 'passport';
import cookieParser from 'cookie-parser';
import './src/config/jwt-authenticate.js';
import './src/config/google-strategy.js';
import apiRoutes from './src/routes/index.js';
import { ServerConfig } from './src/config/index.js';
import prisma from './src/utils/database/connect.js';
import http from 'http';
import { scheduleTenantReminders } from './src/jobs/sendTenantReminders.js';
import { scheduleTokenCleanup } from './src/jobs/cleanup-expired-tokens.js';
import SocketIOService from './src/services/socket-io-service.js';

const app = express();

// Create HTTP server
const server = http.createServer(app);

// CORS configuration
const corsOptions = {
  origin: [
    ServerConfig.FRONTEND_HOST_WEB, 
    ServerConfig.FRONTEND_HOST_DASHBOARD,
    'http://localhost:3012',
    'http://localhost:3011'
  ],
  credentials: true,
  optionsSuccessStatus: 200,
  exposedHeaders: ['x-app-type'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'x-app-type',
    'x-access-token',    // <-- Required!
    'x-refresh-token'    // <-- Add if you use this header
  ],
};


// Apply CORS middleware
app.use(cors(corsOptions));

// Initialize Socket.IO service
const socketService = new SocketIOService();
socketService.initialize(server, corsOptions);

// Store Socket.IO instance in app for backward compatibility
// app.set('io', socketService.getIO());

// Express middleware
app.use('/uploads', express.static('uploads'));
app.use(express.json());
app.use(cookieParser());
app.use(passport.initialize());

// Routes
app.get('/', (req, res) => {
  res.send('Hello World!');
});
app.use('/api', apiRoutes);

// Start the server
server.listen(ServerConfig.PORT, async () => {
  console.log(`🚀 Server started on port ${ServerConfig.PORT}`);
  try {
    console.log('Connecting to PostgreSQL');
    await prisma.$connect();
    console.log('🐘 PostgreSQL connected');
  } catch (error) {
    console.error('❌ Failed to connect to the database', error);
  }
});

// Schedule background jobs
scheduleTenantReminders();
scheduleTokenCleanup();

export default app;
