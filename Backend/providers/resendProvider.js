const { Resend } = require('resend');

let resendClient;
let missingConfigWarningShown = false;

async function sendEmail({ to, subject, html, text }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;

  if (!apiKey || !from) {
    if (!missingConfigWarningShown) {
      console.info(
        '[email] Resend is not configured; set RESEND_API_KEY and RESEND_FROM_EMAIL to enable notifications.'
      );
      missingConfigWarningShown = true;
    }
    return { skipped: true };
  }

  if (!resendClient) {
    resendClient = new Resend(apiKey);
  }

  const { data, error } = await resendClient.emails.send({
    from,
    to: [to],
    subject,
    html,
    text,
  });

  if (error) {
    throw new Error(error.message || 'Resend failed to send the email.');
  }

  return data;
}

module.exports = { sendEmail };
