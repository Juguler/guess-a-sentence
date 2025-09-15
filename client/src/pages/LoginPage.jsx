import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '../utils/api';

export default function LoginPage({ setUser }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await login(username, password);
      
      if (response.success && response.user) {
        setUser(response.user);
        navigate('/');
      } else {
        setError('Login failed. Please check your credentials.');
      }
    } catch (error) {
      setError('Login failed. Please check your credentials.');
      console.error('Login error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fillTestUser = (userType) => {
    switch (userType) {
      case 'test':
        setUsername('testuser1');
        setPassword('password123');
        break;
      case 'broke':
        setUsername('broke_user');
        setPassword('password123');
        break;
      case 'experienced':
        setUsername('experienced');
        setPassword('password123');
        break;
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <h1>Welcome to Guess a Sentence</h1>
        <p className="game-description">
          Guess the hidden sentence by revealing letters one by one. 
          Each letter costs coins based on its frequency in English!
        </p>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="username">Username:</label>
            <input
              type="text"
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password:</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <button type="submit" disabled={loading} className="login-btn">
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div className="test-users">
          <h3>Test Users:</h3>
          <div className="test-user-buttons">
            <button 
              onClick={() => fillTestUser('test')} 
              className="test-user-btn"
              disabled={loading}
            >
              testuser1 (100 coins)
            </button>
            <button 
              onClick={() => fillTestUser('broke')} 
              className="test-user-btn"
              disabled={loading}
            >
              broke_user (0 coins)
            </button>
            <button 
              onClick={() => fillTestUser('experienced')} 
              className="test-user-btn"
              disabled={loading}
            >
              experienced (played games)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
