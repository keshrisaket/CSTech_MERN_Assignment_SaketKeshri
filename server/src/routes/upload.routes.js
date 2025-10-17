const express = require('express');
const multer = require('multer');
const xlsx = require('xlsx');
const { parse } = require('csv-parse/sync');
const auth = require('../middleware/auth');
const Agent = require('../models/Agent');
const Assignment = require('../models/Assignment');

const upload = multer({ storage: multer.memoryStorage() });
const router = express.Router();

router.use(auth);

function parseBuffer(file) {
  const original = file.originalname.toLowerCase();
  if (!(original.endsWith('.csv') || original.endsWith('.xlsx') || original.endsWith('.xls'))) {
    const err = new Error('Only csv, xlsx, xls allowed');
    err.status = 400;
    throw err;
  }

  if (original.endsWith('.csv')) {
    const text = file.buffer.toString('utf8');
    const records = parse(text, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });
    return records;
  }

  // xlsx or xls
  const workbook = xlsx.read(file.buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  return xlsx.utils.sheet_to_json(sheet);
}

function normalizeRow(row) {
  const firstName = String(row.FirstName || row.firstName || row.firstname || '').trim();
  const rawPhone = String(row.Phone || row.phone || '').trim();
  const notes = String(row.Notes || row.notes || '').trim();
  if (!firstName || !rawPhone) return { valid: false, reason: 'Missing FirstName or Phone' };
  const digits = rawPhone.replace(/\D+/g, '');
  if (digits.length < 10 || digits.length > 15) {
    return { valid: false, reason: 'Phone must be 10-15 digits' };
  }
  return { valid: true, item: { firstName, phone: digits, notes } };
}

/**
 * @openapi
 * /upload:
 *   post:
 *     summary: Upload CSV/XLSX/XLS and distribute tasks among up to 5 agents
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Distribution result
 */
router.post('/', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'File required' });
    const rawRows = parseBuffer(req.file);
    const normalized = rawRows.map(normalizeRow);
    const items = normalized.filter(r => r.valid).map(r => r.item);
    const invalid = normalized
      .map((r, idx) => ({ idx: idx + 1, ...r }))
      .filter(r => r.valid === false);
    if (items.length === 0) return res.status(400).json({ message: 'No valid rows found', totalRows: rawRows.length, invalid });

    const agents = await Agent.find().sort({ createdAt: 1 });
    if (agents.length === 0) return res.status(400).json({ message: 'No agents available' });

    const numAgents = Math.min(5, agents.length);
    const selectedAgents = agents.slice(0, numAgents);
    const buckets = Array.from({ length: numAgents }, () => []);
    for (let i = 0; i < items.length; i += 1) {
      buckets[i % numAgents].push(items[i]);
    }

    const batchId = `batch_${Date.now()}`;
    const created = [];
    for (let i = 0; i < numAgents; i += 1) {
      created.push(
        await Assignment.create({ agent: selectedAgents[i]._id, batchId, items: buckets[i] })
      );
    }

    const withAgents = await Assignment.find({ batchId }).populate('agent');
    res.json({
      batchId,
      totalRows: rawRows.length,
      validRows: items.length,
      invalidRows: invalid.length,
      invalid,
      perAgent: withAgents.map(a => ({ agentId: a.agent?._id, count: a.items.length })),
      assignments: withAgents,
    });
  } catch (e) {
    const status = e.status || 500;
    res.status(status).json({ message: e.message || 'Upload failed' });
  }
});

/**
 * @openapi
 * /upload/batch/{batchId}:
 *   get:
 *     summary: Get assignments for a batch
 *     parameters:
 *       - in: path
 *         name: batchId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Batch assignments
 */
router.get('/batch/:batchId', async (req, res) => {
  const { batchId } = req.params;
  const assignments = await Assignment.find({ batchId }).populate('agent');
  res.json({ batchId, assignments });
});

/**
 * @openapi
 * /upload/agent/{agentId}:
 *   get:
 *     summary: Get assignments for an agent
 *     parameters:
 *       - in: path
 *         name: agentId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Agent assignments
 */
router.get('/agent/:agentId', async (req, res) => {
  const { agentId } = req.params;
  const assignments = await Assignment.find({ agent: agentId }).sort({ createdAt: -1 });
  res.json(assignments);
});

module.exports = router;


