import { useState } from 'react';

export default function GameKeyboard({ 
  onLetterGuess, 
  guessedLetters = [], 
  correctLetters = new Set(), 
  incorrectLetters = new Set(),
  vowelUsed = null,
  loading = false 
}) {
  // All letters in alphabetical order for the keyboard
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
  const vowels = new Set(['A', 'E', 'I', 'O', 'U']);

  // Track which letters have been guessed and their results
  const getLetterState = (letter) => {
    if (correctLetters.has(letter)) {
      return 'correct'; // Yellow, not clickable
    }
    if (incorrectLetters.has(letter)) {
      return 'incorrect'; // Dark grey, not clickable
    }
    if (guessedLetters.includes(letter)) {
      return 'guessed'; // Fallback grey state
    }
    
    // Check vowel constraint
    if (vowels.has(letter) && vowelUsed && vowelUsed !== letter) {
      return 'vowel-blocked'; // Different style for blocked vowels
    }
    
    return 'unguessed'; // Light blue, clickable
  };

  const handleLetterClick = (letter) => {
    const state = getLetterState(letter);
    if (loading || state !== 'unguessed') {
      return; // Don't allow clicking non-clickable letters
    }
    
    onLetterGuess(letter);
  };

  return (
    <div className="game-keyboard">
      <h3>Choose a Letter</h3>
      {vowelUsed && (
        <div className="vowel-info">
          <span className="vowel-used">Vowel used: <strong>{vowelUsed}</strong></span>
          <span className="vowel-rule">(Only one vowel per game)</span>
        </div>
      )}
      <div className="keyboard-grid">
        {alphabet.map(letter => {
          const state = getLetterState(letter);
          const isDisabled = state !== 'unguessed' || loading;
          
          return (
            <button
              key={letter}
              className={`keyboard-key ${state} ${isDisabled ? 'disabled' : ''}`}
              onClick={() => handleLetterClick(letter)}
              disabled={isDisabled}
            >
              {letter}
            </button>
          );
        })}
      </div>
    </div>
  );
}
