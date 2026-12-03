const { Resend } = require('resend');

const sendEmail = async (options) => {
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);

    const data = await resend.emails.send({
      from: 'JobPortal <onboarding@resend.dev>', // Use this for testing
      to: options.email,
      subject: options.subject,
      html: options.html,
    });

    if (data.error) {
      console.error("❌ Resend Error:", data.error.message);
      return { success: false, error: data.error.message };
    }

    console.log(`✅ Email sent via Resend to ${options.email}`);
    return { success: true };
  } catch (error) {
    console.error(`❌ Email failed to send to ${options.email}:`, error.message);
    return { success: false, error: error.message };
  }
};

module.exports = sendEmail;