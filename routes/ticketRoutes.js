// routes/ticketRoutes.js
const express = require('express');
const router = express.Router();
const ticketController = require('../controllers/ticketController'); // Load our ticket logic
const protect = require('../middleware/authMiddleware'); // Load our security guard

// POST /api/tickets - Create a ticket (Requires login)
router.post('/', protect, ticketController.createTicket);

// GET /api/tickets - Get tickets (Requires login)
router.get('/', protect, ticketController.getTickets);

// PUT /api/tickets/:id - Update a ticket status or priority (Requires login)
router.put('/:id', protect, ticketController.updateTicket);

module.exports = router;