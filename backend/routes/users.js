const express = require('express');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const router = express.Router();

// GET: Get current user's profile
router.get('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT: Update profile and optionally upload a CV
router.put('/profile', protect, upload.single('cv'), async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    user.phone = req.body.phone || user.phone;
    user.bio = req.body.bio || user.bio;

    if (req.file) {
      user.cvUrl = `/uploads/${req.file.filename}`;
    }

    const updatedUser = await user.save();
    const userResponse = updatedUser.toObject();
    delete userResponse.password;
    
    res.json(userResponse);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// NEW: POST /api/users/save-job/:jobId (Toggle Save/Unsave)
router.post('/save-job/:jobId', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const jobId = req.params.jobId;

    // Check if job is already saved
    const isSaved = user.savedJobs.includes(jobId);

    if (isSaved) {
      // Unsave it
      user.savedJobs = user.savedJobs.filter(id => id.toString() !== jobId);
    } else {
      // Save it
      user.savedJobs.push(jobId);
    }

    await user.save();
    res.json({ message: isSaved ? 'Job removed from saved' : 'Job saved successfully', savedJobs: user.savedJobs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;