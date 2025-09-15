// Authentication module for the Guess a Sentence game
import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import bcrypt from 'bcrypt';
import { getDatabase } from '../db.mjs';

// Configure Passport Local Strategy
export function configurePassport() {
  // Local strategy for username/password authentication
  passport.use(new LocalStrategy(
    {
      usernameField: 'username',
      passwordField: 'password'
    },
    async (username, password, done) => {
      try {
        const db = getDatabase();
        
        // Find user by username
        db.get(
          'SELECT id, username, password_hash, salt, coins FROM users WHERE username = ?',
          [username],
          async (err, user) => {
            if (err) {
              return done(err);
            }
            
            if (!user) {
              return done(null, false, { message: 'Invalid credentials' });
            }
            
            // Verify password
            const isValidPassword = await bcrypt.compare(password, user.password_hash);
            if (!isValidPassword) {
              return done(null, false, { message: 'Invalid credentials' });
            }

            const userInfo = {
              id: user.id,
              username: user.username,
              coins: user.coins
            };
            
            return done(null, userInfo);
          }
        );
      } catch (error) {
        return done(error);
      }
    }
  ));

  // Called automatically by Passport after successful authentication. Stores user data in the session cookie
  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  // Called automatically on every request with a session cookie and reconstructs with id
  passport.deserializeUser((id, done) => {
    const db = getDatabase();
    db.get(
      'SELECT id, username, coins FROM users WHERE id = ?',
      [id],
      (err, user) => {
        if (err) {
          return done(err);
        }
        done(null, user);
      }
    );
  });
}
