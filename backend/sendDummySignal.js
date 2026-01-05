require("dotenv").config();
const axios = require("axios");
const db = require("./db");

async function sendTelegram(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHANNEL_ID;

  if (!token) throw new Error("Missing TELEGRAM_BOT_TOKEN in .env");
  if (!chatId) throw new Error("Missing TELEGRAM_CHANNEL_ID in .env (should look like @yourchannel)");

  const url = `https://api.telegram.org/bot${token}/sendMessage`;

  await axios.post(url, {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
  });
}

(async () => {
  try {
    // Store a dummy BUY signal in DB
    const sig = await db.query(
      `INSERT INTO signals
       (symbol, timeframe, action, entry_min, entry_max, stop, targets, reason, validity_mins)
       VALUES ($1,'4H','BUY',$2,$3,$4,$5,$6,120)
       RETURNING *`,
      [
        "SOLUSDT",
        98.0,
        99.2,
        94.8,
        JSON.stringify([103, 108]),
        "4H uptrend + support + volume confirmation",
      ]
    );

    const s = sig.rows[0];
    const targets = Array.isArray(s.targets) ? s.targets : s.targets; // pg returns JSON as object/array

    const msg =
`🟢 <b>BUY SIGNAL (Spot)</b>
Time: ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST
Pair: ${s.symbol}
Entry zone: ${s.entry_min} – ${s.entry_max}
Stop: ${s.stop}
Targets: ${(targets || []).join(" / ")}
Valid for: 2 hours

Why: ${s.reason}`;

    await sendTelegram(msg);
    console.log("✅ Signal stored + sent. Signal ID:", s.id);
    process.exit(0);
  } catch (e) {
    console.error("❌ Error:", e.response?.data || e.message);
    process.exit(1);
  }
})();
