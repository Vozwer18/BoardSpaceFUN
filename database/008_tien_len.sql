-- Tiến lên miền Nam · run after 001_platform.sql on the shared MySQL instance.
CREATE DATABASE IF NOT EXISTS tien_len CHARACTER SET utf8mb4;
USE tien_len;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS settlements (
  hand_id CHAR(36) CHARACTER SET ascii PRIMARY KEY,
  summary JSON NOT NULL,
  settled_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX by_time (settled_at)
) ENGINE=InnoDB;

INSERT IGNORE INTO boardspace.games(slug,title_vi,title_en,availability)
VALUES ('tien-len-mien-nam','Tiến lên miền Nam','Southern Tiến Lên','live');
INSERT IGNORE INTO boardspace.game_versions(game_id,version_no,default_settings)
SELECT game_id,1,JSON_OBJECT('count',4,'stake',50,'dutBa',false)
FROM boardspace.games WHERE slug='tien-len-mien-nam';
