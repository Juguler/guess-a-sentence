import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFileSync } from 'fs';

// ES modules don't have __dirname by default, so we create it manually
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Define file paths relative to this module's location
const dbPath = join(__dirname, 'database', 'game.db');
const schemaPath = join(__dirname, 'database', 'schema.mjs');
const sentencesPath = join(__dirname, 'database', 'sentences.mjs');

export function initializeDatabase() {
  return new Promise(async (resolve, reject) => {
    // If the db file doesn't exist, SQLite will create it automatically
    const db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Error opening database:', err);
        reject(err);
        return;
      }
      console.log('Connected to SQLite database');
    });

    try {
      // Import schema
      const { SCHEMA_SQL } = await import('./database/schema.mjs');
      
      db.serialize(() => {
        // Execute schema, CREATE TABLE IF NOT EXISTS prevents errors on re-runs
        db.exec(SCHEMA_SQL, async (err) => {
          if (err) {
            console.error('Error creating schema:', err);
            reject(err);
            return;
          }
          console.log('Database schema created successfully');
          
          // Check if sentences already exist
          db.get("SELECT COUNT(*) as count FROM sentences", async (err, row) => {
            if (err) {
              console.error('Error checking existing sentences:', err);
              reject(err);
              return;
            }
            
            if (row.count > 0) {
              console.log(`Database already contains ${row.count} sentences, skipping data insertion`);
              db.close((err) => {
                if (err) {
                  console.error('Error closing database:', err);
                  reject(err);
                  return;
                }
                console.log('Database initialized (existing data found)');
                resolve();
              });
            } else {
              // Insert sentences and users only if no data exists
              try {
                const { insertSentences } = await import('./database/sentences.mjs');
                const { insertUsers } = await import('./database/users.mjs');
                
                await insertSentences(db);
                await insertUsers(db);
                
                // Check how many records were inserted
                db.all(`
                  SELECT 
                    (SELECT COUNT(*) FROM sentences) as sentences,
                    (SELECT COUNT(*) FROM users) as users
                `, (err, rows) => {
                  if (err) {
                    console.error('Error counting inserted records:', err);
                  } else {
                    const counts = rows[0];
                    console.log(`✅ ${counts.sentences} sentences and ${counts.users} users loaded into database`);
                  }
                  
                  db.close((err) => {
                    if (err) {
                      console.error('Error closing database:', err);
                      reject(err);
                      return;
                    }
                    console.log('Database initialized with data');
                    resolve();
                  });
                });
              } catch (importErr) {
                console.error('Error importing data modules:', importErr);
                reject(importErr);
              }
            }
          });
        });
      });
    } catch (importErr) {
      console.error('Error importing schema:', importErr);
      reject(importErr);
    }
  });
}

export function getDatabase() {
  return new sqlite3.Database(dbPath, (err) => {
    if (err) {
      console.error('Error opening database:', err);
    }
  });
}
