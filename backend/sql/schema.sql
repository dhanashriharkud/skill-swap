-- SkillSwap schema
-- Create the database manually (or adjust DB_NAME) and run this file.

CREATE TABLE IF NOT EXISTS users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  phone VARCHAR(20),
  password_hash VARCHAR(255) NOT NULL,
  credits INT NOT NULL DEFAULT 10,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS skills (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  skill_name VARCHAR(120) NOT NULL,
  category VARCHAR(120) NOT NULL,
  UNIQUE KEY uniq_skill (skill_name, category)
);

CREATE TABLE IF NOT EXISTS user_skills (
  user_id BIGINT NOT NULL,
  skill_id BIGINT NOT NULL,
  type ENUM('offer','learn') NOT NULL,
  PRIMARY KEY (user_id, skill_id, type),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
);

-- Mentor availability. A booking chooses a time slot (and a skill).
CREATE TABLE IF NOT EXISTS time_slots (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  mentor_id BIGINT NOT NULL,
  start_time DATETIME NOT NULL,
  end_time DATETIME NOT NULL,
  is_booked TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (mentor_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_timeslot_mentor_time (mentor_id, start_time),
  INDEX idx_timeslot_booked (mentor_id, is_booked)
);

CREATE TABLE IF NOT EXISTS sessions (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  mentor_id BIGINT NOT NULL,
  learner_id BIGINT NOT NULL,
  skill_id BIGINT NOT NULL,
  start_time DATETIME NOT NULL,
  end_time DATETIME NOT NULL,
  status ENUM('scheduled','completed','cancelled') NOT NULL DEFAULT 'scheduled',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (mentor_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (learner_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (skill_id) REFERENCES skills(id),
  INDEX idx_sessions_learner_created (learner_id, created_at),
  INDEX idx_sessions_mentor_created (mentor_id, created_at)
);

CREATE TABLE IF NOT EXISTS reviews (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  session_id BIGINT NOT NULL UNIQUE,
  rating INT NOT NULL,
  comment TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  session_id BIGINT NOT NULL,
  sender_id BIGINT NOT NULL,
  receiver_id BIGINT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE,
  INDEX idx_chat_session_created (session_id, created_at)
);

CREATE TABLE IF NOT EXISTS transactions (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  credits INT NOT NULL,
  type ENUM('earned','spent') NOT NULL,
  reason VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_tx_user_created (user_id, created_at)
);

-- ========================================
-- DEMO DATA - Mentors
-- ========================================

-- Insert Skills First (if not exists)
INSERT IGNORE INTO skills (skill_name, category) VALUES
  ('React', 'Frontend'),
  ('Node.js', 'Backend'),
  ('JavaScript', 'Frontend'),
  ('MySQL', 'Database'),
  ('Python', 'Backend'),
  ('TypeScript', 'Frontend'),
  ('HTML/CSS', 'Frontend'),
  ('REST API', 'Backend');

-- Insert Demo Mentors (Users with offered skills)
INSERT IGNORE INTO users (name, email, phone, password_hash, credits) VALUES
  ('Alice Johnson', 'alice@mentor.dev', '+15551230001', '$2b$10$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5YK3nOXdDTvvC', 30),
  ('Bob Smith', 'bob@mentor.dev', '+15551230002', '$2b$10$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5YK3nOXdDTvvC', 30),
  ('Sarah Williams', 'sarah@mentor.dev', '+15551230003', '$2b$10$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5YK3nOXdDTvvC', 30),
  ('Mike Davis', 'mike@mentor.dev', '+15551230004', '$2b$10$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5YK3nOXdDTvvC', 30),
  ('Emma Wilson', 'emma@mentor.dev', '+15551230005', '$2b$10$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5YK3nOXdDTvvC', 30);

-- Insert Demo Learner
INSERT IGNORE INTO users (name, email, phone, password_hash, credits) VALUES
  ('Charlie Brown', 'charlie@learner.dev', '+15551230010', '$2b$10$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5YK3nOXdDTvvC', 30);

-- Assign skills to mentors (who offers what)
-- Alice: React, Node.js, JavaScript
INSERT IGNORE INTO user_skills (user_id, skill_id, type) 
SELECT (SELECT id FROM users WHERE email='alice@mentor.dev'), id, 'offer' FROM skills WHERE skill_name IN ('React', 'Node.js', 'JavaScript');

-- Bob: MySQL, REST API, JavaScript
INSERT IGNORE INTO user_skills (user_id, skill_id, type)
SELECT (SELECT id FROM users WHERE email='bob@mentor.dev'), id, 'offer' FROM skills WHERE skill_name IN ('MySQL', 'REST API', 'JavaScript');

-- Sarah: React, TypeScript, HTML/CSS
INSERT IGNORE INTO user_skills (user_id, skill_id, type)
SELECT (SELECT id FROM users WHERE email='sarah@mentor.dev'), id, 'offer' FROM skills WHERE skill_name IN ('React', 'TypeScript', 'HTML/CSS');

-- Mike: Python, Backend, REST API
INSERT IGNORE INTO user_skills (user_id, skill_id, type)
SELECT (SELECT id FROM users WHERE email='mike@mentor.dev'), id, 'offer' FROM skills WHERE skill_name IN ('Python', 'REST API', 'Node.js');

-- Emma: MySQL, Database, REST API
INSERT IGNORE INTO user_skills (user_id, skill_id, type)
SELECT (SELECT id FROM users WHERE email='emma@mentor.dev'), id, 'offer' FROM skills WHERE skill_name IN ('MySQL', 'REST API', 'JavaScript');

-- Assign skills to learner (who wants to learn)
-- Charlie: React, Node.js, MySQL
INSERT IGNORE INTO user_skills (user_id, skill_id, type)
SELECT (SELECT id FROM users WHERE email='charlie@learner.dev'), id, 'learn' FROM skills WHERE skill_name IN ('React', 'Node.js', 'MySQL');

-- Create Demo Time Slots for Mentors
-- Get current time and create slots for tomorrow and day after
INSERT IGNORE INTO time_slots (mentor_id, start_time, end_time, is_booked) VALUES
  ((SELECT id FROM users WHERE email='alice@mentor.dev'), DATE_ADD(NOW(), INTERVAL 1 DAY) + INTERVAL 10 HOUR, DATE_ADD(NOW(), INTERVAL 1 DAY) + INTERVAL 11 HOUR, 0),
  ((SELECT id FROM users WHERE email='alice@mentor.dev'), DATE_ADD(NOW(), INTERVAL 1 DAY) + INTERVAL 14 HOUR, DATE_ADD(NOW(), INTERVAL 1 DAY) + INTERVAL 15 HOUR, 0),
  ((SELECT id FROM users WHERE email='bob@mentor.dev'), DATE_ADD(NOW(), INTERVAL 1 DAY) + INTERVAL 9 HOUR, DATE_ADD(NOW(), INTERVAL 1 DAY) + INTERVAL 10 HOUR, 0),
  ((SELECT id FROM users WHERE email='sarah@mentor.dev'), DATE_ADD(NOW(), INTERVAL 2 DAY) + INTERVAL 11 HOUR, DATE_ADD(NOW(), INTERVAL 2 DAY) + INTERVAL 12 HOUR, 0),
  ((SELECT id FROM users WHERE email='mike@mentor.dev'), DATE_ADD(NOW(), INTERVAL 2 DAY) + INTERVAL 13 HOUR, DATE_ADD(NOW(), INTERVAL 2 DAY) + INTERVAL 14 HOUR, 0),
  ((SELECT id FROM users WHERE email='emma@mentor.dev'), DATE_ADD(NOW(), INTERVAL 2 DAY) + INTERVAL 15 HOUR, DATE_ADD(NOW(), INTERVAL 2 DAY) + INTERVAL 16 HOUR, 0);

-- Create a demo session so Sessions view shows content immediately
INSERT IGNORE INTO sessions (mentor_id, learner_id, skill_id, start_time, end_time, status)
SELECT
  (SELECT id FROM users WHERE email='alice@mentor.dev'),
  (SELECT id FROM users WHERE email='charlie@learner.dev'),
  (SELECT id FROM skills WHERE skill_name='Node.js'),
  DATE_ADD(NOW(), INTERVAL 1 DAY) + INTERVAL 10 HOUR,
  DATE_ADD(NOW(), INTERVAL 1 DAY) + INTERVAL 11 HOUR,
  'scheduled';

INSERT IGNORE INTO chat_messages (session_id, sender_id, receiver_id, message)
SELECT
  s.id,
  l.id,
  m.id,
  'Hi Alice, I am ready to learn Node.js today!'
FROM sessions s
JOIN users l ON l.email = 'charlie@learner.dev'
JOIN users m ON m.email = 'alice@mentor.dev'
WHERE s.mentor_id = m.id
  AND s.learner_id = l.id
  AND s.skill_id = (SELECT id FROM skills WHERE skill_name='Node.js')
  AND s.start_time = DATE_ADD(NOW(), INTERVAL 1 DAY) + INTERVAL 10 HOUR;

INSERT IGNORE INTO chat_messages (session_id, sender_id, receiver_id, message)
SELECT
  s.id,
  m.id,
  l.id,
  'Great, Charlie! Let’s review your Node.js logic and fixes.'
FROM sessions s
JOIN users l ON l.email = 'charlie@learner.dev'
JOIN users m ON m.email = 'alice@mentor.dev'
WHERE s.mentor_id = m.id
  AND s.learner_id = l.id
  AND s.skill_id = (SELECT id FROM skills WHERE skill_name='Node.js')
  AND s.start_time = DATE_ADD(NOW(), INTERVAL 1 DAY) + INTERVAL 10 HOUR;

-- Create a demo session between Charlie and Alice so Sessions show data immediately
INSERT IGNORE INTO sessions (mentor_id, learner_id, skill_id, start_time, end_time, status)
SELECT
  (SELECT id FROM users WHERE email='alice@mentor.dev'),
  (SELECT id FROM users WHERE email='charlie@learner.dev'),
  (SELECT id FROM skills WHERE skill_name='Node.js'),
  DATE_ADD(NOW(), INTERVAL 1 DAY) + INTERVAL 10 HOUR,
  DATE_ADD(NOW(), INTERVAL 1 DAY) + INTERVAL 11 HOUR,
  'scheduled';

INSERT IGNORE INTO chat_messages (session_id, sender_id, receiver_id, message)
SELECT
  s.id,
  l.id,
  m.id,
  'Hi Alice, I am excited to learn Node.js today!'
FROM sessions s
JOIN users l ON l.email='charlie@learner.dev'
JOIN users m ON m.email='alice@mentor.dev'
WHERE s.mentor_id = m.id
  AND s.learner_id = l.id
  AND s.start_time = DATE_ADD(NOW(), INTERVAL 1 DAY) + INTERVAL 10 HOUR;

INSERT IGNORE INTO chat_messages (session_id, sender_id, receiver_id, message)
SELECT
  s.id,
  m.id,
  l.id,
  'Great, Charlie! I have a Node.js slot ready for us.'
FROM sessions s
JOIN users l ON l.email='charlie@learner.dev'
JOIN users m ON m.email='alice@mentor.dev'
WHERE s.mentor_id = m.id
  AND s.learner_id = l.id
  AND s.start_time = DATE_ADD(NOW(), INTERVAL 1 DAY) + INTERVAL 10 HOUR;

