USE boardspace;
-- One login credit per account and calendar date (UTC+7).
CREATE TABLE IF NOT EXISTS daily_login_rewards (
 player_id BIGINT UNSIGNED NOT NULL,
 reward_day DATE NOT NULL,
 amount INT UNSIGNED NOT NULL,
 PRIMARY KEY (player_id, reward_day),
 FOREIGN KEY (player_id) REFERENCES wallets(player_id) ON DELETE CASCADE
) ENGINE=InnoDB;
