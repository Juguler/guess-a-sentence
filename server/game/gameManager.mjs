// Game management utilities
import { getDatabase } from '../db.mjs';

// Create a new game in database
export async function createGame(userId, sentenceId) {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    db.run(
      'INSERT INTO games (user_id, sentence_id, start_time, status) VALUES (?, ?, datetime("now"), "active")',
      [userId, sentenceId],
      function(err) {
        if (err) reject(err);
        else resolve(this.lastID);
      }
    );
  });
}

// Get game by ID
export async function getGame(gameId) {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    db.get(
      'SELECT * FROM games WHERE id = ?',
      [gameId],
      (err, game) => {
        if (err) reject(err);
        else resolve(game);
      }
    );
  });
}

// Get sentence by ID
export async function getSentence(sentenceId) {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    db.get(
      'SELECT id, content FROM sentences WHERE id = ?',
      [sentenceId],
      (err, sentence) => {
        if (err) reject(err);
        else resolve(sentence);
      }
    );
  });
}

// Update game status and end time with balance change
export async function updateGameStatus(gameId, status, balanceChange = 0) {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    db.run(
      'UPDATE games SET status = ?, end_time = datetime("now"), balance_change = ? WHERE id = ?',
      [status, balanceChange, gameId],
      function(err) {
        if (err) reject(err);
        else resolve();
      }
    );
  });
}

// Update user coins
export async function updateUserCoins(userId, newCoins) {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    db.run(
      'UPDATE users SET coins = ? WHERE id = ?',
      [newCoins, userId],
      function(err) {
        if (err) reject(err);
        else resolve();
      }
    );
  });
}

// Get user's current coins
export async function getUserCoins(userId) {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    db.get(
      'SELECT coins FROM users WHERE id = ?',
      [userId],
      (err, user) => {
        if (err) reject(err);
        else resolve(user ? user.coins : 0);
      }
    );
  });
}

// Cleanup expired games (games that should have timed out)
export async function cleanupExpiredGames() {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    
    // Mark games as lost if they've been active for more than 1 minute
    // This is a safety net for games that didn't get properly closed
    db.run(`
      UPDATE games 
      SET status = 'lost', end_time = datetime('now')
      WHERE status = 'active' 
      AND datetime(start_time, '+1 minute') < datetime('now')
    `, function(err) {
      if (err) {
        console.error('Error cleaning up expired games:', err);
        reject(err);
      } else {
        if (this.changes > 0) {
          console.log(`Cleaned up ${this.changes} expired games`);
        }
        resolve(this.changes);
      }
    });
  });
}

