-- Run after 001_platform.sql.
CREATE DATABASE IF NOT EXISTS sam_loc CHARACTER SET utf8mb4;
USE sam_loc;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS matches (
  match_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  rules JSON NOT NULL,
  FOREIGN KEY (match_id) REFERENCES boardspace.matches(match_id),
  CHECK (JSON_TYPE(rules)='OBJECT')
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS rounds (
  match_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  round_no INT UNSIGNED NOT NULL,
  started_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  ended_at TIMESTAMP(3) NULL,
  winner_seat SMALLINT UNSIGNED NULL,
  end_reason VARCHAR(48) NULL,
  PRIMARY KEY (match_id,round_no),
  FOREIGN KEY (match_id) REFERENCES matches(match_id),
  FOREIGN KEY (match_id,winner_seat) REFERENCES boardspace.match_players(match_id,seat_no),
  CHECK (round_no>0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS round_scores (
  match_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  round_no INT UNSIGNED NOT NULL,
  seat_no SMALLINT UNSIGNED NOT NULL,
  cards_left TINYINT UNSIGNED NOT NULL,
  declared_sam BOOLEAN NOT NULL DEFAULT FALSE,
  score_delta BIGINT NOT NULL,
  details JSON NULL,
  PRIMARY KEY (match_id,round_no,seat_no),
  FOREIGN KEY (match_id,round_no) REFERENCES rounds(match_id,round_no),
  FOREIGN KEY (match_id,seat_no) REFERENCES boardspace.match_players(match_id,seat_no)
) ENGINE=InnoDB;

UPDATE boardspace.games SET availability='beta' WHERE slug='sam-loc' AND availability='coming_soon';
INSERT IGNORE INTO boardspace.game_versions(game_id,version_no,default_settings)
 SELECT game_id,1,JSON_OBJECT('count',4,'stake',10) FROM boardspace.games WHERE slug='sam-loc';

-- An immutable receipt, committed atomically with all wallet movements.
CREATE TABLE IF NOT EXISTS settlements (
 hand_id CHAR(36) CHARACTER SET ascii PRIMARY KEY,
 summary JSON NOT NULL,
 settled_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB;
