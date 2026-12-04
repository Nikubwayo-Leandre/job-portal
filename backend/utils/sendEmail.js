const sendEmail = async (options) => {
  try {
    const apiKey = process.env.BREVO_API_KEY;
    const senderEmail = 'nikubwayojimmy@gmail.com'; // Must be verified in Brevo

    if (!apiKey) {
      console.error("❌ BREVO_API_KEY is missing.");
      return { success: false, error: "Email service not configured." };
    }

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'api-key': apiKey, // Header must be lowercase 'api-key'
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'JobPortal', email: senderEmail },
        to: [{ email: options.email }],
        subject: options.subject,
        htmlContent: options.html,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("❌ Brevo Error:", errorData); // Check Render logs for this
      return { success: false, error: errorData.message || 'Email failed' };
    }

    console.log(`✅ Email sent via Brevo to ${options.email}`);
    return { success: true };
  } catch (error) {
    console.error(`❌ Email failed:`, error.message);
    return { success: false, error: error.message };
  }
};

module.exports = sendEmail;