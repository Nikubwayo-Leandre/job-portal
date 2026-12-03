const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const nodemailer = require('nodemailer');
const User = require('../models/User');
const router = express.Router();

// Setup the Transporters
let gmailTransporter = null;
let testTransporter = null;

// Attempt to setup Gmail
if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
  gmailTransporter = nodemailer.createTransport({
    service: 'Gmail',
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });
}

// Function to send email with a fallback to Ethereal for testing
const sendEmailSafe = async (to, subject, html) => {
  // 1. Try Gmail first
  if (gmailTransporter) {
    try {
      await gmailTransporter.sendMail({
        from: `JobPortal <${process.env.EMAIL_USER}>`,
        to, subject, html
      });
      console.log(`✅ Email sent via Gmail to ${to}`);
      return { success: true };
    } catch (error) {
      console.log(`⚠️ Gmail failed. Falling back to test email. Reason: ${error.message}`);
    }
  }

  // 2. Fallback to Ethereal (Test Email)
  try {
    if (!testTransporter) {
      const testAccount = await nodemailer.createTestAccount();
      testTransporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: { user: testAccount.user, pass: testAccount.pass },
      });
      console.log("Created new Ethereal Test Account.");
    }

    const info = await testTransporter.sendMail({
      from: '"JobPortal Test" <test@ethereal.email>',
      to, subject, html,
    });

    const previewUrl = nodemailer.getTestMessageUrl(info);
    console.log(`📧 TEST EMAIL SENT TO ${to}`);
    console.log(`🔗 VIEW EMAIL HERE: ${previewUrl}`);
    
    // We attach the preview URL to the response so the frontend can show it
    return { success: true, isTest: true, previewUrl };
  } catch (fallbackError) {
    console.error("❌ Both Gmail and Fallback Email failed:", fallbackError);
    return { success: false, error: "Could not send email." };
  }
};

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
    const otpExpires = Date.now() + 10 * 60 * 1000;

    const user = await User.create({ name, email, password: hashedPassword, role, otp, otpExpires, isVerified: false });

    const html = `<div style="text-align: center; font-family: sans-serif;"><h2>Welcome to JobPortal!</h2><p>Your verification code is:</p><h1 style="color: #4F46E5; letter-spacing: 5px;">${otp}</h1></div>`;
    const emailResult = await sendEmailSafe(user.email, 'Verify your JobPortal Account', html);

    if (!emailResult.success) {
      await user.deleteOne(); 
      return res.status(500).json({ error: 'Email could not be sent. Please try again.' });
    }

    res.status(201).json({ message: 'Registration successful. Please check your email for the OTP.', testPreviewUrl: emailResult.previewUrl });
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
      const emailResult = await sendEmailSafe(user.email, 'Your JobPortal Login Code', html);

      if (!emailResult.success) {
        return res.status(500).json({ error: 'Could not send OTP email. Please try again later.' });
      }
      
      res.json({ 
        requireOtp: true, 
        message: 'OTP sent to your email. Please verify to log in.',
        testPreviewUrl: emailResult.previewUrl 
      });
    } else {
      res.status(401).json({ error: 'Invalid email or password.' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ... (Keep your verify-otp, verify-login-otp, forgot-password, reset-password routes here)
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
  } catch (err) { res.status(500).json({ error: err.message }); }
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
  } catch (err) { res.status(500).json({ error: err.message }); }
});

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
    const emailResult = await sendEmailSafe(user.email, 'Password Reset Request', html);

    if (!emailResult.success) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      await user.save();
      return res.status(500).json({ error: 'Email could not be sent.' });
    }
    res.json({ message: 'Password reset link sent to your email.', testPreviewUrl: emailResult.previewUrl });
  } catch (err) { res.status(500).json({ error: err.message }); }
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
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;