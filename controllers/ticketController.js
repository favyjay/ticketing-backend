// controllers/ticketController.js
const db = require('../config/db'); // Import our database pool

// --- 1. CREATE A TICKET ---
exports.createTicket = async (req, res) => {
  const { title, description, priority } = req.body;
  const customerId = req.user.id; // From authMiddleware

  try {
    const newTicket = await db.query(
      'INSERT INTO tickets (title, description, priority, customer_id) VALUES ($1, $2, $3, $4) RETURNING *',
      [title, description, priority || 'medium', customerId]
    );

    res.status(201).json({
      message: 'Ticket created successfully',
      ticket: newTicket.rows[0]
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error while creating ticket' });
  }
};

// --- 2. GET ALL TICKETS (FILTERED BY ROLE) ---
exports.getTickets = async (req, res) => {
  const userId = req.user.id;
  const userRole = req.user.role; // 'customer', 'agent', or 'admin'

  try {
    let tickets;

    if (userRole === 'customer') {
      // Customers should only see their own tickets
      tickets = await db.query('SELECT * FROM tickets WHERE customer_id = $1 ORDER BY created_at DESC', [userId]);
    } else {
      // Agents and Admins see all tickets
      tickets = await db.query('SELECT * FROM tickets ORDER BY created_at DESC');
    }

    res.json(tickets.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error while fetching tickets' });
  }
};

// --- 3. UPDATE TICKET STATUS / ASSIGNEE ---
exports.updateTicket = async (req, res) => {
  const { id } = req.params; // Grab ticket ID from URL (e.g., /api/tickets/1)
  const { status, priority, agent_id } = req.body; // Grab new values from body
  const userId = req.user.id;
  const userRole = req.user.role;

  try {
    // A. Check if the ticket exists
    const ticketCheck = await db.query('SELECT * FROM tickets WHERE id = $1', [id]);
    
    if (ticketCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    const ticket = ticketCheck.rows[0];

    // B. Security Check: Customers can only update their own tickets
    if (userRole === 'customer' && ticket.customer_id !== userId) {
      return res.status(403).json({ message: 'Not authorized to update this ticket' });
    }

    // C. Fallback to existing values if the user didn't send new ones
    const updatedStatus = status || ticket.status;
    const updatedPriority = priority || ticket.priority;
    const updatedAgent = agent_id || ticket.agent_id;

    const updatedTicket = await db.query(
      `UPDATE tickets 
       SET status = $1, priority = $2, agent_id = $3, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $4 
       RETURNING *`,
      [updatedStatus, updatedPriority, updatedAgent, id]
    );

    res.json({
      message: 'Ticket updated successfully',
      ticket: updatedTicket.rows[0]
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error while updating ticket' });
  }
};