const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const agentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    mobile: { type: String, required: true }, // include country code
    passwordHash: { type: String, required: true },
  },
  { timestamps: true }
);

agentSchema.methods.comparePassword = function (passwordPlain) {
  return bcrypt.compare(passwordPlain, this.passwordHash);
};

agentSchema.statics.hashPassword = async function (passwordPlain) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(passwordPlain, salt);
};

module.exports = mongoose.model('Agent', agentSchema);


