const { createHash } = require("node:crypto");

const idleSeconds = 30 * 60;
const validSession = "s.token_hash=? AND s.expires_at>NOW()";
const remainingMs = "TIMESTAMPDIFF(MICROSECOND,NOW(6),s.expires_at) DIV 1000";
function sessionToken(req) {
  return req.headers.cookie?.match(
    /(?:^|;\s*)bsf_session=([a-f0-9]{64})(?:;|$)/,
  )?.[1];
}
// Separate the old seven-day tokens permanently, even in their last 30 minutes.
const digest = (token) =>
  createHash("sha256").update("idle-v1:").update(token).digest();
module.exports = {
  idleSeconds,
  validSession,
  remainingMs,
  sessionToken,
  digest,
};
