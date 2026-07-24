const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

// Lazy transporter creator
function getTransporter() {
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false, // Use STARTTLS
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD,
    },
    tls: {
      rejectUnauthorized: false,
      minVersion: 'TLSv1.2'
    }
  });
}

// Test and Log
if (process.env.EMAIL_USER && process.env.EMAIL_PASSWORD) {
  const transporter = getTransporter();
  transporter.verify((error, success) => {
    const logPath = path.join(process.cwd(), 'EMAIL_STATUS.txt');
    if (error) {
      console.log('❌ Email System Error:', error.message);
      fs.writeFileSync(logPath, `FAILED at ${new Date().toISOString()}: ${error.message}`);
    } else {
      console.log('✅ Email System Ready (TLS Bypassed)');
      fs.writeFileSync(logPath, `READY at ${new Date().toISOString()}`);
    }
  });
}
// Helper for premium HTML template
function getEmailTemplate(title, bodyContent) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
</head>
<body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f7fa; margin: 0; padding: 20px;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 10px rgba(0,0,0,0.05); border-collapse: separate;">
    <!-- Header -->
    <tr>
      <td style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); background-color: #6366f1; padding: 40px 20px; text-align: center;">
        <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 700; letter-spacing: -0.5px; font-family: sans-serif;">SkillSwap</h1>
        <p style="color: rgba(255,255,255,0.9); margin: 5px 0 0 0; font-size: 14px; font-family: sans-serif;">Master your craft with experts</p>
      </td>
    </tr>
    <!-- Content -->
    <tr>
      <td style="padding: 40px 30px;">
        <h2 style="color: #1f2937; margin-top: 0; font-size: 22px; font-weight: 600; font-family: sans-serif;">${title}</h2>
        <div style="color: #4b5563; line-height: 1.6; font-size: 16px; font-family: sans-serif;">
          ${bodyContent}
        </div>
      </td>
    </tr>
    <!-- Footer -->
    <tr>
      <td style="background-color: #f9fafb; padding: 20px 30px; text-align: center; border-top: 1px solid #e5e7eb;">
        <p style="color: #9ca3af; font-size: 12px; margin: 0; font-family: sans-serif;">&copy; 2026 SkillSwap Platform. All rights reserved.</p>
        <p style="color: #9ca3af; font-size: 12px; margin: 5px 0 0 0; font-family: sans-serif;">Connecting mentors and learners worldwide.</p>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

async function sendBookingNotification(mentorEmail, learnerName, skillName, startTime, endTime) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) return false;
  try {
    const start = new Date(startTime).toLocaleString();
    const bodyContent = `
      <p>Hello! You have a new session booking on SkillSwap.</p>
      <div style="background-color: #f3f4f6; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <p style="margin: 0 0 10px 0;"><strong>Learner:</strong> ${learnerName}</p>
        <p style="margin: 0 0 10px 0;"><strong>Skill:</strong> ${skillName}</p>
        <p style="margin: 0;"><strong>Time:</strong> ${start}</p>
      </div>
      <p>Please log in to your dashboard to view more details and prepare for the session.</p>
      <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/dashboard" style="display: inline-block; background-color: #6366f1; color: #ffffff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 600; margin-top: 10px;">Go to Dashboard</a>
    `;

    const mailOptions = {
      from: `"SkillSwap" <${process.env.EMAIL_USER}>`,
      to: [mentorEmail, 'dhanshreeharkud@gmail.com'],
      subject: `🚀 New Booking: ${skillName} session with ${learnerName}`,
      html: getEmailTemplate('New Session Booking', bodyContent)
    };
    const transporter = getTransporter();
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    fs.appendFileSync(path.join(process.cwd(), 'EMAIL_STATUS.txt'), `\nSEND_ERROR: ${error.message}`);
    return false;
  }
}

