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
        console.error('Error cleaning up expired game(s):', err);
        reject(err);
      } else {
        if (this.changes > 0) {
          console.log(`Cleaned up ${this.changes} expired game(s)`);
        }
        resolve(this.changes);
      }
    });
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

// Get a random sentence for a registered user
export async function getRandomSentenceForUser(userId) {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    
    // For logged-in users, exclude seen sentences
    db.get(`
      SELECT id, content FROM sentences 
      WHERE is_guest_sentence = 0 
      AND id NOT IN (
        SELECT sentence_id FROM user_seen_sentences WHERE user_id = ?
      )
      ORDER BY RANDOM() LIMIT 1
    `, [userId], (err, sentence) => {
      if (err) reject(err);
      else resolve(sentence);
    });
  });
}

// Get a random sentence for guest users (from database guest sentences)
export async function getRandomGuestSentence() {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    
    // For guests, get a random guest sentence from database
    db.get(
      'SELECT id, content FROM sentences WHERE is_guest_sentence = 1 ORDER BY RANDOM() LIMIT 1',
      (err, sentence) => {
        if (err) reject(err);
        else resolve(sentence);
      }
    );
  });
}

// Mark sentence as seen by user
export async function markSentenceAsSeen(userId, sentenceId) {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    db.run(
      'INSERT OR IGNORE INTO user_seen_sentences (user_id, sentence_id) VALUES (?, ?)',
      [userId, sentenceId],
      function(err) {
        if (err) reject(err);
        else resolve();
      }
    );
  });
}
