import { Link, useNavigate } from 'react-router-dom';
import { logout } from '../utils/api';

export default function Navigation({ user, setUser }) {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      setUser(null);
      navigate('/');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <nav className="navigation">
      <div className="nav-brand">
        <Link to="/" style={{ textDecoration: 'none', color: 'inherit' }}>
          <h1>Guess a Sentence</h1>
        </Link>
      </div>
      
      <div className="nav-links">
        {user ? (
          <>
            <Link to="/game" className="nav-link">
              Game
            </Link>
            <div className="nav-user">
              <span className="username">{user.username}</span>
              <span className="coins">{user.coins} coins</span>
              <button onClick={handleLogout} className="logout-btn">
                Logout
              </button>
            </div>
          </>
        ) : (
          <>
            <Link to="/login" className="nav-link">
              Login
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
