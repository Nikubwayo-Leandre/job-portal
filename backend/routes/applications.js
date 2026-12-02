const express = require('express');
const Job = require('../models/Job');
const Application = require('../models/Application');
const { protect } = require('../middleware/auth');
const sendEmail = require('../utils/sendEmail');
const router = express.Router();

router.post('/apply', protect, async (req, res) => {
  try {
    const { jobId } = req.body;
    if (!req.user.cvUrl) return res.status(400).json({ error: 'Please upload a CV to your profile before applying.' });

    const job = await Job.findById(jobId).populate('employer', 'email name');
    if (!job) return res.status(404).json({ error: 'Job not found' });
    if (new Date(job.deadline) < new Date()) return res.status(400).json({ error: 'The deadline has passed.' });

    const existingApp = await Application.findOne({ job: jobId, applicant: req.user._id });
    if (existingApp) return res.status(400).json({ error: 'You have already applied.' });

    const application = await Application.create({ job: jobId, applicant: req.user._id, cvUrl: req.user.cvUrl });

    // 🚀 FIRE-AND-FORGET EMAILS (Doesn't block the user, isolates failures)
    sendEmail({
      email: job.employer.email,
      subject: `New Applicant for ${job.title}`,
      html: `<h2>New Applicant!</h2><p><strong>${req.user.name}</strong> applied for <strong>${job.title}</strong>.</p>`
    }).catch(err => console.log("Employer email failed, but application succeeded."));

    sendEmail({
      email: req.user.email,
      subject: `Application Received - ${job.title}`,
      html: `<h2>Received 🎉</h2><p>Your application for <strong>${job.title}</strong> is under review.</p>`
    }).catch(err => console.log("Applicant receipt email failed."));

    // User gets the success response INSTANTLY
    res.status(201).json({ message: 'Application submitted successfully', application });
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ error: 'You have already applied.' });
    res.status(400).json({ error: err.message });
  }
});

// ... (Keep all your GET, PATCH, and DELETE routes exactly as they are, but do the same Fire-and-Forget for the PATCH status route)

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

    // 🚀 FIRE-AND-FORGET EMAIL
    let statusColor = status === 'Shortlisted' ? '#10B981' : status === 'Rejected' ? '#EF4444' : '#4F46E5';
    let interviewText = interviewDate ? `<p><strong>Interview Date:</strong> ${new Date(interviewDate).toLocaleString()}</p>` : '';

    sendEmail({
      email: application.applicant.email,
      subject: `Update on your application for ${application.job.title}`,
      html: `<h2>Status Updated</h2><p>Status: <span style="color:${statusColor}; font-weight:bold;">${status}</span></p>${interviewText}`
    }).catch(err => console.log("Status update email failed."));

    res.json(application);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ... (Keep GET /job/:jobId, GET /my-applications, and DELETE /:id as they were)
router.get('/job/:jobId', protect, async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ error: 'Job not found' });
    if (job.employer.toString() !== req.user._id.toString()) return res.status(403).json({ error: 'Access denied.' });
    const applications = await Application.find({ job: req.params.jobId }).populate('applicant', 'name email'); 
    res.json(applications);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/my-applications', protect, async (req, res) => {
  try {
    const applications = await Application.find({ applicant: req.user._id }).populate('job', 'title company description deadline').sort({ createdAt: -1 }); 
    res.json(applications);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', protect, async (req, res) => {
  try {
    const application = await Application.findById(req.params.id);
    if (!application) return res.status(404).json({ error: 'Application not found' });
    if (application.applicant.toString() !== req.user._id.toString()) return res.status(403).json({ error: 'Access denied.' });
    await application.deleteOne();
    res.json({ message: 'Application withdrawn successfully' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;