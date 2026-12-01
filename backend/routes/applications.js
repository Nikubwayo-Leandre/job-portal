const express = require('express');
const Job = require('../models/Job');
const Application = require('../models/Application');
const { protect } = require('../middleware/auth');
const sendEmail = require('../utils/sendEmail');
const router = express.Router();

// POST: Apply for a job
router.post('/apply', protect, async (req, res) => {
  try {
    const { jobId } = req.body;
    if (!req.user.cvUrl) return res.status(400).json({ error: 'Please upload a CV to your profile before applying.' });

    const job = await Job.findById(jobId).populate('employer', 'email name');
    if (!job) return res.status(404).json({ error: 'Job not found' });
    if (new Date(job.deadline) < new Date()) return res.status(400).json({ error: 'The deadline for this job has passed.' });

    const existingApp = await Application.findOne({ job: jobId, applicant: req.user._id });
    if (existingApp) return res.status(400).json({ error: 'You have already applied for this job.' });

    const application = await Application.create({ job: jobId, applicant: req.user._id, cvUrl: req.user.cvUrl });

    // Notify Employer
    try {
      await sendEmail({
        email: job.employer.email,
        subject: `New Applicant for ${job.title}`,
        html: `<h2>New Applicant!</h2><p><strong>${req.user.name}</strong> applied for <strong>${job.title}</strong>.</p>`
      });
    } catch (err) { console.error(err); }

    // Notify Applicant
    try {
      await sendEmail({
        email: req.user.email,
        subject: `Application Received - ${job.title}`,
        html: `<h2>Application Received 🎉</h2><p>Your application for <strong>${job.title}</strong> is under review.</p>`
      });
    } catch (err) { console.error(err); }

    res.status(201).json({ message: 'Application submitted successfully', application });
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ error: 'You have already applied for this job.' });
    res.status(400).json({ error: err.message });
  }
});

// GET: Get applications for a specific job (Employer view)
router.get('/job/:jobId', protect, async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ error: 'Job not found' });
    if (job.employer.toString() !== req.user._id.toString()) return res.status(403).json({ error: 'Access denied.' });

    const applications = await Application.find({ job: req.params.jobId }).populate('applicant', 'name email'); 
    res.json(applications);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET: Get all applications submitted by the logged-in Applicant
router.get('/my-applications', protect, async (req, res) => {
  try {
    const applications = await Application.find({ applicant: req.user._id })
      .populate('job', 'title company description deadline')
      .sort({ createdAt: -1 }); 
    res.json(applications);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH: Update application status (Employer only)
router.patch('/:id/status', protect, async (req, res) => {
  try {
    const { status, interviewDate } = req.body;
    const application = await Application.findById(req.params.id)
      .populate('applicant', 'name email')
      .populate({ path: 'job', select: 'title employer', populate: { path: 'employer', select: 'name' } });

    if (!application) return res.status(404).json({ error: 'Application not found' });
    if (application.job.employer._id.toString() !== req.user._id.toString()) return res.status(403).json({ error: 'Access denied.' });

    application.status = status;
    if (interviewDate) application.interviewDate = new Date(interviewDate);
    await application.save();

    // Notify Applicant of Status Change
    try {
      let statusColor = '#4F46E5'; 
      if (status === 'Shortlisted') statusColor = '#10B981'; 
      if (status === 'Rejected') statusColor = '#EF4444'; 

      let interviewText = '';
      if (interviewDate) {
        interviewText = `<div style="background-color: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;"><p><strong>Interview Date:</strong> ${new Date(interviewDate).toLocaleString()}</p></div>`;
      }

      await sendEmail({
        email: application.applicant.email,
        subject: `Update on your application for ${application.job.title}`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px;">
            <h2 style="color: #4F46E5;">Application Status Update</h2>
            <p>Hello <strong>${application.applicant.name}</strong>,</p>
            <p>Your application for <strong>${application.job.title}</strong> has been updated.</p>
            <div style="text-align: center; margin: 30px 0;">
              <span style="background-color: ${statusColor}20; color: ${statusColor}; padding: 10px 20px; border-radius: 50px; font-weight: bold; border: 1px solid ${statusColor};">
                ${status}
              </span>
            </div>
            ${interviewText}
            <a href="${process.env.CLIENT_URL}/dashboard" style="display:inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 8px; font-weight: bold;">View Dashboard</a>
          </div>
        `
      });
    } catch (err) { console.error(err); }

    res.json(application);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE: Withdraw an application
router.delete('/:id', protect, async (req, res) => {
  try {
    const application = await Application.findById(req.params.id);
    if (!application) return res.status(404).json({ error: 'Application not found' });
    if (application.applicant.toString() !== req.user._id.toString()) return res.status(403).json({ error: 'Access denied.' });

    await application.deleteOne();
    res.json({ message: 'Application withdrawn successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;