const express = require('express');
const Agent = require('../models/Agent');
const auth = require('../middleware/auth');
const { isStrongPassword } = require('../utils/validation');

const router = express.Router();

router.use(auth);

/**
 * @openapi
 * /agents:
 *   get:
 *     summary: List agents
 *     responses:
 *       200:
 *         description: Array of agents
 */
router.get('/', async (req, res) => {
  const agents = await Agent.find().sort({ createdAt: -1 });
  res.json(agents);
});

/**
 * @openapi
 * /agents:
 *   post:
 *     summary: Create agent
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, mobile, password]
 *             properties:
 *               name: { type: string }
 *               email: { type: string }
 *               mobile: { type: string }
 *               password: { type: string }
 *     responses:
 *       201:
 *         description: Agent created
 */
router.post('/', async (req, res) => {
  try {
    const { name, email, mobile, password } = req.body;
    const emailRegex = /[^@\s]+@[^@\s]+\.[^@\s]+/;
    const mobileRegex = /^\+?[0-9]{10,15}$/; // country code + number
    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ message: 'Name must be at least 2 characters' });
    }
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ message: 'Valid email is required' });
    }
    if (!mobile || !mobileRegex.test(mobile)) {
      return res.status(400).json({ message: 'Valid mobile with country code is required' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }
    const exists = await Agent.findOne({ email });
    if (exists) return res.status(409).json({ message: 'Agent already exists' });
    const passwordHash = await Agent.hashPassword(password);
    const agent = await Agent.create({ name, email, mobile, passwordHash });
    res.status(201).json(agent);
  } catch (e) {
    res.status(500).json({ message: 'Failed to create agent' });
  }
});

/**
 * @openapi
 * /agents/{id}:
 *   delete:
 *     summary: Delete agent by id
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Deleted
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await Agent.findByIdAndDelete(id);
    res.json({ message: 'Deleted' });
  } catch (e) {
    res.status(500).json({ message: 'Failed to delete agent' });
  }
});

module.exports = router;

/**
 * @openapi
 * /agents/{id}/password:
 *   post:
 *     summary: Update an agent password (admin only)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [newPassword]
 *             properties:
 *               newPassword: { type: string }
 *     responses:
 *       200:
 *         description: Password updated
 */
router.post('/:id/password', async (req, res) => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;
    if (!newPassword) return res.status(400).json({ message: 'newPassword required' });
    if (!isStrongPassword(newPassword)) {
      return res.status(400).json({ message: 'Password must be 8+ chars with upper, lower, number, special' });
    }
    const agent = await Agent.findById(id);
    if (!agent) return res.status(404).json({ message: 'Agent not found' });
    agent.passwordHash = await Agent.hashPassword(newPassword);
    await agent.save();
    res.json({ message: 'Password updated' });
  } catch (e) {
    res.status(500).json({ message: 'Failed to update password' });
  }
});


