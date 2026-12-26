-- Phỏm (Tá lả) · MySQL 8.4 · Aiven
-- Chạy trên cùng máy chủ với boardspace.wallets (001_platform.sql).
-- Chỉ tạo cấu trúc phom. Không thay đổi số dư, không cần sam_loc.
-- Phòng và bài đang chơi nằm trong RAM. Ghi lịch sử khi quyết toán ván tính xu.
CREATE DATABASE IF NOT EXISTS phom CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE phom;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS rooms (
  room_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  room_code CHAR(8) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  stake INT UNSIGNED NOT NULL,
  listed BOOLEAN NOT NULL DEFAULT TRUE,
  enable_u_khan BOOLEAN NOT NULL DEFAULT TRUE,
  enable_den_chot BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX room_lookup (room_code,created_at),
  CHECK (stake BETWEEN 10 AND 50000)
) ENGINE=InnoDB;

-- Một UUID cho mỗi lần chia bài. Biên nhận, điểm, các khoản chuyển và
-- thay đổi boardspace.wallets phải cùng một giao dịch InnoDB.
CREATE TABLE IF NOT EXISTS settlements (
  hand_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  room_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  dealer_seat TINYINT UNSIGNED NOT NULL,
  winner_seat TINYINT UNSIGNED NOT NULL,
  reason ENUM('points','u','tron','khan','gui') NOT NULL,
  den_seat TINYINT UNSIGNED NULL,
  den_reason ENUM('three','chot') NULL,
  summary JSON NOT NULL,
  settled_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX room_history (room_id,settled_at),
  FOREIGN KEY (room_id) REFERENCES rooms(room_id),
  CHECK (dealer_seat<4 AND winner_seat<4),
  CHECK ((den_seat IS NULL) = (den_reason IS NULL)),
  CHECK (den_seat IS NULL OR (den_seat<4 AND den_seat<>winner_seat AND reason IN ('u','tron','gui'))),
  CHECK (JSON_TYPE(summary)='OBJECT')
) ENGINE=InnoDB;

-- Từ 2 đến 4 người, ghế 0..3. Máy không có ví. Không xếp hạng các nhà thua khi có Ù.
CREATE TABLE IF NOT EXISTS hand_players (
  hand_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  seat_no TINYINT UNSIGNED NOT NULL,
  player_id BIGINT UNSIGNED NULL,
  is_bot BOOLEAN NOT NULL,
  display_name VARCHAR(80) NOT NULL,
  placement TINYINT UNSIGNED NULL,
  deadwood_points SMALLINT UNSIGNED NULL,
  is_mom BOOLEAN NULL,
  coin_delta BIGINT NOT NULL,
  details JSON NOT NULL,
  PRIMARY KEY (hand_id,seat_no),
  UNIQUE (hand_id,player_id),
  INDEX player_history (player_id,hand_id),
  FOREIGN KEY (hand_id) REFERENCES settlements(hand_id),
  FOREIGN KEY (player_id) REFERENCES boardspace.wallets(player_id),
  CHECK (seat_no < 4),
  CHECK ((is_bot=1 AND player_id IS NULL) OR (is_bot=0 AND player_id IS NOT NULL)),
  CHECK (placement BETWEEN 1 AND 4),
  CHECK (JSON_TYPE(details)='OBJECT')
) ENGINE=InnoDB;

-- Ăn thường lần lượt x1, x2, x3. Ăn chốt x4.
-- Nhì, ba, tư trả x1, x2, x3. Móm trả x5 thay thứ hạng.
-- Ù thường, khan, gửi x5. Ù tròn x10. Đền theo số đối thủ, tối đa x15 hoặc x30.
CREATE TABLE IF NOT EXISTS transfers (
  hand_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  seq TINYINT UNSIGNED NOT NULL,
  from_seat TINYINT UNSIGNED NOT NULL,
  to_seat TINYINT UNSIGNED NOT NULL,
  reason ENUM('eat','chot','rank','mom','u','tron','khan','gui','den') NOT NULL,
  multiplier TINYINT UNSIGNED NOT NULL,
  amount BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (hand_id,seq),
  FOREIGN KEY (hand_id,from_seat) REFERENCES hand_players(hand_id,seat_no),
  FOREIGN KEY (hand_id,to_seat) REFERENCES hand_players(hand_id,seat_no),
  CHECK (from_seat<>to_seat),
  CHECK (multiplier BETWEEN 1 AND 30)
) ENGINE=InnoDB;

-- Kết quả mong đợi là 4 bảng và 1 ví chung.
SELECT COUNT(*) AS phom_tables,
  (SELECT COUNT(*) FROM information_schema.tables
   WHERE table_schema='boardspace' AND table_name='wallets') AS shared_wallet
FROM information_schema.tables
WHERE table_schema='phom' AND table_name IN ('rooms','settlements','hand_players','transfers');
