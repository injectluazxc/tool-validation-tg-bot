import TelegramBot from "node-telegram-bot-api";
import { execFile } from "child_process";
import path from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";


const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);


const TOKEN = "ENTER BOT TOKEN";
const bot = new TelegramBot(TOKEN, { polling: true });


const exePath = path.join(__dirname, "chatgpt validation.exe");


const databases = [
  [{ text: "ALL", callback_data: "ALL" }],
  [{ text: "TG", callback_data: "TG" }],
  [{ text: "VK", callback_data: "VK" }],
  [{ text: "NUMBER", callback_data: "NUMBER" }],
];


bot.onText(/\/start/, (msg) => {
  bot.sendMessage(msg.chat.id, "🔹 Выберите базу данных:", {
    reply_markup: { inline_keyboard: databases },
  });
});


bot.on("callback_query", (query) => {
  const chatId = query.message?.chat?.id;
  const selected = query.data;

  if (!["ALL", "TG", "VK", "NUMBER"].includes(selected)) {
    bot.sendMessage(chatId, "❌ Неверный выбор базы данных.");
    return;
  }

  bot.sendMessage(chatId, `✅ Вы выбрали: ${selected}\nТеперь введите запрос:`);

  // --- ждём текст от пользователя ---
  bot.once("message", (msg) => {
    const inputText = msg.text?.trim();
    if (!inputText) {
      bot.sendMessage(chatId, "⚠️ Пустой запрос. Попробуйте снова.");
      return;
    }

    bot.sendMessage(chatId, "🔎 Идёт поиск, подождите...");

    try {
      
      execFile(exePath, [selected, inputText], { timeout: 30000 }, (error, stdout, stderr) => {
        if (error) {
          bot.sendMessage(chatId, "⚠️ Ошибка при запуске программы (возможно неверные аргументы).");
          console.error("Ошибка execFile:", error);
          return;
        }

        if (stderr) console.warn("stderr:", stderr);

        const output = stdout?.trim();
        if (!output) {
          bot.sendMessage(chatId, "📭 Результатов не найдено или программа ничего не вернула.");
        } else {
          bot.sendMessage(chatId, `📄 Результат:\n${output.substring(0, 4000)}`);
        }
      });
    } catch (err) {
      bot.sendMessage(chatId, "⚠️ Произошла ошибка при выполнении запроса.");
      console.error("catch error:", err);
    }
  });
});


process.on("uncaughtException", (err) => {
  console.error("⚠️ Необработанная ошибка:", err);
});
process.on("unhandledRejection", (err) => {
  console.error("⚠️ Необработанное отклонение промиса:", err);
});
