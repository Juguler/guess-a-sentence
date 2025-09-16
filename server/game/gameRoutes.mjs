// Game routes for game management
import express from 'express';
import dayjs from 'dayjs';
import { requireAuth, requireCoins } from '../auth/middleware.mjs';
import { 
  createGameState,
  processLetterGuess,
  processSentenceGuess,
  isSentenceComplete
} from './gameLogic.mjs';
import {
  createGame,
  getGame,
  getRandomSentenceForUser,
  markSentenceAsSeen,
  getSentence,
  updateGameStatus,
  updateUserCoins,
  getUserCoins
} from './gameManager.mjs';

const router = express.Router();

// POST /start - Start a new game
router.post('/start', requireAuth, requireCoins(1), async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get a random sentence for this user
    const sentence = await getRandomSentenceForUser(userId);
    
    if (!sentence) {
      return res.status(404).json({
        success: false,
        message: 'You have seen all the sentences in our database! Wait for more sentences to be added to the database.'
      });
    }
    
    // Create game in database
    const gameId = await createGame(userId, sentence.id);
    
    // Mark sentence as seen
    await markSentenceAsSeen(userId, sentence.id);
    
    // Create initial game state
    const gameState = createGameState(sentence);
    
    // Overwrite previous game
    req.session.gameStates = { [gameId]: gameState };
    
    // Save session
    req.session.save((err) => {
      if (err) {
        console.error('Session save error:', err);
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
        status: gameState.status
      }
    });
    
  } catch (error) {
    console.error('Start game error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to start game'
    });
  }
});

// GET /:id - Get current game state
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const gameId = parseInt(req.params.id);
    const userId = req.user.id;
    
    // Get game from database
    const game = await getGame(gameId);
    
    if (!game) {
      return res.status(404).json({
        success: false,
        message: 'Game not found'
      });
    }
    
    // Check if user owns this game
    if (game.user_id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    
    // If game is completed, return final state
    if (game.status !== 'active') {
      const sentence = await getSentence(game.sentence_id);
      return res.json({
        success: true,
        game: {
          id: gameId,
          status: game.status,
          finalSentence: sentence.content,
          balanceChange: game.balance_change, // Net change (negative = loss, positive = gain)
          endTime: game.end_time
        }
      });
    }
    
    // Get active game state from session
    const gameState = req.session.gameStates?.[gameId];
    
    if (!gameState) {
      return res.status(404).json({
        success: false,
        message: 'Game state not found'
      });
    }
    
    // Calculate current time remaining
    const elapsed = dayjs().valueOf() - gameState.startTime;
    const timeRemaining = Math.max(0, gameState.timeRemaining - elapsed);
    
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
        status: gameState.status
      }
    });
    
  } catch (error) {
    console.error('Get game error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get game state'
    });
  }
});

// POST /:id/guess-letter - Guess a letter
router.post('/:id/guess-letter', requireAuth, async (req, res) => {
  try {
    const gameId = parseInt(req.params.id);
    const userId = req.user.id;
    const { letter } = req.body;
    
    // Get game from database
    const game = await getGame(gameId);
    
    if (!game || game.user_id !== userId || game.status !== 'active') {
      return res.status(404).json({
        success: false,
        message: 'Game not found or not active'
      });
    }
    
    // Get game state from session
    const gameState = req.session.gameStates?.[gameId];
    
    if (!gameState) {
      return res.status(404).json({
        success: false,
        message: 'Game state not found'
      });
    }
    
    // Check if time expired
    const elapsed = dayjs().valueOf() - gameState.startTime;
    const timeRemaining = Math.max(0, gameState.timeRemaining - elapsed);
    
    if (timeRemaining <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Time expired'
      });
    }
    
    // Get current user coins and sentence
    const currentCoins = await getUserCoins(userId);
    const sentence = await getSentence(game.sentence_id);
    
    // Process the letter guess
    const guessResult = processLetterGuess(gameState, sentence, letter, currentCoins);
    
    if (!guessResult.success) {
      return res.status(400).json({
        success: false,
        message: guessResult.message
      });
    }
    
    // Update game state with coin change
    gameState.balanceChange += guessResult.coinChange;
    
    // Update user coins
    const newCoins = currentCoins + guessResult.coinChange;
    await updateUserCoins(userId, newCoins);
    
    // Check if sentence is complete
    const isComplete = isSentenceComplete(gameState, sentence);
    
    if (isComplete) {
      gameState.status = 'won';
      const finalCoins = newCoins + 100;
      
      // Calculate final balance change
      const finalBalanceChange = gameState.balanceChange + 100;
      
      await updateUserCoins(userId, finalCoins);
      await updateGameStatus(gameId, 'won', finalBalanceChange);
      
      return res.json({
        success: true,
        letterFound: guessResult.newPositions.length > 0,
        newPositions: guessResult.newPositions,
        cost: guessResult.cost,
        coins: finalCoins,
        gameComplete: true,
        gameWon: true,
        balanceChange: finalBalanceChange,
        vowelUsed: gameState.vowelUsed,
        finalSentence: sentence.content
      });
    }
    
    // Check if user ran out of coins
    if (newCoins <= 0) {
      gameState.status = 'lost';
      await updateGameStatus(gameId, 'lost', gameState.balanceChange);
      
      return res.json({
        success: true,
        letterFound: guessResult.newPositions.length > 0,
        newPositions: guessResult.newPositions,
        cost: guessResult.cost,
        coins: newCoins,
        gameComplete: true,
        gameWon: false,
        reason: 'No coins remaining',
        vowelUsed: gameState.vowelUsed,
        finalSentence: sentence.content
      });
    }
    
    // Save updated session
    req.session.save();
    
    res.json({
      success: true,
      letterFound: guessResult.newPositions.length > 0,
      newPositions: guessResult.newPositions,
      cost: guessResult.cost,
      coins: newCoins,
      timeRemaining: Math.round(timeRemaining / 1000),
      gameComplete: false,
      vowelUsed: gameState.vowelUsed,
      message: guessResult.message
    });
    
  } catch (error) {
    console.error('Guess letter error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process letter guess'
    });
  }
});

