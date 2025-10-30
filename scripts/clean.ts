// scripts/clean.ts
import fs from 'fs';
import path from 'path';

// Get the path to the database file
const dbFile = path.join(process.cwd(), 'data', 'roadmap.db');

console.log('Cleaning database...');

try {
  // Check if the file exists
  if (fs.existsSync(dbFile)) {
    // Delete the file
    fs.unlinkSync(dbFile);
    console.log('Successfully deleted old database file.');
  } else {
    console.log('Database file not found, nothing to clean.');
  }
} catch (err) {
  console.error('Error cleaning database:', err);
}