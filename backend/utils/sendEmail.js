const { Resend } = require('resend');

const sendEmail = async (options) => {
  try {
    // Ensure the API key exists
    if (!process.env.RESEND_API_KEY) {
      console.error("❌ RESEND_API_KEY is missing from environment variables.");
      return { success: false, error: "Email service not configured." };
    }

    const resend = new Resend(process.env.RESEND_API_KEY);

    // Send the email
    const data = await resend.emails.send({
      // 🚨 IMPORTANT: Use your actual Gmail address here.
      // You must verify this email in your Resend Dashboard (Domains -> Add Email)
      // otherwise Resend will reject it.
      from: 'JobPortal <nikubwayojimmy@gmail.com>', 
      to: options.email,
      subject: options.subject,
      html: options.html,
    });

    // Check for API errors
    if (data.error) {
      console.error("❌ Resend Error:", data.error.message);
      return { success: false, error: data.error.message };
    }

    console.log(`✅ Email successfully sent to ${options.email}`);
    return { success: true };

  } catch (error) {
    console.error(`❌ Email failed to send to ${options.email}:`, error.message);
    return { success: false, error: error.message };
  }
};

module.exports = sendEmail;