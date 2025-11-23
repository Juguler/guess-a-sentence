[![Review Assignment Due Date](https://classroom.github.com/assets/deadline-readme-button-22041afd0340ce965d47ae6ef1cefeee28c7c493a6346c4f15d667ab976d596c.svg)](https://classroom.github.com/a/9bh6fYH1)
# Exam #3: "Guess a Sentence"
## Student: s346267 ELCI EMRE 

## React Client Application Routes

**Route `/`:**
- **Page Content**: This is the home page.
- **Purpose**: Provides an overview and entry point for the application. From here, users can access both game modes through dedicated buttons.

**Route `/login`:**
- **Page Content**: Shows the login form if the user is not logged in. Otherwise, redirects to the home page.
- **Purpose**: Allows users to log into their account. If the user is already logged in, they are redirected to the home page.

**Route `/game`:**
- **Page Content**: Shows the game page for logged-in users with full features including coin system and sentence collection.
- **Purpose**: Allows authenticated users to participate in the full game experience with coins and access to 20 sentences.

**Route `/guest`:**
- **Page Content**: Shows the guest game page for non-logged in users with limited features.
- **Purpose**: Allows non-logged in users to play a limited version of the game with 3 special sentences and no coin requirements.

## API Server

**POST `/api/auth/login`**
- **Request Parameters and Body Content**: JSON containing `username` and `password` of the user.
- **Response Body Content**: JSON with logged-in user details including username and coins.

**GET `/api/auth/me`**
- **Request Parameters**: None
- **Response Body Content**: JSON with current user details if logged in, otherwise error.

**POST `/api/auth/logout`**
- **Request Parameters**: None
- **Response Body Content**: Success confirmation if logout completed successfully.

**POST `/api/games/start`**
- **Request Parameters**: None (requires authentication)
- **Response Body Content**: JSON with new game details including `game_id`, `sentence_length`, `space_positions`, and initial game state.

**GET `/api/games/:gameId`**
- **Request Parameters**: `gameId` of the current game
- **Response Body Content**: JSON containing game state with revealed letters, guessed letters, time remaining, and game status.

**POST `/api/games/:gameId/guess-letter`**
- **Request Parameters and Body Content**: `gameId` in URL, JSON containing `letter` to guess.
- **Response Body Content**: JSON with guess result including `letter_found`, `new_positions`, `cost`, and updated game state.

**POST `/api/games/:gameId/guess-sentence`**
- **Request Parameters and Body Content**: `gameId` in URL, JSON containing `sentence` guess.
- **Response Body Content**: JSON with guess result including `correct`, `game_complete`, and final sentence if won.

**POST `/api/games/:gameId/abandon`**
- **Request Parameters**: `gameId` of the game to abandon
- **Response Body Content**: JSON with abandonment confirmation and final sentence.

**POST `/api/games/:gameId/timeout`**
- **Request Parameters**: `gameId` of the game that has timed out (requires authentication)
- **Response Body Content**: JSON with timeout result including final sentence, balance change, coin penalty, and timeout confirmation.

**POST `/api/guest/start`**
- **Request Parameters**: None
- **Response Body Content**: JSON with new guest game details including `game_id` and game state.

**POST `/api/guest/:gameId/guess-letter`**
- **Request Parameters and Body Content**: `gameId` in URL, JSON containing `letter` to guess.
- **Response Body Content**: JSON with guess result and updated game state (no coin cost for guests).

**POST `/api/guest/:gameId/guess-sentence`**
- **Request Parameters and Body Content**: `gameId` in URL, JSON containing `sentence` guess.
- **Response Body Content**: JSON with guess result and final sentence.

**POST `/api/guest/:gameId/abandon`**
- **Request Parameters**: `gameId` of the guest game to abandon
- **Response Body Content**: JSON with abandonment confirmation.

**POST `/api/guest/:gameId/timeout`**
- **Request Parameters**: `gameId` of the guest game that has timed out
- **Response Body Content**: JSON with timeout result including final sentence and timeout confirmation (no coin penalty for guests).

## Database Tables

**Table `users`** - contains `id` (auto-incremental), `username` (unique), `password_hash`, `salt` for encrypted password, `coins` for user balance (default 100) and `created_at` timestamp.

**Table `sentences`** - contains `id` (auto-incremental), `content` for the sentence text, `is_guest_sentence` to differentiate the logged and non logged users, and `created_at` timestamp.

**Table `games`** - contains `id` (auto-incremental), `user_id` (foreign key), `sentence_id` (foreign key), `start_time`, `end_time`, `status` (active/won/lost/abandoned), `balance_change` (coins won/lost).

**Table `user_seen_sentences`** - contains `id` (auto-incremental), the relationship between `user_id` and `sentence_id` to track which sentences each user has already seen, the `seen_at` timestamp.

## Main React Components

**`App` (in `App.jsx`):**
- **Purpose**: Main application component that handles routing and global state management.
- **Main Functionality**: Manages user authentication state, provides navigation between different pages, and handles protected routes for authenticated users.

**`HomePage` (in `HomePage.jsx`):**
- **Purpose**: Provides a welcome page and introduction to the "Guess a Sentence" game.
- **Main Functionality**: Displays welcome message and game mode buttons. Adapts content based on user authentication status.

**`GamePage` (in `GamePage.jsx`):**
- **Purpose**: Manages the full game flow for authenticated users.
- **Main Functionality**: 
  - Starts new games and manages game state
  - Displays game results and handles coin updates
  - Integrates GameBoard, GameTimer, and game controls
  - Refreshes user data after each game to update coin count

**`GuestGamePage` (in `GuestGamePage.jsx`):**
- **Purpose**: Manages the limited game flow for anonymous users.
- **Main Functionality**: Similar to GamePage but with simplified features, no coin system, limited sentence pool, and 60-second timer.

**`LoginPage` (in `LoginPage.jsx`):**
- **Purpose**: Handles user authentication through a login modal.
- **Main Functionality**: 
  - Manages username and password input states
  - Handles login submission and redirects to home page
  - Displays error messages for failed login attempts

**`GameBoard` (in `GameBoard.jsx`):**
- **Purpose**: Manages letter and sentence guessing interface for both game modes.
- **Main Functionality**:
  - Displays sentence with revealed/hidden letters
  - Handles letter guessing through GameKeyboard integration
  - Manages sentence guessing input
  - Supports both authenticated and guest game modes through API function overrides
  - Updates game state and displays feedback messages

**`GameKeyboard` (in `GameKeyboard.jsx`):**
- **Purpose**: Provides an interactive keyboard for letter guessing.
- **Main Functionality**:
  - Displays alphabet buttons with different states (available, correct, incorrect, used)
  - Enforces vowel usage rules (only one vowel per game)
  - Handles letter selection and prevents duplicate guesses
  - Adapts to different game modes

**`GameTimer` (in `GameTimer.jsx`):**
- **Purpose**: Manages game timing and displays countdown.
- **Main Functionality**:
  - Displays remaining time in MM:SS format
  - Handles timer expiration and triggers game end
  - Manages timer state
  - Supports different timer durations for different game modes

**`Navigation` (in `Navigation.jsx`):**
- **Purpose**: Provides main navigation bar for the application.
- **Main Functionality**:
  - Shows application header and navigation links
  - Displays user information (username and coins) when logged in
  - Provides login/logout functionality
  - Adapts navigation options based on authentication status

## Screenshot

![Screenshot](./img/gameplay.png)

## User Credentials


- **Username**: `testuser`, **Password**: `password` (user with no match record)
- **Username**: `pro_user`, **Password**: `propassword` (user with match record)
- **Username**: `noob_user`, **Password**: `noobpassword` (user that has no coin left)
