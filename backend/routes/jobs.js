const express = require('express');
const Job = require('../models/Job');
const Application = require('../models/Application');
const { protect, employerOnly } = require('../middleware/auth');
const router = express.Router();

// GET: Get all jobs (with applicant counts)
router.get('/', protect, async (req, res) => {
  try {
    const jobs = await Job.find().populate('employer', 'name email');
    
    const jobsWithCounts = await Promise.all(jobs.map(async (job) => {
      const count = await Application.countDocuments({ job: job._id });
      return { ...job._doc, applicantCount: count };
    }));
    
    res.json(jobsWithCounts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Create a job (Employer only)
router.post('/', protect, employerOnly, async (req, res) => {
  try {
    const { title, company, description, deadline } = req.body;
    if (!title || !description || !deadline) {
      return res.status(400).json({ error: 'Please provide all required fields' });
    }
    
    const job = await Job.create({ title, company, description, deadline, employer: req.user._id });
    res.status(201).json(job);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET: Analytics (Applicants per job for this employer)
router.get('/analytics/my-jobs', protect, employerOnly, async (req, res) => {
  try {
    const jobs = await Job.find({ employer: req.user._id });
    const analytics = await Promise.all(jobs.map(async (job) => {
      const count = await Application.countDocuments({ job: job._id });
      return { title: job.title, applicants: count };
    }));
    res.json(analytics);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE: Remove a job and its applications (Employer only)
router.delete('/:id', protect, employerOnly, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found' });
    
    if (job.employer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'You can only delete your own jobs' });
    }

    await job.deleteOne();
    await Application.deleteMany({ job: req.params.id });
    
    res.json({ message: 'Job removed successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;