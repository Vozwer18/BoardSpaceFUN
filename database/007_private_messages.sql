-- Run once on an existing BoardSpaceFUN installation after 001_platform.sql.
CREATE TABLE IF NOT EXISTS boardspace.private_messages (
  message_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  lo BIGINT UNSIGNED NOT NULL,
  hi BIGINT UNSIGNED NOT NULL,
  sender BIGINT UNSIGNED NOT NULL,
  body VARCHAR(500) NOT NULL,
  sent_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  seen BOOLEAN NOT NULL DEFAULT FALSE,
  CHECK (sender IN (lo, hi)),
  FOREIGN KEY (lo, hi) REFERENCES boardspace.friendships(lo, hi) ON DELETE CASCADE,
  INDEX thread (lo, hi, message_id),
  INDEX expiry (sent_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
