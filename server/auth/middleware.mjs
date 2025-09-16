// Authentication middleware and utilities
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
