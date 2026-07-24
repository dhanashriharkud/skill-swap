const { loadEnv } = require('./src/utils/loadEnv');
const path = require('path');
loadEnv(path.join(__dirname, '.env'));

const { getPool } = require('./src/db/pool');
const { sendBookingNotification, sendLearnerBookingConfirmation, sendEmailToAdmin } = require('./src/utils/emailService');

console.log('ENV CHECK:', {
  USER: process.env.EMAIL_USER,
  PASS: process.env.EMAIL_PASSWORD ? 'PRESENT' : 'MISSING'
});

async function manualBooking() {
  const pool = getPool();
  
  console.log('--- Manual Booking Test ---');

  try {
    // 1. Setup Learner (Dhanashri Harkud)
    const learnerId = 11;
    const learnerName = 'Dhanashri Harkud';
    const learnerEmail = 'dhanshreeharkud@gmail.com';

    // 2. Find a Mentor (John Doe - ID 12)
    const mentorId = 12;
    const mentorName = 'John Doe';
    const mentorEmail = 'john@mentor.dev'; // In a real scenario, this would be mentor's email

    // 3. Find an available slot for John Doe
    const [slots] = await pool.query(
      'SELECT id, start_time, end_time FROM time_slots WHERE mentor_id = ? AND is_booked = 0 LIMIT 1',
      [mentorId]
    );

    if (slots.length === 0) {
      console.log('No available slots found for John Doe. Please add slots first.');
      process.exit(1);
    }

    const slot = slots[0];
    const skillName = 'Python';
    const skillId = 4; // Assuming Python is ID 4 based on previous seeding

    console.log(`Booking slot ${slot.id} for ${learnerName} with ${mentorName} for ${skillName}...`);

    // 4. Update Database
    await pool.query('UPDATE time_slots SET is_booked = 1 WHERE id = ?', [slot.id]);
    
    const [sessionResult] = await pool.query(
      'INSERT INTO sessions (mentor_id, learner_id, skill_id, start_time, end_time, status) VALUES (?, ?, ?, ?, ?, "scheduled")',
      [mentorId, learnerId, skillId, slot.start_time, slot.end_time]
    );

    const sessionId = sessionResult.insertId;
    console.log(`Session created with ID: ${sessionId}`);

    // 5. SEND EMAILS MANUALLY (as requested by user)
    console.log('Sending emails to dhanshreeharkud@gmail.com...');

    // Send the "Mentor Notification" to Admin email so she can see it
    await sendBookingNotification(
      'dhanshreeharkud@gmail.com', // Explicitly sending to Admin for this test
      learnerName,
      skillName,
      slot.start_time,
      slot.end_time
    );

    // Send the "Learner Confirmation" to Admin email
    await sendLearnerBookingConfirmation(
      'dhanshreeharkud@gmail.com', // Explicitly sending to Admin for this test
      mentorName,
      skillName,
      slot.start_time,
      slot.end_time
    );

    // Send the "Admin Alert"
    const htmlContent = `
      <h2>Manual Test Booking</h2>
      <p>This is a manual test triggered to verify email delivery.</p>
      <p><strong>Learner:</strong> ${learnerName}</p>
      <p><strong>Mentor:</strong> ${mentorName}</p>
      <p><strong>Skill:</strong> ${skillName}</p>
    `;
    await sendEmailToAdmin('dhanshreeharkud@gmail.com', 'Manual Test Booking Successful', htmlContent);

    console.log('✅ All test emails sent successfully to dhanshreeharkud@gmail.com');

  } catch (err) {
    console.error('Error during manual booking:', err.message);
  }

  process.exit(0);
}

manualBooking();
