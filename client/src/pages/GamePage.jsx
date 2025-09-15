import { useState, useEffect } from 'react';
import { startNewGame, getGameState, checkAuthStatus } from '../utils/api';
import GameBoard from '../components/GameBoard';
import GameTimer from '../components/GameTimer';

export default function GamePage({ user, setUser }) {
  const [currentGame, setCurrentGame] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [gameResults, setGameResults] = useState(null); // New state for game results
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleStartNewGame = async () => {
    if (loading) return;
    
    if (user.coins < 1) {
      setError('You need at least 1 coin to start a new game!');
      return;
    }

    setLoading(true);
    setError('');// Ensures that old error messages don't persist when users try to start a new game

    try {
      const response = await startNewGame();
      
      if (response.success) {
        setCurrentGame(response.game);
        setGameState(response.game);
      } else {
        setError(response.message || 'Failed to start new game. Please try again.');
      }
    } catch (error) {
      setError('Failed to start new game. Please try again.');
      console.error('Start game error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGameEnd = (results) => {
    // Store game results for display
    setGameResults(results);
    setCurrentGame(null);
    setGameState(null);
    
    // Refresh user data to update coin count (async but not awaited)
    checkAuthStatus().then(updatedUser => {
      if (updatedUser) {
        setUser(updatedUser);
      }
    }).catch(error => {
      console.error('Failed to refresh user data:', error);
    });
  };

  const startNewGameAfterResults = () => {
    setGameResults(null);
    handleStartNewGame();
  };

  return (
    <div className="game-page">
      <div className="game-header">
        <h1>Guess a Sentence</h1>
      </div>

      {error && <div className="error-message">{error}</div>}

      {gameResults ? (
        <div className="game-results">
          <div className="results-container">
            <h2>{gameResults.gameWon ? '🎉 Congratulations!' : '😞 Game Over'}</h2>
            
            <div className="results-details">
              <div className="sentence-reveal">
                <h3>The sentence was:</h3>
                <div className="final-sentence">"{gameResults.finalSentence}"</div>
              </div>
              
              <div className="results-stats">
                {gameResults.gameWon && (
                  <div className="win-stats">
                    <p>🪙 Coins won: <strong>+{gameResults.coinsWon}</strong></p>
                  </div>
                )}
                
                {gameResults.reason && (
                  <div className="lose-reason">
                    <p>Reason: {gameResults.reason}</p>
                  </div>
                )}
                
                {gameResults.timeExpired && (
                  <div className="time-penalty">
                    <p>⏰ Time expired! Penalty: -{gameResults.coinsPenalty} coins</p>
                  </div>
                )}
              </div>
            </div>
            
            <div className="results-actions">
              <button onClick={startNewGameAfterResults} className="play-again-btn">
                Play Again
              </button>
              <button onClick={() => setGameResults(null)} className="back-btn">
                Back to Menu
              </button>
            </div>
          </div>
        </div>
      ) : !currentGame ? (
        <div className="no-game">
          <h2>Ready to play?</h2>
          <p>Start a new game to guess a hidden sentence!</p>
          <p><strong>How to play:</strong></p>
          <ul>
            <li>Reveal letters one by one (each letter costs coins based on frequency)</li>
            <li>Guess the complete sentence to win 100 coins</li>
            <li>You have 60 seconds to complete the sentence</li>
          </ul>
          
          <button 
            onClick={handleStartNewGame} 
            disabled={loading || user.coins < 1}
            className="start-game-btn"
          >
            {loading ? 'Starting...' : 'Start New Game'}
          </button>
          
          {user.coins < 1 && (
            <p className="insufficient-coins">
              You need at least 1 coin to start the game.
            </p>
          )}
        </div>
      ) : (
        <div className="active-game">
          <GameTimer 
            gameId={currentGame.id}
            onTimeUp={async () => {
              // When timer expires, check the game state on server to get timeout result
              const response = await getGameState(currentGame.id);
              
              // Extract data from server response
              const finalSentence = response.finalSentence || response.game?.finalSentence || 'Could not retrieve sentence';
              const balanceChange = response.balanceChange || (response.coinsSpent ? -(response.coinsSpent + 20) : -20);
              
              // Always end the game with standardized data
              handleGameEnd({
                success: true,
                gameComplete: true,
                gameWon: false,
                reason: 'Time expired',
                finalSentence,
                timeExpired: true,
                balanceChange,
                coinsPenalty: Math.abs(balanceChange)
              });
            }}
          />
          
          <GameBoard 
            game={currentGame}
            gameState={gameState}
            onGameUpdate={setGameState}
            onGameEnd={(results) => handleGameEnd(results)}
          />
        </div>
      )}
    </div>
  );
}
