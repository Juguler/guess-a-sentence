// Guest game routes - no authentication required
import express from 'express';
import dayjs from 'dayjs';
import { 
  createGameState,
  processLetterGuess,
  processSentenceGuess,
  isSentenceComplete
} from './gameLogic.mjs';
import { getRandomGuestSentence } from './gameManager.mjs';

const router = express.Router();

// POST /start - Start a new guest game
router.post('/start', async (req, res) => {
  try {
    // Get a random guest sentence
    const sentence = await getRandomGuestSentence();
    
    // Create initial game state
    const gameState = createGameState(sentence);
    
    // Store the sentence content in the game state for guest mode
    gameState.sentence = sentence.content;
    
    // Set guest mode timer to 60 seconds
    gameState.timeRemaining = 1 * 60 * 1000;
    
    // Generate unique guest game ID with timestamp
    const gameId = `guest_${dayjs().valueOf()}`;
    
    // Initialize or clear guest game states and store only the new game
    if (!req.session.guestGameStates) {
      req.session.guestGameStates = {};
    }
    // Clear all previous games and store only the current one
    req.session.guestGameStates = { [gameId]: gameState };
    
    // Save session
    req.session.save((err) => {
      if (err) {
        console.error('Guest session save error:', err);
      }
    });
    
    res.json({
      success: true,
      game: {
        id: gameId,
        sentenceLength: gameState.sentenceLength,
        spacePositions: gameState.spacePositions,
        revealedLetters: gameState.revealedLetters,
        timeRemaining: gameState.timeRemaining,
        status: gameState.status,
        isGuest: true
      }
    });
    
  } catch (error) {
    console.error('Start guest game error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to start guest game'
    });
  }
});

// GET /:id - Get current guest game state
router.get('/:id', async (req, res) => {
  try {
    const gameId = req.params.id;
    
    // Get guest game state from session
    const gameState = req.session.guestGameStates?.[gameId];
    
    if (!gameState) {
      return res.status(404).json({
        success: false,
        message: 'Guest game not found'
      });
    }
    
    // If game is completed, return final state
    if (gameState.status !== 'active') {
      return res.json({
        success: true,
        game: {
          id: gameId,
          status: gameState.status,
          finalSentence: gameState.sentence,
          endTime: gameState.endTime,
          isGuest: true
        }
      });
    }
    
    // Calculate current time remaining
    const elapsed = dayjs().valueOf() - gameState.startTime;
    const timeRemaining = Math.max(0, gameState.timeRemaining - elapsed);
    
    // If time expired, end the game
    if (timeRemaining <= 0) {
      gameState.status = 'lost';
      gameState.endTime = dayjs().valueOf();
      
      return res.json({
        success: true,
        game: {
          id: gameId,
          status: 'lost',
          finalSentence: gameState.sentence,
          timeExpired: true,
          isGuest: true
        }
      });
    }
    
    res.json({
      success: true,
      game: {
        id: gameId,
        sentenceLength: gameState.sentenceLength,
        spacePositions: gameState.spacePositions,
        revealedLetters: gameState.revealedLetters,
        guessedLetters: gameState.guessedLetters,
        vowelUsed: gameState.vowelUsed,
        timeRemaining: Math.round(timeRemaining / 1000), // Convert to seconds
        status: gameState.status,
        isGuest: true
      }
    });
    
  } catch (error) {
    console.error('Get guest game error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get guest game state'
    });
  }
});

// POST /:id/guess-letter - Guess a letter in guest mode
router.post('/:id/guess-letter', async (req, res) => {
  try {
    const gameId = req.params.id;
    const { letter } = req.body;
    
    // Get guest game state
    const gameState = req.session.guestGameStates?.[gameId];
    
    if (!gameState || gameState.status !== 'active') {
      return res.status(404).json({
        success: false,
        message: 'Guest game not found or not active'
      });
    }
    
    // Check if letter already guessed
    if (gameState.guessedLetters.includes(letter.toUpperCase())) {
      return res.status(400).json({
        success: false,
        message: 'Letter already guessed'
      });
    }
    
    // Create sentence object for processLetterGuess
    const sentence = { content: gameState.sentence };
    
    // Process the letter guess (no coin cost for guests)
    const guessResult = processLetterGuess(gameState, sentence, letter.toUpperCase(), 0);
    
    if (!guessResult.success) {
      return res.status(400).json({
        success: false,
        message: guessResult.message
      });
    }
    
    // Check if sentence is complete
    const sentenceObj = { content: gameState.sentence };
    if (isSentenceComplete(gameState, sentenceObj)) {
      gameState.status = 'won';
      gameState.endTime = dayjs().valueOf();
    }
    
    // Save updated game state
    req.session.guestGameStates[gameId] = gameState;
    req.session.save((err) => {
      if (err) {
        console.error('Guest session save error:', err);
      }
    });
    
    res.json({
      success: true,
      letterFound: guessResult.newPositions.length > 0,
      newPositions: guessResult.newPositions,
      gameState: {
        revealedLetters: gameState.revealedLetters,
        guessedLetters: gameState.guessedLetters,
        vowelUsed: gameState.vowelUsed,
        sentenceLength: gameState.sentenceLength,
        spacePositions: gameState.spacePositions
      },
      gameComplete: gameState.status === 'won',
      finalSentence: gameState.status === 'won' ? gameState.sentence : undefined,
      isGuest: true
    });
    
  } catch (error) {
    console.error('Guest letter guess error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process letter guess'
    });
  }
});

