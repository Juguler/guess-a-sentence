import { Link } from 'react-router-dom';
import { useEffect } from 'react';
import { checkAuthStatus } from '../utils/api';

export default function HomePage({ user, setUser }) {
  // Refresh user data when returning to homepage (e.g., after guest game)
  useEffect(() => {
    const refreshUserData = async () => {
      if (user) {
        try {
          const updatedUser = await checkAuthStatus();
          if (updatedUser) {
            setUser(updatedUser);
          }
        } catch (error) {
          console.error('Failed to refresh user data:', error);
        }
      }
    };
    
    refreshUserData();
  }, []); // Only run on mount
  return (
    <div className="home-page">
      <div className="hero-section">
        <h1>🎮 Guess a Sentence</h1>
        <p className="hero-description">
          Challenge your guessing skills! Guess hidden sentences by revealing letters one by one.
          Each letter costs coins based on its frequency in English. Can you solve the puzzle
          before time runs out?
        </p>
        
        <div className="game-modes">
          {user ? (
            // Show authenticated user play option
            <div className="mode-card">
              <h2>🏆 Play Game</h2>
              <p>
                Welcome back, {user.username}! You have {user.coins} coins.
                Access to 20 sentences with full game features.
              </p>
              <Link to="/game" className="mode-btn primary">
                Start Game
              </Link>
            </div>
          ) : (
            // Show guest options for non-authenticated users
            <>
              <div className="mode-card">
                <h2>🏆 Full Game Mode</h2>
                <p>
                  Start with 100 coins, earn more by winning matches.
                  Access to 20 sentences with full game features.
                </p>
                <Link to="/login" className="mode-btn primary">
                  Login to Play
                </Link>
              </div>
              
              <div className="mode-card">
                <h2>🌟 Guest Mode</h2>
                <p>
                  Quick play with no registration needed.
                  3 special sentences, no coins required.
                </p>
                <Link to="/guest" className="mode-btn secondary">
                  Play as Guest
                </Link>
              </div>
            </>
          )}
        </div>

        <div className="game-rules">
          <h3>How to Play:</h3>
          <ul>
            <li>🎯 Guess letters to reveal the hidden sentence</li>
            <li>⏰ You have 60 seconds</li>
            {user ? (
              <>
                <li>💰 Letters cost coins based on frequency (vowels = 10, consonants = 1 to 5)</li>
                <li>❌ Wrong letters cost double</li>
                <li>🎉 Guess the full sentence to win 100 coins</li>
              </>
            ) : (
              <li>🎉 Guest mode is free to play with no coin costs</li>
            )}
            <li>🔤 Only one vowel allowed per match</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
