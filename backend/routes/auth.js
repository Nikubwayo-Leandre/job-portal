const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const sendEmail = require('../utils/sendEmail');
const router = express.Router();

// Rate Limiter (Set to 100 for testing, change to 5 for final submission)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 100, 
  message: { error: 'Too many attempts. Please try again after 15 minutes.' }
});

router.post('/register', authLimiter, async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ error: 'An account with this email already exists.' });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpires = Date.now() + 10 * 60 * 1000; // 10 minutes

    const user = await User.create({ name, email, password: hashedPassword, role, otp, otpExpires, isVerified: false });

    const html = `<div style="text-align: center; font-family: sans-serif;"><h2>Welcome to JobPortal!</h2><p>Your verification code is:</p><h1 style="color: #4F46E5; letter-spacing: 5px;">${otp}</h1></div>`;
    const emailResult = await sendEmail({ email: user.email, subject: 'Verify your JobPortal Account', html });

    if (!emailResult.success) {
      await user.deleteOne(); 
      return res.status(500).json({ error: 'Email could not be sent. Please check your email address and try again.' });
    }

    res.status(201).json({ message: 'Registration successful. Please check your email for the OTP.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    const user = await User.findOne({ email });

    if (!user) return res.status(404).json({ error: 'User not found.' });
    if (user.isVerified) return res.status(400).json({ error: 'Account already verified.' });
    if (user.otp !== otp || user.otpExpires < Date.now()) return res.status(400).json({ error: 'Invalid or expired OTP.' });

    user.isVerified = true;
    user.otp = undefined;
    user.otpExpires = undefined;
    await user.save();

    res.json({ message: 'Account verified successfully! You can now log in.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user) return res.status(401).json({ error: 'Invalid email or password.' });
    if (!user.isVerified) return res.status(401).json({ error: 'Please verify your email address first.' });

    if (await bcrypt.compare(password, user.password)) {
      const loginOtp = Math.floor(100000 + Math.random() * 900000).toString();
      user.otp = loginOtp;
      user.otpExpires = Date.now() + 5 * 60 * 1000; 
      await user.save();

      const html = `<div style="text-align: center; font-family: sans-serif;"><h2>Login Verification</h2><p>Your code:</p><h1 style="color: #4F46E5; letter-spacing: 5px;">${loginOtp}</h1></div>`;
      const emailResult = await sendEmail({ email: user.email, subject: 'Your JobPortal Login Code', html });

      if (!emailResult.success) {
        return res.status(500).json({ error: 'Could not send OTP email. Please try again later.' });
      }
      
      res.json({ requireOtp: true, message: 'OTP sent to your email. Please verify to log in.' });
    } else {
      res.status(401).json({ error: 'Invalid email or password.' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/verify-login-otp', authLimiter, async (req, res) => {
  try {
    const { email, otp } = req.body;
    const user = await User.findOne({ email });

    if (!user) return res.status(404).json({ error: 'User not found.' });
    if (user.otp !== otp || user.otpExpires < Date.now()) return res.status(400).json({ error: 'Invalid or expired OTP.' });

    user.otp = undefined;
    user.otpExpires = undefined;
    await user.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, user: { _id: user.id, name: user.name, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ... (Keep your forgot-password and reset-password routes exactly as they were)
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'No account with that email found.' });

    const resetToken = crypto.randomBytes(20).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;
    await user.save();

    const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;
    const html = `<div><h2>Password Reset</h2><a href="${resetUrl}">Reset Password</a></div>`;
    const emailResult = await sendEmail({ email: user.email, subject: 'Password Reset Request', html });

    if (!emailResult.success) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      await user.save();
      return res.status(500).json({ error: 'Email could not be sent.' });
    }
    res.json({ message: 'Password reset link sent to your email.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/reset-password/:token', async (req, res) => {
  try {
    const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user = await User.findOne({ resetPasswordToken: hashedToken, resetPasswordExpires: { $gt: Date.now() } });
    if (!user) return res.status(400).json({ error: 'Invalid or expired token.' });

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(req.body.password, salt);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ message: 'Password reset successfully. You can log in.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;