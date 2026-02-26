/**
 * Auth Routes
 * POST /api/login
 */

const express = require('express');

const router = express.Router();

// Hardcoded user store — replace with a hashed DB in production
const users = [
  { email: 'po@example.com',      password: 'password123', role: 'po'      },
  { email: 'student@example.com', password: 'password123', role: 'student' },
  { email: 'admin@example.com',   password: 'admin123',    role: 'admin'   },
];

/**
 * POST /api/login
 * Body: { email: string, password: string }
 * Returns: { success: true, role: string } | 401
 */
router.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = users.find((u) => u.email === email && u.password === password);

  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  res.json({ success: true, role: user.role });
});

module.exports = router;