// POST /:id/guess-sentence - Guess the full sentence in guest mode
router.post('/:id/guess-sentence', async (req, res) => {
  try {
    const gameId = req.params.id;
    const { sentence } = req.body;
    
    // Validate input
    if (!sentence || typeof sentence !== 'string' || sentence.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid sentence'
      });
    }
    
    // Get guest game state
    const gameState = req.session.guestGameStates?.[gameId];
    
    if (!gameState || gameState.status !== 'active') {
      return res.status(404).json({
        success: false,
        message: 'Guest game not found or not active'
      });
    }
    
    // Process the sentence guess (no coin cost for guests)
    const sentenceObj = { content: gameState.sentence };
    const result = processSentenceGuess(sentenceObj, sentence.trim());
    
    if (result) {
      // Correct guess - game ends with victory
      gameState.status = 'won';
      gameState.endTime = dayjs().valueOf();
      
      // Save updated game state
      req.session.guestGameStates[gameId] = gameState;
      req.session.save((err) => {
        if (err) {
          console.error('Guest session save error:', err);
        }
      });
      
      res.json({
        success: true,
        gameComplete: true,
        gameWon: true,
        finalSentence: gameState.sentence,
        isGuest: true
      });
    } else {
      // Incorrect guess - game continues with no penalty (like regular games)
      req.session.guestGameStates[gameId] = gameState;
      req.session.save((err) => {
        if (err) {
          console.error('Guest session save error:', err);
        }
      });
      
      res.json({
        success: true,
        gameComplete: false,
        correct: false,
        message: 'Incorrect sentence, try again!',
        isGuest: true
      });
    }
    
  } catch (error) {
    console.error('Guest sentence guess error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process sentence guess'
    });
  }
});

// POST /:id/abandon - Abandon guest game
router.post('/:id/abandon', async (req, res) => {
  try {
    const gameId = req.params.id;
    
    // Get guest game state
    const gameState = req.session.guestGameStates?.[gameId];
    
    if (!gameState) {
      return res.status(404).json({
        success: false,
        message: 'Guest game not found'
      });
    }
    
    // Mark game as abandoned
    gameState.status = 'abandoned';
    gameState.endTime = dayjs().valueOf();
    
    // Save updated game state
    req.session.guestGameStates[gameId] = gameState;
    req.session.save((err) => {
      if (err) {
        console.error('Guest session save error:', err);
      }
    });
    
    res.json({
      success: true,
      message: 'Guest game abandoned',
      finalSentence: gameState.sentence,
      isGuest: true
    });
    
  } catch (error) {
    console.error('Abandon guest game error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to abandon guest game'
    });
  }
});

// POST /:id/timeout - Handle guest game timeout
router.post('/:id/timeout', async (req, res) => {
  try {
    const gameId = req.params.id; // Guest game IDs are strings, not integers
    
    // Get game state from session
    const gameState = req.session.guestGameStates?.[gameId];
    
    if (!gameState) {
      return res.status(404).json({
        success: false,
        message: 'Guest game not found'
      });
    }
    
    // Verify that time has actually expired
    const elapsed = dayjs().valueOf() - gameState.startTime;
    const timeRemaining = Math.max(0, gameState.timeRemaining - elapsed);
    
    if (timeRemaining > 0) {
      return res.status(400).json({
        success: false,
        message: 'Game has not expired yet'
      });
    }
    
    // Mark game as timed out
    gameState.status = 'lost';
    gameState.endTime = dayjs().valueOf();
    
    // Save updated game state
    req.session.guestGameStates[gameId] = gameState;
    req.session.save((err) => {
      if (err) {
        console.error('Guest session save error:', err);
      }
    });
    
    res.json({
      success: true,
      game: {
        id: gameId,
        status: 'lost',
        finalSentence: gameState.sentence,
        timeExpired: true,
        isGuest: true
      }
    });
    
  } catch (error) {
    console.error('Timeout guest game error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process guest game timeout'
    });
  }
});

export default router;
