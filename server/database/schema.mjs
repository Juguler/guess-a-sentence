// Database schema for the Guess a Sentence game

// The costs are given based on English letter frequencies
export const LETTER_COSTS = {
  'A': 10, 'E': 10, 'I': 10, 'O': 10, 'U': 10,
  //More than 5%
  'T': 5, 'N': 5, 'S': 5, 'H': 5, 'R': 5,
  //More than 2.5%
  'D': 4, 'L': 4, 'C': 4, 'M': 4,
  //More than 1.5%
  'W': 3, 'F': 3, 'G': 3, 'Y': 3, 'P': 3, 'B': 3,
  'V': 2, 'K': 2, 'J': 2, 'X': 2,
  'Q': 1, 'Z': 1
};

export function getLetterCost(letter) {
  return LETTER_COSTS[letter.toUpperCase()] || 1;
}

export function isVowel(letter) {
  return 'AEIOU'.includes(letter.toUpperCase());
}

export const SCHEMA_SQL = `
-- Users table for authentication
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  salt VARCHAR(255) NOT NULL,
  coins INTEGER DEFAULT 100,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Sentences table
CREATE TABLE IF NOT EXISTS sentences (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  content TEXT NOT NULL,
  is_guest_sentence BOOLEAN DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Games table to track game sessions
CREATE TABLE IF NOT EXISTS games (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  sentence_id INTEGER NOT NULL,
  start_time DATETIME DEFAULT CURRENT_TIMESTAMP,
  end_time DATETIME,
  status VARCHAR(20) DEFAULT 'active',
  balance_change INTEGER DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (sentence_id) REFERENCES sentences(id)
);

-- User seen sentences tracking (for avoiding repeats)
CREATE TABLE IF NOT EXISTS user_seen_sentences (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  sentence_id INTEGER NOT NULL,
  seen_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (sentence_id) REFERENCES sentences(id),
  UNIQUE(user_id, sentence_id)
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_username ON users (username);
CREATE INDEX IF NOT EXISTS idx_games_user_id ON games (user_id);
CREATE INDEX IF NOT EXISTS idx_games_status ON games (status);
CREATE INDEX IF NOT EXISTS idx_user_seen_sentences_user_id ON user_seen_sentences (user_id);
CREATE INDEX IF NOT EXISTS idx_sentences_guest ON sentences (is_guest_sentence);
`;
