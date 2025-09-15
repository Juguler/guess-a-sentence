// Game logic utilities for match management
import dayjs from 'dayjs';
import { getDatabase } from '../db.mjs';
import { getLetterCost, isVowel } from '../database/schema.mjs';

// Get a random sentence for a registered user (excluding seen sentences)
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

// Create initial game state for a sentence
export function createGameState(sentence) {
  const content = sentence.content.toUpperCase();
  const gameState = {
    sentenceId: sentence.id,
    sentenceLength: content.length,
    revealedLetters: [], // Array of {pos: number, letter: string}
    spacePositions: [], // Array of space positions
    guessedLetters: [], // Array of guessed letters
    vowelUsed: null, // Which vowel was used
    balanceChange: 0, // Running total of coin changes (negative = spent, positive = won)
    startTime: dayjs().valueOf(),
    timeRemaining: 60000, // 60 seconds in milliseconds
    status: 'active' // 'active', 'won', 'lost', 'abandoned'
  };
  
  // Find space positions and reveal them
  for (let i = 0; i < content.length; i++) {
    if (content[i] === ' ') {
      gameState.spacePositions.push(i);
      gameState.revealedLetters.push({ pos: i, letter: ' ' });
    }
  }
  
  return gameState;
}

// Process a letter guess
export function processLetterGuess(gameState, sentence, letter, userCoins) {
  const upperLetter = letter.toUpperCase();
  const content = sentence.content.toUpperCase();
  
  // Track vowel usage (UI should prevent multiple vowels, but we track for state consistency)
  if (isVowel(upperLetter)) {
    gameState.vowelUsed = upperLetter;
  }
  
  // Get letter cost
  const baseCost = getLetterCost(upperLetter);
  
  // Find letter positions
  const foundPositions = [];
  for (let i = 0; i < content.length; i++) {
    if (content[i] === upperLetter) {
      foundPositions.push(i);
    }
  }
  
  // Calculate actual cost (doubled if not found)
  const actualCost = foundPositions.length > 0 ? baseCost : baseCost * 2;
  const finalCost = Math.min(actualCost, userCoins);

  // Add letter to guessed list
  gameState.guessedLetters.push(upperLetter);
  
  // If letter found, reveal positions
  if (foundPositions.length > 0) {
    const newPositions = [];
    foundPositions.forEach(pos => {
      gameState.revealedLetters.push({ pos, letter: upperLetter });
      newPositions.push({ pos, letter: upperLetter });
    });
    
    return {
      success: true,
      message: `Found ${foundPositions.length} occurrence(s)`,
      cost: finalCost,
      newPositions,
      coinChange: -finalCost
    };
  } else {
    return {
      success: true,
      message: 'Letter not found',
      cost: finalCost,
      newPositions: [],
      coinChange: -finalCost
    };
  }
}

// Check if sentence is fully revealed
export function isSentenceComplete(gameState, sentence) {
  const content = sentence.content.toUpperCase();
  const revealedPositions = new Set(gameState.revealedLetters.map(r => r.pos));
  
  for (let i = 0; i < content.length; i++) {
    if (!revealedPositions.has(i)) {
      return false;
    }
  }
  return true;
}

// Process sentence guess
export function processSentenceGuess(sentence, guessedSentence) {
  const normalizedGuess = guessedSentence.trim().toUpperCase();
  const normalizedSentence = sentence.content.trim().toUpperCase();
  
  return normalizedGuess === normalizedSentence;
}

