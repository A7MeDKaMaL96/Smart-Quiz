-- QuizForge MySQL Schema
-- شغّل: mysql -u root -p < database.sql

DROP DATABASE IF EXISTS quizforge;
CREATE DATABASE quizforge CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE quizforge;

-- Users
CREATE TABLE users (
  id CHAR(36) PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Question Banks (PDFs المرفوعة)
CREATE TABLE question_banks (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  title VARCHAR(500) NOT NULL,
  pdf_path VARCHAR(1000),
  status ENUM('processing','ready','failed') DEFAULT 'processing',
  error_message TEXT,
  question_count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user (user_id)
);

-- Questions (مستخرجة من الـ PDF)
CREATE TABLE questions (
  id CHAR(36) PRIMARY KEY,
  bank_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  type ENUM('mcq','true_false','fill_blank') NOT NULL,
  question TEXT NOT NULL,
  options JSON,
  correct_answer TEXT NOT NULL,
  explanation TEXT,
  difficulty VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (bank_id) REFERENCES question_banks(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_bank (bank_id),
  INDEX idx_user (user_id)
);

-- Quizzes
CREATE TABLE quizzes (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  bank_id CHAR(36) NOT NULL,
  title VARCHAR(500) NOT NULL,
  question_ids JSON NOT NULL,
  question_count INT NOT NULL,
  time_limit_minutes INT,
  shuffle_questions BOOLEAN DEFAULT TRUE,
  shuffle_answers BOOLEAN DEFAULT TRUE,
  types JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (bank_id) REFERENCES question_banks(id) ON DELETE CASCADE,
  INDEX idx_user (user_id),
  INDEX idx_bank (bank_id)
);

-- Attempts (محاولات حل الـ quizzes)
CREATE TABLE attempts (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  quiz_id CHAR(36) NOT NULL,
  answers JSON NOT NULL,
  score INT DEFAULT 0,
  total INT NOT NULL,
  duration_seconds INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE,
  INDEX idx_user (user_id),
  INDEX idx_quiz (quiz_id)
);
