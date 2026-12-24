import nodemailer from "nodemailer";

// Nodemailer (third-party component) sends e-mail over SMTP.
// In this project the SMTP server is a Mailtrap sandbox, so no real mail leaves it.
const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST,
  port: Number(process.env.MAIL_PORT) || 2525,
  auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS },
});

export interface ContactMessage {
  name: string;
  email: string;
  message: string;
}

// E-mail the site owner about a new contact-form message.
export async function sendToOwner(msg: ContactMessage) {
  await transporter.sendMail({
    from: '"Link Hub contact form" <no-reply@example.com>',
    to: process.env.OWNER_EMAIL,
    replyTo: msg.email, // pressing "Reply" answers the visitor
    subject: `New message from ${msg.name}`,
    text: `From: ${msg.name} <${msg.email}>\n\n${msg.message}`, // plain text only, no HTML
  });
}
