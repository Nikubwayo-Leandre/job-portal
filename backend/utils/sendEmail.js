const nodemailer = require('nodemailer');

// Create the transporter ONCE with connection pooling
const transporter = nodemailer.createTransport({
  service: 'Gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  pool: true, // Reuse connections for faster emails
  maxConnections: 5, // Max 5 simultaneous emails (Gmail limit)
  maxMessages: 100,
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 15000,
});

const sendEmail = async (options) => {
  try {
    const mailOptions = {
      from: `JobPortal <${process.env.EMAIL_USER}>`,
      to: options.email,
      subject: options.subject,
      text: options.message,
      html: options.html,
    };
    await transporter.sendMail(mailOptions);
    return { success: true };
  } catch (error) {
    // If email fails, log it but DO NOT crash the server
    console.error(`❌ Email failed to send to ${options.email}:`, error.message);
    return { success: false, error: error.message };
  }
};

module.exports = sendEmail;