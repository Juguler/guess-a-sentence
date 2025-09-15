// Guess a Sentence Game - Server
import express from 'express';
import cors from 'cors';
import passport from 'passport';
import { initializeDatabase } from './db.mjs';
import { configurePassport } from './auth/passport.mjs';
import { createSessionConfig } from './auth/session.mjs';
import authRoutes from './auth/authRoutes.mjs';
import gameRoutes from './game/gameRoutes.mjs';
import guestRoutes from './game/guestRoutes.mjs';

// Initialize Express app
const app = express();
const port = 3001;

// Middleware
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true, // Allow credentials for sessions
  maxAge: 24 * 60 * 60 * 1000 // Cache preflight responses for 24 hours (reduces preflight requests)
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session configuration
app.use(createSessionConfig());

// Passport configuration
configurePassport();
app.use(passport.initialize());
app.use(passport.session());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/games', gameRoutes);
app.use('/api/guest', guestRoutes);

// Initialize database and start server
async function startServer() {
  try {
    console.log('Initializing database...');
    await initializeDatabase();
    
    // ✅ Import and run cleanup for expired games
    const { cleanupExpiredGames } = await import('./game/gameManager.mjs');
    await cleanupExpiredGames();
    
    // ✅ Set up periodic cleanup every 10 minutes
    setInterval(async () => {
      try {
        await cleanupExpiredGames();
      } catch (error) {
        console.error('Periodic cleanup failed:', error);
      }
    }, 1 * 60 * 1000);
    
    app.listen(port, () => {
      // Display user credentials
      console.log('\n📋 USER CREDENTIALS:');
      console.log('==============================');
      console.log(`Username: testuser Password: password (user with no match record)`);
      console.log(`Username: pro_user Password: propassword (user with match record)`);
      console.log(`Username: noob_user Password: noobpassword (user that has no coin left)`);
      console.log('==============================\n');
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
