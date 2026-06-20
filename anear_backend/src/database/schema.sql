-- ============================================================================
-- ANEAR Babysitter Backend - Database Schema
-- PostgreSQL Schema for Robot Monitoring, Activity Logging, and HRI Data
-- ============================================================================

-- ============================================================================
-- 1. USERS TABLE
-- Stores parent/caregiver account information and device tokens
-- ============================================================================
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  refresh_token TEXT,
  fcm_push_token VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index on email for fast login lookups
CREATE INDEX idx_users_email ON users(email);

-- ============================================================================
-- 2. ROBOTS TABLE
-- Stores robot device information and connection status
-- ============================================================================
CREATE TABLE IF NOT EXISTS robots (
  robot_id VARCHAR(50) PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE
);

-- Index on user_id for fast robot lookups by owner
CREATE INDEX idx_robots_user_id ON robots(user_id);

-- ============================================================================
-- 3. ACTIVITY_LOGS TABLE
-- Stores danger alerts, system warnings, and activity logs
-- Includes image snapshots from YOLO detection
-- ============================================================================
CREATE TABLE IF NOT EXISTS activity_logs (
  id SERIAL PRIMARY KEY,
  robot_id VARCHAR(50) NOT NULL REFERENCES robots(robot_id) ON DELETE CASCADE,
  log_type VARCHAR(50) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index on robot_id for fast activity retrieval per robot
CREATE INDEX idx_activity_logs_robot_id ON activity_logs(robot_id);

-- Index on log_type for filtering by alert type
CREATE INDEX idx_activity_logs_log_type ON activity_logs(log_type);

-- Index on created_at for chronological queries and mobile app sync
CREATE INDEX idx_activity_logs_created_at ON activity_logs(created_at DESC);

-- ============================================================================
-- 4. CHAT_RECORDS TABLE
-- Stores Human-Robot Interaction (HRI) conversation data
-- ============================================================================
CREATE TABLE IF NOT EXISTS chat_records (
  id SERIAL PRIMARY KEY,
  robot_id VARCHAR(50) NOT NULL REFERENCES robots(robot_id) ON DELETE CASCADE,
  speaker VARCHAR(20) NOT NULL,
  message_text TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index on robot_id for retrieving conversation history
CREATE INDEX idx_chat_records_robot_id ON chat_records(robot_id);

-- Index on created_at for chronological message ordering
CREATE INDEX idx_chat_records_created_at ON chat_records(created_at DESC);

-- Composite index for common queries: robot_id + created_at
CREATE INDEX idx_chat_records_robot_created ON chat_records(robot_id, created_at DESC);

-- ============================================================================
-- 5. DANGER_ZONES TABLE
-- Stores hybrid navigation danger zones with dynamic polygon coordinates
-- ============================================================================
CREATE TABLE IF NOT EXISTS danger_zones (
  id SERIAL PRIMARY KEY,
  robot_id VARCHAR(50) NOT NULL REFERENCES robots(robot_id) ON DELETE CASCADE,
  zone_name VARCHAR(100),
  coordinates JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Trigger to automatically update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_danger_zones_updated_at
BEFORE UPDATE ON danger_zones
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Index on robot_id for zone lookups by robot
CREATE INDEX idx_danger_zones_robot_id ON danger_zones(robot_id);

-- Index on JSONB coordinates for spatial queries (if using PostGIS-like operations)
CREATE INDEX idx_danger_zones_coordinates ON danger_zones USING GIN (coordinates);

-- ============================================================================
-- END OF SCHEMA
-- ============================================================================
-- Notes:
-- - All foreign keys use ON DELETE CASCADE for data integrity
-- - Performance indexes prioritize:
--   * Foreign key lookups (user_id, robot_id)
--   * High-frequency query columns (log_type, created_at)
--   * Composite indexes for common multi-column queries
-- - JSONB coordinates support flexible polygon/bounding box storage
-- - Timestamps use CURRENT_TIMESTAMP for automatic recording
-- ============================================================================
