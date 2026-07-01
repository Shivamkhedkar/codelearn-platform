-- Schema SQL initialization script for Relational databases

-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    xp INT DEFAULT 0,
    streak INT DEFAULT 1,
    last_active_day VARCHAR(100),
    quizzes_taken INT DEFAULT 0
);

-- Lessons Table
CREATE TABLE IF NOT EXISTS lessons (
    id BIGINT PRIMARY KEY,
    track VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    content TEXT,
    try_prompt TEXT,
    try_answer VARCHAR(255)
);

-- Student Notes Table
CREATE TABLE IF NOT EXISTS notes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    body TEXT,
    code TEXT,
    topic VARCHAR(100) NOT NULL,
    date_created VARCHAR(100) NOT NULL
);

-- Cheat Sheets Table
CREATE TABLE IF NOT EXISTS cheatsheets (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    topic VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    code TEXT NOT NULL
);
