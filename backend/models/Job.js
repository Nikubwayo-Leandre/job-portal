const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  title: { type: String, required: true },
  company: { type: String, required: true, default: 'Tech Company' },
  category: { type: String, required: true, default: 'Technology' }, 
  description: { type: String, required: true },
  deadline: { type: Date, required: true },
  employer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

module.exports = mongoose.model('Job', jobSchema);