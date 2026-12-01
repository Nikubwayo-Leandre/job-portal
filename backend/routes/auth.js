const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const sendEmail = require('../utils/sendEmail');
const router = express.Router();

// RATE LIMITER: Max 5 attempts per 15 minutes for security
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 5, 
  message: { error: 'Too many attempts. Please try again after 15 minutes.' }
});

// POST: Register (Sends initial OTP for account verification)
router.post('/register', authLimiter, async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'An account with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpires = Date.now() + 10 * 60 * 1000; // 10 minutes

    const user = await User.create({ 
      name, email, password: hashedPassword, role,
      otp, otpExpires, isVerified: false
    });

    const message = `Your JobPortal verification code is: ${otp}. It expires in 10 minutes.`;
    const html = `<div style="font-family: sans-serif; text-align: center;">
                    <h2>Welcome to JobPortal!</h2>
                    <p>Your verification code is:</p>
                    <h1 style="letter-spacing: 5px; color: #4F46E5;">${otp}</h1>
                    <p>This code expires in 10 minutes.</p>
                  </div>`;

    try {
      await sendEmail({ email: user.email, subject: 'Verify your JobPortal Account', message, html });
      res.status(201).json({ message: 'Registration successful. Please check your email for the OTP.' });
    } catch (emailError) {
      await user.deleteOne();
      return res.status(500).json({ error: 'Email could not be sent. Please try again.' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Verify Initial Registration OTP
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    const user = await User.findOne({ email });

    if (!user) return res.status(404).json({ error: 'User not found.' });
    if (user.isVerified) return res.status(400).json({ error: 'Account already verified.' });
    if (user.otp !== otp || user.otpExpires < Date.now()) {
      return res.status(400).json({ error: 'Invalid or expired OTP.' });
    }

    user.isVerified = true;
    user.otp = undefined;
    user.otpExpires = undefined;
    await user.save();

    res.json({ message: 'Account verified successfully! You can now log in.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Login (STEP 1: Verify Password & Send Login OTP)
router.post('/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user) return res.status(401).json({ error: 'Invalid email or password.' });
    if (!user.isVerified) return res.status(401).json({ error: 'Please verify your email address first.' });

    if (await bcrypt.compare(password, user.password)) {
      // Password is correct! Now generate a Login OTP
      const loginOtp = Math.floor(100000 + Math.random() * 900000).toString();
      user.otp = loginOtp;
      user.otpExpires = Date.now() + 5 * 60 * 1000; // 5 minutes to enter OTP
      await user.save();

      const message = `Your JobPortal login code is: ${loginOtp}. It expires in 5 minutes.`;
      const html = `<div style="font-family: sans-serif; text-align: center;">
                      <h2>Login Verification</h2>
                      <p>Please enter the following code to complete your login:</p>
                      <h1 style="letter-spacing: 5px; color: #4F46E5;">${loginOtp}</h1>
                      <p>If you did not request this, please secure your account immediately.</p>
                    </div>`;

      await sendEmail({ email: user.email, subject: 'Your JobPortal Login Code', message, html });
      
      // Note: We DO NOT send the JWT token yet. We ask the frontend to show the OTP screen.
      res.json({ requireOtp: true, message: 'OTP sent to your email. Please verify to log in.' });
    } else {
      res.status(401).json({ error: 'Invalid email or password.' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Verify Login OTP (STEP 2: Issue the JWT Token)
router.post('/verify-login-otp', authLimiter, async (req, res) => {
  try {
    const { email, otp } = req.body;
    const user = await User.findOne({ email });

    if (!user) return res.status(404).json({ error: 'User not found.' });
    if (user.otp !== otp || user.otpExpires < Date.now()) {
      return res.status(400).json({ error: 'Invalid or expired OTP.' });
    }

    // Clear OTP after successful login
    user.otp = undefined;
    user.otpExpires = undefined;
    await user.save();

    // Generate Token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, user: { _id: user.id, name: user.name, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Forgot Password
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
    const message = `You requested a password reset. Please click this link: \n\n ${resetUrl}`;
    const html = `<div style="font-family: sans-serif;">
                    <h2>Password Reset Request</h2>
                    <p>Click the button below to reset your password. This link expires in 15 minutes.</p>
                    <a href="${resetUrl}" style="display:inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 8px; font-weight: bold;">Reset Password</a>
                  </div>`;

    try {
      await sendEmail({ email: user.email, subject: 'Password Reset Request', message, html });
      res.json({ message: 'Password reset link sent to your email.' });
    } catch (err) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      await user.save();
      return res.status(500).json({ error: 'Email could not be sent.' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT: Reset Password
router.put('/reset-password/:token', async (req, res) => {
  try {
    const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');
    
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) return res.status(400).json({ error: 'Invalid or expired password reset token.' });

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(req.body.password, salt);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ message: 'Password has been reset successfully. You can now log in.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;