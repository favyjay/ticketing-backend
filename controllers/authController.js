// controllers/authController.js
const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto'); // Built-in Node library for secure random tokens

// 1. REGISTER A NEW USER
exports.register = async (req, res) => {
  const { email, password, inviteCode } = req.body;

  try {
    const userExist = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userExist.rows.length > 0) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    let userRole = 'customer';
    if (inviteCode && inviteCode.trim() === 'AGENT_SECURE_2026') {
      userRole = 'agent';
    }

    const newUser = await db.query(
      'INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3) RETURNING id, email, role, created_at',
      [email, hashedPassword, userRole]
    );

    res.status(201).json({
      message: 'User registered successfully',
      user: newUser.rows[0]
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error during registration' });
  }
};

// 2. LOGIN USER
exports.login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const userResult = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userResult.rows.length === 0) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const user = userResult.rows[0];

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET || 'super_secret_key_123',
      { expiresIn: '1d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error during login' });
  }
};

// --- 3. NEW: REQUEST PASSWORD RESET ---
exports.forgotPassword = async (req, res) => {
  const { email } = req.body;

  try {
    // A. Check if the user exists
    const userResult = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userResult.rows.length === 0) {
      // Security practice: Don't reveal if email exists or not. Just say "Check your email"
      return res.json({ message: 'If an account exists, a reset link was generated.' });
    }

    // B. Generate a secure, random hex token
    const token = crypto.randomBytes(20).toString('hex');
    
    // Set token expiration to 1 hour from now
    const expires = new Date();
    expires.setHours(expires.getHours() + 1);

    // C. Save the token and expiration date to the user's record in the database
    await db.query(
      'UPDATE users SET reset_token = $1, reset_token_expires = $2 WHERE email = $3',
      [token, expires, email]
    );

    // D. MOCK THE EMAIL: Instead of sending an email, we print the link in our terminal console!
    const resetUrl = `http://localhost:5173/reset-password/${token}`;
    console.log('\n=============================================');
    console.log('✉️  MOCK EMAIL SENT TO:', email);
    console.log('Reset Password Link:', resetUrl);
    console.log('=============================================\n');

    res.json({ message: 'If an account exists, a reset link was generated.' });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error during password reset request' });
  }
};

// --- 4. NEW: RESET PASSWORD USING TOKEN ---
exports.resetPassword = async (req, res) => {
  const { token } = req.params; // Grab token from URL
  const { password } = req.body; // Grab new password from request body

  try {
    // A. Find the user with this token and check if the token hasn't expired yet
    const userResult = await db.query(
      'SELECT * FROM users WHERE reset_token = $1 AND reset_token_expires > NOW()',
      [token]
    );

    if (userResult.rows.length === 0) {
      return res.status(400).json({ message: 'Password reset token is invalid or has expired' });
    }

    const user = userResult.rows[0];

    // B. Hash the new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // C. Update the password and clear the temporary reset token fields
    await db.query(
      'UPDATE users SET password_hash = $1, reset_token = NULL, reset_token_expires = NULL WHERE id = $2',
      [hashedPassword, user.id]
    );

    res.json({ message: 'Password has been successfully updated' });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error during password update' });
  }
};