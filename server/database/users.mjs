// Seed users for testing
import bcrypt from 'bcrypt';
import { getDatabase } from '../db.mjs';

const SALT_ROUNDS = 12;

export const SEED_USERS = [
  {
    username: 'testuser',
    password: 'password',
    coins: 100,
  },
  {
    username: 'pro_user', 
    password: 'propassword',
    coins: 100,
  },
  {
    username: 'noob_user', 
    password: 'noobpassword',
    coins: 100,
  }
];

// Hash password with salt
async function hashPassword(password) {
  const salt = await bcrypt.genSalt(SALT_ROUNDS);
  const hash = await bcrypt.hash(password, salt);
  return { hash, salt };
}

// Insert users into database
export async function insertUsers(db) {
  console.log('Inserting users...');
  
  for (const user of SEED_USERS) {
    const { hash, salt } = await hashPassword(user.password);
    
    await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO users (username, password_hash, salt, coins) VALUES (?, ?, ?, ?)',
        [user.username, hash, salt, user.coins],
        function(err) {
          if (err) reject(err);
          else {
            console.log(`Created user: ${user.username}`);
            resolve();
          }
        }
      );
    });
  }
  
  console.log(`Inserted ${SEED_USERS.length} test users`);
}

// Utility to get fresh user data from database
export async function getFreshUserData(userId) {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    db.get(
      'SELECT id, username, coins FROM users WHERE id = ?',
      [userId],
      (err, user) => {
        if (err) {
          reject(err);
        } else {
          resolve(user);
        }
      }
    );
  });
}
