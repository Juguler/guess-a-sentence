// Authentication routes
import express from 'express';
import passport from 'passport';
import { requireAuth } from './middleware.mjs';
import { getFreshUserData } from '../database/users.mjs';

const router = express.Router();

// POST /api/auth/login
router.post('/login', (req, res, next) => {
  passport.authenticate('local', (err, user, info) => {
    if (err) {
      return res.status(500).json({ 
        success: false, 
        message: 'Server error' 
      });
    }
    
    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: info.message || 'Invalid credentials'
      });
    }
    
    req.logIn(user, (err) => { 
      if (err) {
        return res.status(500).json({ 
          success: false, 
          message: 'Login failed' 
        });
      }
      
      res.json({ 
        success: true, 
        user: {
          id: user.id,
          username: user.username,
          coins: user.coins
        }
      });
    });
  })(req, res, next);
});

// POST /api/auth/logout
router.post('/logout', requireAuth, (req, res) => {
  req.logout((err) => {
    if (err) {
      return res.status(500).json({ 
        success: false, 
        message: 'Logout failed' 
      });
    }
    
    res.json({ 
      success: true, 
      message: 'Logged out successfully' 
    });
  });
});

router.get('/me', async (req, res) => {
  try {
    if (!req.isAuthenticated()) {
      return res.json({ 
        authenticated: false 
      });
    }
    
    // Get fresh user data in case of any change
    const freshUser = await getFreshUserData(req.user.id);
    
    if (!freshUser) {
      return res.json({ 
        authenticated: false 
      });
    }
    
    res.json({ 
      authenticated: true,
      user: {
        id: freshUser.id,
        username: freshUser.username,
        coins: freshUser.coins
      }
    });
  } catch (error) {
    console.error('Auth check error:', error);
    res.json({ 
      authenticated: false 
    });
  }
});

export default router;
