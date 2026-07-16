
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

CREATE TABLE IF NOT EXISTS robots (
  robot_id VARCHAR(50) PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE
);

-- Index on user_id for fast robot lookups by owner
CREATE INDEX idx_robots_user_id ON robots(user_id);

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
