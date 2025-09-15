import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import './App.css';

// Pages
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import GamePage from './pages/GamePage';
import GuestGamePage from './pages/GuestGamePage';

// Components
import Navigation from './components/Navigation';

// API utilities
import { checkAuthStatus } from './utils/api';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check authentication status on app load
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const userData = await checkAuthStatus();
        setUser(userData); // userData will be user object or null
      } catch (error) {
        // Handle other API errors (not 401)
        console.error('Authentication check failed:', error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  if (loading) {
    return (
      <div className="loading-screen">
        <h2>Loading...</h2>
      </div>
    );
  }

  return (
    <Router>
      <div className="app">
        <Navigation user={user} setUser={setUser} />
        
        <main className="main-content">
          <Routes>
            <Route 
              path="/" 
              element={<HomePage user={user} setUser={setUser} />} 
            />
            <Route 
              path="/login" 
              element={
                user ? <Navigate to="/" replace /> : <LoginPage setUser={setUser} />
              } 
            />
            <Route 
              path="/game" 
              element={
                user ? <GamePage user={user} setUser={setUser} /> : <Navigate to="/login" replace />
              } 
            />
            <Route 
              path="/guest" 
              element={
                user ? <Navigate to="/" replace /> : <GuestGamePage />
              } 
            />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
