import Database from 'better-sqlite3';
import nodemailer from 'nodemailer';
import path from 'path';

const handler = async (event, context) => {
  try {
    if (event.httpMethod !== 'POST') {
      return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
    }

    const data = JSON.parse(event.body || '{}');
    const { name, email, message } = data;
    if (!name || !email || !message) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Missing fields' }) };
    }

    // In production, use Netlify environment variables or serverless storage
    // For now, return success (in production, integrate with a real DB)
    console.log('Contact received:', { name, email, message });

    // Optional: send email
    if (process.env.EMAIL_ADMIN && process.env.EMAIL_PASS) {
      const transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST,
        port: process.env.EMAIL_PORT || 587,
        secure: process.env.EMAIL_SECURE === 'true',
        auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
      });

      try {
        await transporter.sendMail({
          from: email,
          to: process.env.EMAIL_ADMIN,
          subject: `New contact from ${name}`,
          text: `Name: ${name}\nEmail: ${email}\nMessage: ${message}`
        });
      } catch (err) {
        console.log('Email send failed:', err.message);
      }
    }

    return {
      statusCode: 201,
      body: JSON.stringify({ status: 'ok', message: 'Contact received' })
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message })
    };
  }
};

export { handler };
