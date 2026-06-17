const express = require('express');
const cors = require('cors');
require('dotenv').config();

// 1. Import configurations and routes
const db = require('./config/db'); 
const authRoutes = require('./routes/authRoutes');
const ticketRoutes = require('./routes/ticketRoutes'); // Import our new ticket routes

const app = express();
const PORT = process.env.PORT || 5000;

// 2. Middlewares
app.use(cors());
app.use(express.json()); // Allow reading JSON body data

// 3. Connect Routes to Express
app.use('/api/auth', authRoutes);     // Auth routes (Register / Login)
app.use('/api/tickets', ticketRoutes); // Ticket routes (Create / View) - Protected!

// Test route
app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', message: 'Ticketing system backend is running' });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});