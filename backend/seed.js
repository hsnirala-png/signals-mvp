require("dotenv").config();
const db = require("./db");

(async () => {
  try {
    // 1) Create a test user (safe to re-run)
    const userRes = await db.query(
      `INSERT INTO users (email, telegram_enabled)
       VALUES ($1, true)
       ON CONFLICT (email) DO UPDATE SET telegram_enabled = true
       RETURNING id`,
      ["test@signals.local"]
    );

    const userId = userRes.rows[0].id;

    // 2) Pick Pro plan
    const planRes = await db.query(`SELECT id FROM plans WHERE code='pro'`);
    if (planRes.rowCount === 0) throw new Error("Plan 'pro' not found in plans table.");
    const planId = planRes.rows[0].id;

    // 3) Ensure user has one active subscription (safe to re-run)
    await db.query(
      `INSERT INTO subscriptions (user_id, plan_id, status)
       VALUES ($1, $2, 'active')
       ON CONFLICT DO NOTHING`,
      [userId, planId]
    );

    console.log("Seed completed. User ID:", userId);
    process.exit(0);
  } catch (e) {
    console.error("Seed error:", e.message);
    process.exit(1);
  }
})();
