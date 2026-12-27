// Only this administrative command can run multiple statements. The SQL input
// comes exclusively from the checked-in schema files.
const { createConnection } = require("mysql2/promise");
const { readFile } = require("node:fs/promises");
const path = require("node:path");
const { mysqlOptions } = require("./accounts.cjs");
async function setup() {
  if (!process.env.MYSQL_URL)
    throw Object.assign(new Error(), { code: "MYSQL_URL_REQUIRED" });
  const render = process.argv.includes("--render");
  const initialize = !render || process.env.MYSQL_SETUP === "true";
  const options = mysqlOptions(process.env.MYSQL_URL);
  if (initialize) delete options.database;
  const db = await createConnection({
    ...options,
    multipleStatements: initialize,
  });
  try {
    if (initialize) {
      for (const file of [
        "001_platform.sql",
        "002_city_fortune.sql",
        "003_sam_loc.sql",
        "004_phom.sql",
        "005_daily_login.sql",
        "006_magic_prices.sql",
        "007_private_messages.sql",
        "008_tien_len.sql",
      ]) {
        await db.query(
          await readFile(path.join(__dirname, "database", file), "utf8"),
        );
        console.log("Applied", file);
      }
      // Render Free can sleep. Let MySQL keep purging if the host allows events.
      const [[scheduler]] = await db.query("SELECT @@event_scheduler AS enabled");
      if (scheduler.enabled === "ON") {
        try {
          await db.query(
            await readFile(
              path.join(__dirname, "database", "private_message_cleanup.sql"),
              "utf8",
            ),
          );
        } catch (error) {
          if (![1044, 1142, 1227].includes(error.errno)) throw error;
          console.warn("EVENT privilege unavailable. Using app cleanup.");
        }
      }
    }
    await db.query("SELECT message_id FROM boardspace.private_messages LIMIT 0");
    await db.query("SELECT balance FROM boardspace.wallets LIMIT 0");
    await db.query("SELECT reward_day FROM boardspace.daily_login_rewards LIMIT 0");
    await db.query("SELECT expires_utc FROM boardspace.gift_codes LIMIT 0");
    await db.query("SELECT hand_id FROM sam_loc.settlements LIMIT 0");
    await db.query("SELECT hand_id FROM phom.settlements LIMIT 0");
    await db.query("SELECT hand_id FROM tien_len.settlements LIMIT 0");
    console.log("MySQL schema ready");
  } finally {
    await db.end();
  }
}
setup().catch((error) => {
  console.error("MySQL setup failed", error.code || error.name);
  process.exitCode = 1;
});
