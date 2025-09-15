// Authentication middleware and utilities
import { getDatabase } from '../db.mjs';

// Middleware to check if user is authenticated
export function requireAuth(req, res, next) {
  if (req.isAuthenticated()) {
    return next();
  }
  
  res.status(401).json({ 
    success: false, 
    message: 'Authentication required' 
  });
}

// Middleware to check if user has sufficient coins
export function requireCoins(minCoins = 1) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Authentication required' 
      });
    }
    
    if (req.user.coins < minCoins) {
      return res.status(400).json({ 
        success: false, 
        message: 'Insufficient coins' 
      });
    }
    
    next();
  };
}

// Utility to get fresh user data (coins might have changed)
export async function refreshUserData(userId) {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    db.get(
      'SELECT id, username, coins FROM users WHERE id = ?',
      [userId],
      (err, user) => {
        if (err) {
          reject(err);
        } else {
          resolve(user);
        }
      }
    );
  });
}
