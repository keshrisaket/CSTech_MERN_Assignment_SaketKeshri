const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true },
    phone: { type: String, required: true },
    notes: { type: String },
  },
  { _id: false }
);

const assignmentSchema = new mongoose.Schema(
  {
    agent: { type: mongoose.Schema.Types.ObjectId, ref: 'Agent', required: true },
    batchId: { type: String, required: true },
    items: { type: [itemSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Assignment', assignmentSchema);


