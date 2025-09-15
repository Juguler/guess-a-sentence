import { useState } from 'react';
import { guessLetter, guessSentence, abandonGame } from '../utils/api';
import GameKeyboard from './GameKeyboard';

export default function GameBoard({ 
  game, 
  gameState, 
  onGameUpdate, 
  onGameEnd, 
  // Optional API function overrides for guest mode
  apiGuessLetter = guessLetter,
  apiGuessSentence = guessSentence, 
  apiAbandonGame = abandonGame,
  isGuest = false
}) {
  const [sentenceGuess, setSentenceGuess] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [correctLetters, setCorrectLetters] = useState(new Set());
  const [incorrectLetters, setIncorrectLetters] = useState(new Set());

  // Create display array for the sentence
  const createSentenceDisplay = () => {
    if (!gameState) return [];
    
    const display = [];
    for (let i = 0; i < gameState.sentenceLength; i++) {
      if (gameState.spacePositions?.includes(i)) {
        display.push({ type: 'space', char: ' ' });
      } else {
        const revealed = gameState.revealedLetters?.find(r => r.pos === i);
        display.push({
          type: 'letter',
          char: revealed ? revealed.letter : '_',
          revealed: !!revealed
        });
      }
    }
    
    return display;
  };

  const handleLetterGuess = async (letter) => {
    if (!letter || loading) return;
    
    setLoading(true);
    setMessage('');

    try {
      const response = await apiGuessLetter(game.id, letter);
      
      if (response.success) {
        if (response.gameComplete) {
          // Pass the complete response data for game results display
          onGameEnd(response);
        } else {
          if (response.letterFound) {
            setCorrectLetters(prev => new Set([...prev, letter]));
            const count = response.newPositions?.length || 0;
            setMessage(isGuest 
              ? `✅ Found ${count} ${letter}(s)!`
              : `✅ Found ${count} ${letter}(s)! Cost: ${response.cost} coins`
            );
          } else {
            setIncorrectLetters(prev => new Set([...prev, letter]));
            setMessage(isGuest 
              ? `❌ No ${letter} found.`
              : `❌ No ${letter} found. Cost: ${response.cost} coins`
            );
          }
          
          // Update game state with new information
          if (isGuest && response.gameState) {
            // For guest mode, use the complete gameState from server
            onGameUpdate(response.gameState);
          } else {
            // For regular mode, build the update manually
            onGameUpdate(prev => {
              const existingRevealed = prev.revealedLetters || [];
              // Server returns newPositions as array of {pos, letter} objects
              // Keep 'pos' to match guest mode format for consistency
              const newRevealed = response.newPositions?.map(item => ({ 
                pos: item.pos, 
                letter: item.letter 
              })) || [];
              
              return {
                ...prev,
                revealedLetters: [...existingRevealed, ...newRevealed],
                guessedLetters: [...(prev.guessedLetters || []), letter],
                vowelUsed: response.vowelUsed
              };
            });
          }
        }
      }
    } catch (error) {
      // Handle specific server errors
      if (error.response && error.response.data && error.response.data.message) {
        setMessage(`❌ ${error.response.data.message}`);
      } else {
        setMessage('Failed to submit guess. Please try again.');
      }
      console.error('Letter guess error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSentenceGuess = async () => {
    if (!sentenceGuess.trim() || loading) return;
    
    setLoading(true);
    setMessage('');

    try {
      const response = await apiGuessSentence(game.id, sentenceGuess);
      
      if (response.success) {
        if (response.gameComplete) {
          // Pass the complete response data for game results display
          onGameEnd(response);
        } else {
          setMessage(response.correct ? 
            '🎉 Correct sentence!' : 
            '❌ Incorrect sentence, try again!'
          );
        }
      }
    } catch (error) {
      setMessage('Failed to submit sentence guess. Please try again.');
      console.error('Sentence guess error:', error);
    } finally {
      setLoading(false);
      setSentenceGuess('');
    }
  };

  const handleAbandonGame = async () => {
    // ✅ Prevent duplicate requests
    if (loading) return;
    
    setLoading(true);
    try {
      const response = await apiAbandonGame(game.id);
      setMessage('Game abandoned');
      // Pass the abandon response for game results display
      onGameEnd(response);
    } catch (error) {
      setMessage('Failed to abandon game');
      console.error('Abandon game error:', error);
    } finally {
      setLoading(false);
    }
  };

  const sentenceDisplay = createSentenceDisplay();

  return (
    <div className="game-board">
      <div className="sentence-display">
        {sentenceDisplay.map((item, index) => (
          <span 
            key={index} 
            className={`char ${item.type} ${item.revealed ? 'revealed' : 'hidden'}`}
          >
            {item.char}
          </span>
        ))}
      </div>

      {message && <div className="game-message">{message}</div>}

      <GameKeyboard 
        onLetterGuess={handleLetterGuess}
        guessedLetters={gameState?.guessedLetters || []}
        correctLetters={correctLetters}
        incorrectLetters={incorrectLetters}
        vowelUsed={gameState?.vowelUsed}
        loading={loading}
      />

      <div className="game-controls">

        <div className="sentence-guess">
          <h3>Guess the Sentence</h3>
          <div className="sentence-input">
            <input
              type="text"
              value={sentenceGuess}
              onChange={(e) => setSentenceGuess(e.target.value)}
              placeholder="Enter complete sentence"
              disabled={loading}
            />
            <button onClick={handleSentenceGuess} disabled={!sentenceGuess.trim() || loading}>
              Guess Sentence
            </button>
          </div>
        </div>

        <div className="game-actions">
          <button onClick={handleAbandonGame} disabled={loading} className="abandon-btn">
            Abandon Game
          </button>
        </div>
      </div>
    </div>
  );
}
