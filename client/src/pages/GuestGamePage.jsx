import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  startGuestGame, 
  getGuestGameState,
  guessGuestLetter,
  guessGuestSentence,
  abandonGuestGame 
} from '../utils/api';
import GameBoard from '../components/GameBoard';
import GameTimer from '../components/GameTimer';

export default function GuestGamePage() {
  const [currentGame, setCurrentGame] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [gameResults, setGameResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleStartNewGame = async () => {
    // ✅ Prevent multiple simultaneous requests
    if (loading) return;
    
    setLoading(true);
    setError('');

    try {
      const response = await startGuestGame();
      
      if (response.success) {
        setCurrentGame(response.game);
        setGameState(response.game);
      } else {
        setError('Failed to start guest game. Please try again.');
      }
    } catch (error) {
      setError('Failed to start guest game. Please try again.');
      console.error('Start guest game error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGameEnd = (results) => {
    // Store game results for display
    setGameResults({
      ...results,
      isGuest: true
    });
    setCurrentGame(null);
    setGameState(null);
  };

  const startNewGameAfterResults = () => {
    setGameResults(null);
    handleStartNewGame();
  };

  const handleBackToHome = () => {
    navigate('/');
  };

  return (
    <div className="game-page guest-mode">
      <div className="game-header">
        <h1>🎮 Guest Mode - Guess a Sentence</h1>
      </div>

      {!currentGame && !gameResults && (
        <div className="guest-info-banner">
          <p>🌟 No registration needed, just pure fun with limited sentences to embrace the game rules!</p>
        </div>
      )}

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
              
              <div className="results-stats guest-results">
                {gameResults.gameWon && (
                  <div className="win-stats">
                    <p>🎉 Great job! You solved it!</p>
                  </div>
                )}
                
                {gameResults.reason && (
                  <div className="lose-reason">
                    <p>Reason: {gameResults.reason}</p>
                  </div>
                )}
                
                {gameResults.timeExpired && (
                  <div className="time-penalty">
                    <p>⏰ Time expired! No penalty in guest mode.</p>
                  </div>
                )}
              </div>
            </div>
            
            <div className="results-actions">
              <button onClick={startNewGameAfterResults} className="play-again-btn">
                Play Again
              </button>
              <button onClick={handleBackToHome} className="back-btn">
                Back to Home
              </button>
            </div>
          </div>
        </div>
      ) : !currentGame ? (
        <div className="no-game">
          <h2>Ready to play as guest?</h2>
          <p>Start a new game to guess a hidden sentence!</p>
          <p><strong>Guest Mode Rules:</strong></p>
          <ul>
            <li>✅ No coins needed, all letters are free!</li>
            <li>🎯 Limited selection of fun sentences</li>
            <li>⏰ You have 60 seconds to complete the sentence</li>
            <li>🔤 Only one vowel allowed per game</li>
          </ul>
          
          <button 
            onClick={handleStartNewGame} 
            disabled={loading}
            className="start-game-btn guest-start-btn"
          >
            {loading ? 'Starting...' : 'Start Guest Game'}
          </button>
        </div>
      ) : (
        <div className="active-game">
          <GameTimer 
            gameId={currentGame.id}
            onTimeUp={async () => {
              // When timer expires, get the actual sentence from server
              const response = await getGuestGameState(currentGame.id);
              const finalSentence = response.game?.sentence || response.game?.finalSentence || 'Could not retrieve sentence';
              
              // End the game with timeout result
              handleGameEnd({
                success: true,
                gameComplete: true,
                gameWon: false,
                reason: 'Time expired',
                finalSentence,
                timeExpired: true
              });
            }}
          />
          
          <GameBoard 
            game={currentGame}
            gameState={gameState}
            onGameUpdate={setGameState}
            onGameEnd={handleGameEnd}
            apiGuessLetter={guessGuestLetter}
            apiGuessSentence={guessGuestSentence}
            apiAbandonGame={abandonGuestGame}
            isGuest={true}
          />
        </div>
      )}
    </div>
  );
}
