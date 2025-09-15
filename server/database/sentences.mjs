// Sentence data for the game
// 20 regular sentences (30-50 characters) - meaningful English sentences
export const REGULAR_SENTENCES = [
  "The sunset painted the sky in brilliant hues",
  "Curiosity is the wick in the candle of learning",  
  "He found mystery in the rhythm of the falling rain",
  "A quiet moment can speak volumes to the heart", 
  "Learning requires patience and dedication", 
  "Innovation distinguishes between a leader and a follower",
  "The darkest nights produce the brightest stars", 
  "Books open doors to infinite worlds of imagination",
  "The future belongs to those who believe in beauty",
  "Dreams are the seeds of tomorrow's reality",
  "The northern lights danced in the frigid air",
  "Life is not a problem to be solved, but a reality",
  "Knowledge is power when used for good purposes",
  "A single spark can ignite a great blaze of hope",
  "Happiness comes from within not possessions",
  "The melody evoked a deep sense of nostalgia",
  "Art expresses what words cannot fully capture",
  "Nature provides beauty and peace for spirit",
  "Courage grows stronger when facing challenges",
  "Kindness creates ripples throughout the world"
];

export const GUEST_SENTENCES = [
  "Laughter is the best medicine for the soul",
  "Birds sing beautiful songs in morning light",
  "Flowers bloom colorfully in spring gardens"
];

// Insert sentences into database
export async function insertSentences(db) {
  console.log('Inserting sentences...');
  
  // Insert regular sentences
  for (const sentence of REGULAR_SENTENCES) {
    await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO sentences (content, is_guest_sentence) VALUES (?, 0)',
        [sentence],
        function(err) {
          if (err) reject(err);
          else {
            console.log(`Added sentence: "${sentence}" (${sentence.length} chars)`);
            resolve();
          }
        }
      );
    });
  }
  
  // Insert guest sentences
  for (const sentence of GUEST_SENTENCES) {
    await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO sentences (content, is_guest_sentence) VALUES (?, 1)',
        [sentence],
        function(err) {
          if (err) reject(err);
          else {
            console.log(`Added guest sentence: "${sentence}" (${sentence.length} chars)`);
            resolve();
          }
        }
      );
    });
  }
  
  console.log(`Inserted ${REGULAR_SENTENCES.length} regular + ${GUEST_SENTENCES.length} guest sentences`);
}
