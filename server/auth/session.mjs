// Session configuration for the application
import session from 'express-session';

// Session configuration
export function createSessionConfig() {
  return session({
    // Using default memory store (no external database needed)
    secret: 'secret key',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false, // Set to true in production with HTTPS
      httpOnly: true, // Prevent XSS attacks
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      sameSite: 'lax' // CSRF protection
    }
  });
}
