const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Create database instance
const dbPath = path.join(process.cwd(), 'weave.db');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Initialize database schema
const initSchema = () => {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf8');
  
  // Execute schema SQL
  db.exec(schema);
  console.log('Database schema initialized');
};

// Initialize database on import
initSchema();

module.exports = db;
