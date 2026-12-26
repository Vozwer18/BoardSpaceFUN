-- MySQL 8.4. Run 001, 002 and 003 on the same server.
CREATE DATABASE IF NOT EXISTS boardspace CHARACTER SET utf8mb4;
USE boardspace;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS games (
  game_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
  title_vi VARCHAR(120) NOT NULL,
  title_en VARCHAR(120) NOT NULL,
  availability ENUM('coming_soon','beta','live','archived') NOT NULL DEFAULT 'coming_soon'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Publish a new version when the rules or configuration format changes.
CREATE TABLE IF NOT EXISTS game_versions (
  game_id INT UNSIGNED NOT NULL,
  version_no INT UNSIGNED NOT NULL,
  default_settings JSON NOT NULL,
  PRIMARY KEY (game_id, version_no),
  FOREIGN KEY (game_id) REFERENCES games(game_id),
  CHECK (version_no > 0 AND JSON_TYPE(default_settings) = 'OBJECT')
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS players (
  player_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  display_name VARCHAR(80) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- A guest can play without an account. Accounts are shared across games.
CREATE TABLE IF NOT EXISTS accounts (
  player_id BIGINT UNSIGNED PRIMARY KEY,
  username VARCHAR(16) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL UNIQUE,
  password_salt BINARY(16) NOT NULL,
  password_hash BINARY(64) NOT NULL,
  avatar TINYINT NOT NULL DEFAULT -1,
  CHECK (avatar BETWEEN -1 AND 15),
  FOREIGN KEY (player_id) REFERENCES players(player_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS account_sessions (
  token_hash BINARY(32) PRIMARY KEY,
  player_id BIGINT UNSIGNED NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  INDEX (expires_at),
  FOREIGN KEY (player_id) REFERENCES accounts(player_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS rooms (
  room_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  invite_code VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin UNIQUE,
  game_id INT UNSIGNED NOT NULL,
  version_no INT UNSIGNED NOT NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  closed_at TIMESTAMP(3) NULL,
  UNIQUE (room_id, game_id, version_no),
  FOREIGN KEY (game_id, version_no) REFERENCES game_versions(game_id, version_no),
  CHECK (closed_at IS NULL OR invite_code IS NULL)
) ENGINE=InnoDB;

-- Copy effective settings at match start so later lobby edits do not rewrite history.
CREATE TABLE IF NOT EXISTS matches (
  match_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  room_id BIGINT UNSIGNED NOT NULL,
  game_id INT UNSIGNED NOT NULL,
  version_no INT UNSIGNED NOT NULL,
  settings JSON NOT NULL,
  started_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  ended_at TIMESTAMP(3) NULL,
  end_reason VARCHAR(64) NULL,
  INDEX (game_id, started_at),
  FOREIGN KEY (room_id, game_id, version_no) REFERENCES rooms(room_id, game_id, version_no),
  CHECK (JSON_TYPE(settings) = 'OBJECT'),
  CHECK ((ended_at IS NULL AND end_reason IS NULL) OR
         (ended_at >= started_at AND ended_at IS NOT NULL AND end_reason IS NOT NULL))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS match_players (
  match_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  seat_no SMALLINT UNSIGNED NOT NULL,
  player_id BIGINT UNSIGNED NULL,
  is_bot BOOLEAN NOT NULL DEFAULT FALSE,
  name_at_start VARCHAR(80) NOT NULL,
  team_no SMALLINT UNSIGNED NULL,
  placement SMALLINT UNSIGNED NULL,
  outcome ENUM('win','loss','draw') NULL,
  result_details JSON NULL,
  PRIMARY KEY (match_id, seat_no),
  UNIQUE (player_id, match_id),
  FOREIGN KEY (match_id) REFERENCES matches(match_id),
  FOREIGN KEY (player_id) REFERENCES players(player_id),
  CHECK ((is_bot = 1 AND player_id IS NULL) OR (is_bot = 0 AND player_id IS NOT NULL)),
  CHECK (placement IS NULL OR placement > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO games (slug,title_vi,title_en,availability) VALUES
 ('city-fortune','Cờ tỷ phú','City Fortune','beta'),
 ('sam-loc','Sâm lốc','Sam Loc','coming_soon'),
 ('chess','Cờ vua','Chess','coming_soon');
INSERT IGNORE INTO game_versions (game_id,version_no,default_settings)
 SELECT game_id,1,JSON_OBJECT('count',4,'map',0,'teamSize',1,'minutes',30,'cash',5000,
 'bonus',500,'festivalCount',3,'wins',JSON_OBJECT('line',TRUE,'triple',TRUE,'resort',TRUE))
 FROM games WHERE slug='city-fortune';

-- Virtual coins only. A wallet is created once per account.
CREATE TABLE IF NOT EXISTS wallets (
 player_id BIGINT UNSIGNED PRIMARY KEY,
 balance BIGINT UNSIGNED NOT NULL DEFAULT 5000,
 FOREIGN KEY (player_id) REFERENCES accounts(player_id) ON DELETE CASCADE
) ENGINE=InnoDB;
INSERT IGNORE INTO wallets(player_id) SELECT player_id FROM accounts;

CREATE TABLE IF NOT EXISTS gift_codes (
 code VARCHAR(32) CHARACTER SET ascii PRIMARY KEY,
 amount INT UNSIGNED NOT NULL,
 per_account INT UNSIGNED NULL,
 total_limit INT UNSIGNED NULL,
 redeemed BIGINT UNSIGNED NOT NULL DEFAULT 0,
 expires_utc DATETIME NULL,
 active BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

-- Do not recreate a code deleted by the administrator on the next migration.
CREATE TABLE IF NOT EXISTS gift_batches (
 batch_id VARCHAR(32) PRIMARY KEY
) ENGINE=InnoDB;
START TRANSACTION;
INSERT IGNORE INTO gift_batches VALUES ('sam-2026');
SET @new_batch = ROW_COUNT();
-- The end time is exclusive, Vietnam is UTC+7.
INSERT IGNORE INTO gift_codes(code,amount,per_account,total_limit,expires_utc)
 SELECT 'TESTCODEBYQUYNHDAYNAY8888',1000000,NULL,NULL,NULL WHERE @new_batch=1
 UNION ALL SELECT '1MFREEGIFT',1000000,2,20,'2026-12-28 17:00:00' WHERE @new_batch=1
 UNION ALL SELECT '2MFREEGIFT',2000000,2,20,'2026-12-28 17:00:00' WHERE @new_batch=1;
INSERT IGNORE INTO gift_batches VALUES ('chonxinchao-v1');
SET @new_batch = ROW_COUNT();
INSERT IGNORE INTO gift_codes(code,amount,per_account,total_limit,expires_utc)
 SELECT 'CHONXINCHAO',5000000,1,50,NULL WHERE @new_batch=1;
COMMIT;

CREATE TABLE IF NOT EXISTS gift_claims (
 claim_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 code VARCHAR(32) CHARACTER SET ascii NOT NULL,
 player_id BIGINT UNSIGNED NOT NULL,
 amount INT UNSIGNED NOT NULL,
 claimed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 INDEX(code,player_id),
 FOREIGN KEY(player_id) REFERENCES wallets(player_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS friendships (
 lo BIGINT UNSIGNED NOT NULL,
 hi BIGINT UNSIGNED NOT NULL,
 requester BIGINT UNSIGNED NOT NULL,
 accepted BOOLEAN NOT NULL DEFAULT FALSE,
 PRIMARY KEY(lo,hi),
 FOREIGN KEY(lo) REFERENCES accounts(player_id) ON DELETE CASCADE,
 FOREIGN KEY(hi) REFERENCES accounts(player_id) ON DELETE CASCADE
) ENGINE=InnoDB;
