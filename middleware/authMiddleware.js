// middleware/authMiddleware.js
const jwt = require('jsonwebtoken');

module.exports = function (req, res, next) {
  // 1. Get the token from the request header (Authorization: Bearer <token>)
  const authHeader = req.header('Authorization');
  
  if (!authHeader) {
    return res.status(401).json({ message: 'No token, authorization denied' });
  }

  // Tokens are usually sent as "Bearer token_string_here". We need to split it and get the token.
  const token = authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Token format invalid, authorization denied' });
  }

  try {
    // 2. Verify the token using our secret key
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'super_secret_key_123');
    
    // 3. Add the user details (id and role) to the request object so our controllers can use them
    req.user = decoded;
    
    // Move on to the next function (the controller)
    next();
  } catch (err) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};