-- Optional for hosts that suspend the app. Requires EVENT and event_scheduler=ON.
CREATE EVENT IF NOT EXISTS boardspace.expire_private_messages
  ON SCHEDULE EVERY 1 MINUTE
  DO DELETE FROM boardspace.private_messages
     WHERE sent_at <= CURRENT_TIMESTAMP(3) - INTERVAL 72 HOUR;
