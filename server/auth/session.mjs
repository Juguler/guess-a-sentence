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
      secure: false, // Only send cookie over HTTPS
      httpOnly: true, // Prevent client-side JavaScript access to cookie
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      sameSite: 'lax' // Control cookie sending on cross-site requests (CSRF protection)
    }
  });
}
