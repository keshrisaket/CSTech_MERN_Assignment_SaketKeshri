const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { isStrongPassword } = require('../utils/validation');

const router = express.Router();

/**
 * @openapi
 * /auth/seed-admin:
 *   post:
 *     summary: Seed an admin user (idempotent)
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Admin seeded or already exists
 */
router.post('/seed-admin', async (req, res) => {
  try {
    const { name = 'Admin', email, password = 'admin123' } = req.body;
    if (!email) return res.status(400).json({ message: 'email required' });
    const exists = await User.findOne({ email });
    if (exists) return res.json({ message: 'admin exists' });
    const passwordHash = await User.hashPassword(password);
    const user = await User.create({ name, email, passwordHash, role: 'admin' });
    res.json({ id: user._id, email: user.email });
  } catch (e) {
    res.status(500).json({ message: 'failed to seed admin' });
  }
});

/**
 * @openapi
 * /auth/login:
 *   post:
 *     summary: Login as admin
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string }
 *               password: { type: string }
 *     responses:
 *       200:
 *         description: JWT token and user info
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const emailRegex = /[^@\s]+@[^@\s]+\.[^@\s]+/;
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ message: 'Valid email is required' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });
    const ok = await user.comparePassword(password);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });
    const token = jwt.sign({ userId: user._id, role: user.role }, process.env.JWT_SECRET, {
      expiresIn: '1d',
    });
    res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (e) {
    res.status(500).json({ message: 'Login failed' });
  }
});

module.exports = router;

/**
 * @openapi
 * /auth/change-password:
 *   post:
 *     summary: Admin change own password
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword]
 *             properties:
 *               currentPassword: { type: string }
 *               newPassword: { type: string }
 *     responses:
 *       200:
 *         description: Password changed
 */
router.post('/change-password', auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'currentPassword and newPassword required' });
    }
    if (!isStrongPassword(newPassword)) {
      return res.status(400).json({ message: 'Password must be 8+ chars with upper, lower, number, special' });
    }
    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const ok = await user.comparePassword(currentPassword);
    if (!ok) return res.status(400).json({ message: 'Current password is incorrect' });
    user.passwordHash = await User.hashPassword(newPassword);
    await user.save();
    res.json({ message: 'Password updated' });
  } catch (e) {
    res.status(500).json({ message: 'Failed to change password' });
  }
});