// POST /:id/guess-sentence - Guess the complete sentence
router.post('/:id/guess-sentence', requireAuth, async (req, res) => {
  try {
    const gameId = parseInt(req.params.id);
    const userId = req.user.id;
    const { sentence: guessedSentence } = req.body;
    
    // Validate input
    if (!guessedSentence || typeof guessedSentence !== 'string' || guessedSentence.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid sentence'
      });
    }
    
    // Get game from database
    const game = await getGame(gameId);
    
    if (!game || game.user_id !== userId || game.status !== 'active') {
      return res.status(404).json({
        success: false,
        message: 'Game not found or not active'
      });
    }
    
    // Get game state from session
    const gameState = req.session.gameStates?.[gameId];
    
    if (!gameState) {
      return res.status(404).json({
        success: false,
        message: 'Game state not found'
      });
    }
    
    // Check if time expired
    const elapsed = dayjs().valueOf() - gameState.startTime;
    const timeRemaining = Math.max(0, gameState.timeRemaining - elapsed);
    
    if (timeRemaining <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Time expired'
      });
    }
    
    // Get sentence and process guess
    const sentence = await getSentence(game.sentence_id);
    const isCorrect = processSentenceGuess(sentence, guessedSentence);
    
    if (isCorrect) {
      // Player won!
      gameState.status = 'won';
      const currentCoins = await getUserCoins(userId);
      const finalCoins = currentCoins + 100; // Always 100 coins for winning
      
      // Calculate final balance change
      const finalBalanceChange = gameState.balanceChange + 100;
      
      await updateUserCoins(userId, finalCoins);
      await updateGameStatus(gameId, 'won', finalBalanceChange);
      
      return res.json({
        success: true,
        correct: true,
        gameComplete: true,
        gameWon: true,
        balanceChange: finalBalanceChange,
        coins: finalCoins,
        finalSentence: sentence.content
      });
    } else {
      // Wrong guess, continue game
      res.json({
        success: true,
        correct: false,
        gameComplete: false,
        timeRemaining: Math.round(timeRemaining / 1000),
        message: 'Incorrect sentence, try again'
      });
    }
    
  } catch (error) {
    console.error('Guess sentence error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process sentence guess'
    });
  }
});

// POST /:id/abandon - Abandon current game
router.post('/:id/abandon', requireAuth, async (req, res) => {
  try {
    const gameId = parseInt(req.params.id);
    const userId = req.user.id;
    
    // Get game from database
    const game = await getGame(gameId);
    
    if (!game || game.user_id !== userId || game.status !== 'active') {
      return res.status(404).json({
        success: false,
        message: 'Game not found or not active'
      });
    }
    
    // Get game state to calculate coins spent
    const gameState = req.session.gameStates?.[gameId];
    const balanceChange = gameState ? gameState.balanceChange : 0;
    
    // Update game status with balance change (coins spent, no winnings)
    await updateGameStatus(gameId, 'abandoned', balanceChange);
    
    // Get sentence to show final result
    const sentence = await getSentence(game.sentence_id);
    
    res.json({
      success: true,
      gameComplete: true,
      gameWon: false,
      finalSentence: sentence.content,
      message: 'Game abandoned'
    });
    
  } catch (error) {
    console.error('Abandon game error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to abandon game'
    });
  }
});

// POST /:id/timeout - Handle game timeout
router.post('/:id/timeout', requireAuth, async (req, res) => {
  try {
    const gameId = parseInt(req.params.id);
    const userId = req.user.id;
    
    // Get game from database
    const game = await getGame(gameId);
    
    if (!game || game.user_id !== userId || game.status !== 'active') {
      return res.status(404).json({
        success: false,
        message: 'Game not found or not active'
      });
    }
    
    // Get game state from session
    const gameState = req.session.gameStates?.[gameId];
    
    if (!gameState) {
      return res.status(404).json({
        success: false,
        message: 'Game state not found'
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
    
    // Apply time penalty (20 coins or all remaining coins)
    const currentCoins = await getUserCoins(userId);
    const penalty = Math.min(20, currentCoins);
    const newCoins = Math.max(0, currentCoins - penalty);
    
    // Calculate total balance change: coins spent during game + time penalty
    const totalBalanceChange = gameState.balanceChange - penalty;
    
    // Update game status and user coins
    await updateGameStatus(gameId, 'lost', totalBalanceChange);
    await updateUserCoins(userId, newCoins);
    
    // Get sentence to show final result
    const sentence = await getSentence(game.sentence_id);
    
    // Clear game state from session
    if (req.session.gameStates) {
      req.session.gameStates[gameId] = null;
    }
    req.session.save();
    
    res.json({
      success: true,
      game: {
        id: gameId,
        status: 'lost',
        finalSentence: sentence.content,
        balanceChange: totalBalanceChange,
        coinsPenalty: penalty,
        timeExpired: true
      }
    });
    
  } catch (error) {
    console.error('Timeout game error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process game timeout'
    });
  }
});

export default router;

