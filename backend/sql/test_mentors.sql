-- Quick test to verify mentors are in the database
-- Run this after importing schema.sql

-- 1. Check if mentors exist
SELECT 'MENTORS IN DATABASE:' as check_type;
SELECT u.id, u.name, u.email, 
       (SELECT GROUP_CONCAT(skill_name) FROM user_skills us2 
        JOIN skills s ON s.id = us2.skill_id 
        WHERE us2.user_id = u.id AND us2.type = 'offer') as offered_skills,
       (SELECT COUNT(*) FROM time_slots WHERE mentor_id = u.id AND is_booked = 0 AND end_time > NOW()) as available_slots
FROM users u
WHERE id IN (SELECT DISTINCT user_id FROM user_skills WHERE type = 'offer');

-- 2. Check total mentors
SELECT COUNT(DISTINCT user_id) as total_mentors FROM user_skills WHERE type = 'offer';

-- 3. Check skills
SELECT 'AVAILABLE SKILLS:' as check_type;
SELECT DISTINCT skill_name, category FROM skills ORDER BY skill_name;

-- 4. Check learner
SELECT 'LEARNER:' as check_type;
SELECT u.id, u.name, u.email, u.credits FROM users u WHERE email = 'charlie@learner.dev';

-- 5. Check available time slots
SELECT 'AVAILABLE TIME SLOTS:' as check_type;
SELECT ts.id, u.name as mentor, ts.start_time, ts.end_time, ts.is_booked 
FROM time_slots ts 
JOIN users u ON u.id = ts.mentor_id 
WHERE ts.is_booked = 0 AND ts.end_time > NOW()
ORDER BY ts.start_time;
