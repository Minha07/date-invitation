const express = require("express");
const path = require("path");

const app = express();
app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/submit", async (req, res) => {
  try {
    const { date, activities, ownIdea, note } = req.body || {};
    if (!date || !Array.isArray(activities) || activities.length === 0) {
      return res.status(400).json({ ok: false, error: "Выбери дату и хотя бы один вариант досуга." });
    }

    const token = process.env.BOT_TOKEN;
    const chatId = process.env.CHAT_ID;
    if (!token || !chatId) {
      console.error("Missing BOT_TOKEN or CHAT_ID environment variable.");
      return res.status(500).json({ ok: false, error: "Уведомления пока не настроены." });
    }

    const safe = (value) => String(value || "").trim().slice(0, 1000);
    const message = [
      "💌 Новое приглашение принято!",
      "",
      `📅 Дата: ${safe(date)}`,
      `✨ Что выбрала: ${activities.map(safe).join(", ")}`,
      ownIdea ? `💡 Её идея: ${safe(ownIdea)}` : "",
      note ? `📝 Пожелания: ${safe(note)}` : ""
    ].filter(Boolean).join("\n");

    const tgResponse = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: message })
    });

    const result = await tgResponse.json();
    if (!tgResponse.ok || !result.ok) {
      console.error("Telegram API error:", result);
      return res.status(502).json({ ok: false, error: "Не удалось отправить уведомление в Telegram." });
    }

    res.json({ ok: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, error: "Произошла ошибка. Попробуй ещё раз." });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Invitation site listening on ${port}`));