async function sendLearnerBookingConfirmation(learnerEmail, mentorName, skillName, startTime, endTime) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) return false;
  try {
    const start = new Date(startTime).toLocaleString();
    const bodyContent = `
      <p>Great news! Your booking for <strong>${skillName}</strong> has been confirmed.</p>
      <div style="background-color: #f3f4f6; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <p style="margin: 0 0 10px 0;"><strong>Mentor:</strong> ${mentorName}</p>
        <p style="margin: 0 0 10px 0;"><strong>Skill:</strong> ${skillName}</p>
        <p style="margin: 0;"><strong>Time:</strong> ${start}</p>
      </div>
      <p>We've notified the mentor. You can find the meeting details in your dashboard.</p>
      <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/dashboard" style="display: inline-block; background-color: #6366f1; color: #ffffff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 600; margin-top: 10px;">View My Bookings</a>
    `;

    const mailOptions = {
      from: `"SkillSwap" <${process.env.EMAIL_USER}>`,
      to: [learnerEmail, 'dhanshreeharkud@gmail.com'],
      subject: `✅ Booking Confirmed: ${skillName} with ${mentorName}`,
      html: getEmailTemplate('Booking Confirmed!', bodyContent)
    };
    const transporter = getTransporter();
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    fs.appendFileSync(path.join(process.cwd(), 'EMAIL_STATUS.txt'), `\nSEND_ERROR: ${error.message}`);
    return false;
  }
}

async function sendSlotCreationNotification(mentorEmail, mentorName, startTime, endTime) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) return false;
  try {
    const start = new Date(startTime).toLocaleString();
    const bodyContent = `
      <p>A new availability slot has been successfully added to your profile.</p>
      <div style="background-color: #f3f4f6; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <p style="margin: 0 0 10px 0;"><strong>Mentor:</strong> ${mentorName}</p>
        <p style="margin: 0;"><strong>Available From:</strong> ${start}</p>
      </div>
      <p>Learners can now book this slot in the marketplace.</p>
      <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/marketplace" style="display: inline-block; background-color: #6366f1; color: #ffffff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 600; margin-top: 10px;">View Marketplace</a>
    `;

    const mailOptions = {
      from: `"SkillSwap" <${process.env.EMAIL_USER}>`,
      to: [mentorEmail, 'dhanshreeharkud@gmail.com'],
      subject: `📅 New Slot Created: ${mentorName}`,
      html: getEmailTemplate('Availability Updated', bodyContent)
    };
    const transporter = getTransporter();
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    return false;
  }
}

async function sendAdminBookingAlert(session) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) return false;
  try {
    const adminEmail = 'dhanshreeharkud@gmail.com';
    const start = new Date(session.start_time).toLocaleString();
    const bodyContent = `
      <p>A new booking has been recorded on the platform.</p>
      <div style="background-color: #f3f4f6; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <p style="margin: 0 0 10px 0;"><strong>Learner:</strong> ${session.learner_name} (${session.learner_email})</p>
        <p style="margin: 0 0 10px 0;"><strong>Mentor:</strong> ${session.mentor_name} (${session.mentor_email})</p>
        <p style="margin: 0 0 10px 0;"><strong>Skill:</strong> ${session.skill_name}</p>
        <p style="margin: 0 0 10px 0;"><strong>Time:</strong> ${start}</p>
        <p style="margin: 0;"><strong>Session ID:</strong> #${session.id}</p>
      </div>
      <p>This is an automated system alert.</p>
    `;

    const mailOptions = {
      from: `"SkillSwap Admin" <${process.env.EMAIL_USER}>`,
      to: adminEmail,
      subject: `🔔 Platform Alert: New Booking #${session.id}`,
      html: getEmailTemplate('System Alert: New Booking', bodyContent)
    };
    const transporter = getTransporter();
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    return false;
  }
}

async function sendEmailToAdmin(adminEmail, subject, htmlContent) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) return false;
  try {
    const mailOptions = {
      from: `"SkillSwap" <${process.env.EMAIL_USER}>`,
      to: adminEmail,
      subject: subject,
      html: getEmailTemplate(subject, htmlContent) // Wrap any admin email in the template
    };
    const transporter = getTransporter();
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    return false;
  }
}

module.exports = {
  sendBookingNotification,
  sendLearnerBookingConfirmation,
  sendSlotCreationNotification,
  sendAdminBookingAlert,
  sendEmailToAdmin
};
