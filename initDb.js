// initDb.js
const fs = require('fs');
const path = require('path');
const pool = require('./config/db');

async function initializeDatabase() {
  try {
    console.log('Reading schema.sql file...');
    // Read the SQL commands from our schema.sql file
    const sqlPath = path.join(__dirname, 'schema.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    console.log('Executing SQL queries on the database...');
    // Run the SQL commands
    await pool.query(sql);
    
    console.log('Tables created successfully!');
  } catch (err) {
    console.error('Error initializing database:', err.message);
  } finally {
    // Close the database connection pool so the script can exit
    await pool.end();
    process.exit();
  }
}

initializeDatabase();