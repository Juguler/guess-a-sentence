// API utility functions for communicating with the server
const API_BASE_URL = 'http://localhost:3001/api';

// Generic API request function with AbortController support
export async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const config = {
    credentials: 'include', // Include cookies for session auth
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body);
  }

  const response = await fetch(url, config);
  
  if (response.status === 401) {
    return { unauthorized: true };
  }
  
  // Parse JSON response even for error status codes
  const data = await response.json();
  
  if (!response.ok) {
    // Return the server's error response instead of throwing
    return { success: false, ...data };
  }

  return data;
}

// Authentication API calls
export async function login(username, password) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: { username, password },
  });
}

export async function logout() {
  return apiRequest('/auth/logout', {
    method: 'POST',
  });
}

export async function checkAuthStatus() {
  const response = await apiRequest('/auth/me');
  if (response.unauthorized) {
    return null;
  }
  if (!response.authenticated) {
    return null; // not logged in
  }
  return response.user;
}

// Game API calls
export async function startNewGame() {
  return apiRequest('/games/start', {
    method: 'POST',
  });
}

export async function getGameState(gameId) {
  return apiRequest(`/games/${gameId}`);
}

export async function guessLetter(gameId, letter) {
  return apiRequest(`/games/${gameId}/guess-letter`, {
    method: 'POST',
    body: { letter },
  });
}

export async function guessSentence(gameId, sentence) {
  return apiRequest(`/games/${gameId}/guess-sentence`, {
    method: 'POST',
    body: { sentence },
  });
}

export async function abandonGame(gameId) {
  return apiRequest(`/games/${gameId}/abandon`, {
    method: 'POST',
  });
}

export async function timeoutGame(gameId) {
  return apiRequest(`/games/${gameId}/timeout`, {
    method: 'POST',
  });
}

// Guest Game API calls
export async function startGuestGame() {
  return apiRequest('/guest/start', {
    method: 'POST',
  });
}

export async function getGuestGameState(gameId) {
  return apiRequest(`/guest/${gameId}`);
}

export async function guessGuestLetter(gameId, letter) {
  return apiRequest(`/guest/${gameId}/guess-letter`, {
    method: 'POST',
    body: { letter },
  });
}

export async function guessGuestSentence(gameId, sentence) {
  return apiRequest(`/guest/${gameId}/guess-sentence`, {
    method: 'POST',
    body: { sentence },
  });
}

export async function abandonGuestGame(gameId) {
  return apiRequest(`/guest/${gameId}/abandon`, {
    method: 'POST',
  });
}

export async function timeoutGuestGame(gameId) {
  return apiRequest(`/guest/${gameId}/timeout`, {
    method: 'POST',
  });
}
