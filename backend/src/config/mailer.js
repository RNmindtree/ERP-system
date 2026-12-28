// Sends email through Brevo's HTTPS API (Render's free plan blocks normal SMTP ports).
// Needs in .env / Render:
//   BREVO_API_KEY     from Brevo > SMTP & API > API keys
//   MAIL_FROM_EMAIL   a sender address verified in Brevo > Senders
//   MAIL_FROM_NAME    optional, shown as the sender's name

export const mailConfigured = () => Boolean(process.env.BREVO_API_KEY && process.env.MAIL_FROM_EMAIL);

// attachments: [{ name: "payslip.pdf", content: Buffer }]
export async function sendMail({ to, toName, subject, html, attachments = [] }) {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
            "api-key": process.env.BREVO_API_KEY,
            "content-type": "application/json",
            accept: "application/json",
        },
        body: JSON.stringify({
            sender: { email: process.env.MAIL_FROM_EMAIL, name: process.env.MAIL_FROM_NAME || "Mindtree Nursing Solution" },
            to: [{ email: to, name: toName }],
            subject,
            htmlContent: html,
            attachment: attachments.map((a) => ({ name: a.name, content: a.content.toString("base64") })),
        }),
        signal: AbortSignal.timeout(20000),
    });

    if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || `Email service answered ${res.status}`);
    }
}
