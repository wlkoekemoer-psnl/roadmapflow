// src/lib/server/database.ts

import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

// Define the path for our database
// This will create a 'data' folder in your project's root
const dbPath = path.join(process.cwd(), 'data');
const dbFile = path.join(dbPath, 'roadmap.db');

// --- 1. Ensure the 'data' directory exists ---
if (!fs.existsSync(dbPath)) {
  fs.mkdirSync(dbPath, { recursive: true });
  console.log('Created database directory at:', dbPath);
}

// --- 2. Create and export the database connection ---
// This creates a 'singleton' instance that your whole app can share.
export const db = new Database(dbFile, { verbose: console.log });
console.log('Database connection established at:', dbFile);

// --- 3. Initialize the database schema ---
function initDb() {
  db.exec(`
    -- Main roadmap container (e.g., "2025 Annual Plan")
    CREATE TABLE IF NOT EXISTS Roadmap (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      year INTEGER NOT NULL UNIQUE,
      status TEXT DEFAULT 'active' -- 'active' or 'archived'
    );

    -- Strategic themes (e.g., "Core Auth")
    CREATE TABLE IF NOT EXISTS Theme (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      roadmapId INTEGER NOT NULL,
      name TEXT NOT NULL,
      FOREIGN KEY (roadmapId) REFERENCES Roadmap(id)
    );

    -- The main roadmap items
    CREATE TABLE IF NOT EXISTS Item (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      roadmapId INTEGER NOT NULL,
      themeId INTEGER,
      title TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'LATER', -- 'NOW', 'NEXT', 'LATER', 'COMPLETED', 'PARKED'
      origin TEXT NOT NULL, -- 'strategy' or 'adhoc'
      startDate TEXT,
      endDate TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (roadmapId) REFERENCES Roadmap(id),
      FOREIGN KEY (themeId) REFERENCES Theme(id)
    );

    -- The user-editable list of DoR template items
    CREATE TABLE IF NOT EXISTS DoR_Template (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      roadmapId INTEGER NOT NULL, -- DoR can be per-roadmap
      itemText TEXT NOT NULL,
      sortOrder INTEGER DEFAULT 0,
      FOREIGN KEY (roadmapId) REFERENCES Roadmap(id)
    );

    -- Tracks the status of each DoR item *for each* roadmap Item
    CREATE TABLE IF NOT EXISTS DoR_Status (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      itemId INTEGER NOT NULL,
      templateId INTEGER NOT NULL,
      isChecked BOOLEAN DEFAULT 0,
      FOREIGN KEY (itemId) REFERENCES Item(id) ON DELETE CASCADE,
      FOREIGN KEY (templateId) REFERENCES DoR_Template(id) ON DELETE CASCADE,
      UNIQUE(itemId, templateId)
    );

    -- The audit log
    CREATE TABLE IF NOT EXISTS AuditLog (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      itemId INTEGER NOT NULL,
      timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
      changeType TEXT NOT NULL, -- e.g., 'MOVE', 'COMMENT', 'CREATE', 'DOR_CHECK'
      message TEXT NOT NULL,
      comment TEXT,
      FOREIGN KEY (itemId) REFERENCES Item(id) ON DELETE CASCADE
    );
  `);
  console.log('Database schema initialized.');
}

// Run the initialization function
initDb();

// --- 4. (Optional but good) Enable WAL mode for better performance ---
db.pragma('journal_mode = WAL');