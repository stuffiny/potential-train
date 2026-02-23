import express from "express";
import { createServer as createViteServer } from "vite";
import { Telegraf, Markup } from "telegraf";
import dotenv from "dotenv";
import Database from "better-sqlite3";
import path from "path";
import multer from 'multer';


dotenv.config();

const db = new Database("database.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    username TEXT,
    first_name TEXT,
    wallet_address TEXT,
    balance REAL DEFAULT 0,
    sales_volume REAL DEFAULT 0,
    purchase_volume REAL DEFAULT 0,
    total_deals INTEGER DEFAULT 0,
    rating REAL DEFAULT 0,
    is_banned INTEGER DEFAULT 0,
    referrer_id INTEGER
  );

  CREATE TABLE IF NOT EXISTS board_ads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    content TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS deals (
    id TEXT PRIMARY KEY,
    seller_id INTEGER,
    buyer_id INTEGER,
    name TEXT,
    type TEXT,
    amount REAL,
    fee_payer TEXT,
    extra_info TEXT,
    status TEXT DEFAULT 'created',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME
  );



  CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    title TEXT,
    description TEXT,
    file_id TEXT,
    file_type TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS ads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    content TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

const token = process.env.TELEGRAM_BOT_TOKEN || "8710801660:AAEY7tmpAY5uKQVwBP1Juxsx7CWMBRT1zhI";
const appUrl = "https://ais-pre-2n6sgpwmn4a3qdiz2kxdcv-225343980533.europe-west2.run.app";
const ADMIN_IDS = process.env.ADMIN_TELEGRAM_ID ? process.env.ADMIN_TELEGRAM_ID.split(',').map(Number) : [7380616001]; // Admin IDs from env, fallback to default

let botInfo: any = null;

const userStates = new Map<number, { action: string; targetUserId?: number }>();

async function startServer() {
  const app = express();
  app.use(express.json());
  const PORT = 3000;

  // Telegram Bot Setup
  const bot = new Telegraf(token);
  
  bot.telegram.getMe().then(info => {
    botInfo = info;
    console.log(`Bot started as @${info.username}`);
  });

  const isAdmin = (userId: number) => ADMIN_IDS.includes(userId);

  bot.start(async (ctx) => {
    const user = ctx.from;
    let referrerId: number | null = null;
    if (ctx.startPayload && ctx.startPayload.startsWith('ref-')) {
      referrerId = parseInt(ctx.startPayload.replace('ref-', ''));
    }

    const existingUser = db.prepare("SELECT id FROM users WHERE id = ?").get(user.id);
    if (!existingUser) {
      db.prepare("INSERT INTO users (id, username, first_name, referrer_id) VALUES (?, ?, ?, ?)").run(user.id, user.username, user.first_name, referrerId);
      if (referrerId) {
        try {
          await ctx.telegram.sendMessage(referrerId, `🎉 Новый реферал! Пользователь @${user.username || user.first_name} присоединился по вашей ссылке.`);
        } catch (e) {
          console.error(`Failed to notify referrer ${referrerId}:`, e);
        }
      }
    } else if (referrerId && !db.prepare("SELECT referrer_id FROM users WHERE id = ?").get(user.id)?.referrer_id) {
      // If user exists but referrer_id is not set, set it
      db.prepare("UPDATE users SET referrer_id = ? WHERE id = ?").run(referrerId, user.id);
      if (referrerId) {
        try {
          await ctx.telegram.sendMessage(referrerId, `🎉 Новый реферал! Пользователь @${user.username || user.first_name} присоединился по вашей ссылке.`);
        } catch (e) {
          console.error(`Failed to notify referrer ${referrerId}:`, e);
        }
      }
    }
    
    const message = `Добро пожаловать в Trust Guarant! 🎁`;
    ctx.reply(
      message,
      Markup.inlineKeyboard([
        [Markup.button.webApp("🚀 Открыть приложение", appUrl)],
      ])
    );
  });

  bot.action('my_profile', (ctx) => {
    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(ctx.from.id) as any;
    if (!user) return ctx.answerCbQuery("Пользователь не найден.");

    const message = `<b>👤 Ваш профиль</b>\n\n` +
      `<b>ID:</b> <code>${user.id}</code>\n` +
      `<b>Баланс:</b> ${user.balance} TON\n` +
      `<b>Рейтинг:</b> ${user.rating}\n` +
      `<b>Всего сделок:</b> ${user.total_deals}`;

    ctx.replyWithHTML(message, { disable_web_page_preview: true });
    ctx.answerCbQuery();
  });

  bot.action('rules', (ctx) => {
    const rules = `<b>📜 Правила сервиса</b>\n\n` +
      `1. Запрещено мошенничество.\n` +
      `2. Запрещена продажа запрещенных товаров.\n` +
      `3. Оскорбления в сторону администрации или пользователей запрещены.`;
    ctx.replyWithHTML(rules);
    ctx.answerCbQuery();
  });

  bot.action('support', (ctx) => {
    ctx.reply("✉️ Для связи с поддержкой, напишите @username");
    ctx.answerCbQuery();
  });

  bot.command('app', (ctx) => {
    ctx.reply("Запустить Trust Guarant:", Markup.inlineKeyboard([
      [Markup.button.webApp("Открыть", appUrl)]
    ]));
  });

  bot.command('db', (ctx) => {
    if (!isAdmin(ctx.from.id)) return;
    ctx.replyWithDocument({ source: 'database.db' });
  });

  bot.command('ban', (ctx) => {
    if (!isAdmin(ctx.from.id)) return;
    const userId = parseInt(ctx.message.text.split(' ')[1]);
    if (!userId) return ctx.reply("Использование: /ban USER_ID");
    db.prepare("UPDATE users SET is_banned = 1 WHERE id = ?").run(userId);
    ctx.reply(`Пользователь ${userId} забанен.`);
  });

  bot.command('unban', (ctx) => {
    if (!isAdmin(ctx.from.id)) return;
    const userId = parseInt(ctx.message.text.split(' ')[1]);
    if (!userId) return ctx.reply("Использование: /unban USER_ID");
    db.prepare("UPDATE users SET is_banned = 0 WHERE id = ?").run(userId);
    ctx.reply(`Пользователь ${userId} разбанен.`);
  });

  bot.command('wallet', (ctx) => {
    ctx.reply("Чтобы настроить кошелек, откройте приложение:", Markup.inlineKeyboard([
      [Markup.button.webApp("Настроить кошелек", appUrl)]
    ]));
  });

  bot.command('create', (ctx) => {
    ctx.reply("Создать новую сделку:", Markup.inlineKeyboard([
      [Markup.button.webApp("Создать сделку", appUrl)]
    ]));
  });

  bot.command('shop', (ctx) => {
    const message = `<b><blockquote>Пополнить баланс</blockquote></b>\n\nСколько TON вы хотите приобрести?`;
    ctx.replyWithHTML(
      message,
      Markup.inlineKeyboard([
        [Markup.button.callback("10 TON", "buy_10"), Markup.button.callback("20 TON", "buy_20")],
        [Markup.button.callback("30 TON", "buy_30"), Markup.button.callback("40 TON", "buy_40")],
        [Markup.button.callback("50 TON", "buy_50"), Markup.button.callback("100 TON", "buy_100")],
        [Markup.button.callback("200 TON", "buy_200"), Markup.button.callback("Свое число", "buy_custom")]
      ])
    );
  });

  // Admin Commands
  bot.command('admin', (ctx) => {
    if (!isAdmin(ctx.from.id)) return ctx.reply("У вас нет прав администратора.");
    
    const stats = db.prepare(`
      SELECT 
        (SELECT COUNT(*) FROM users) as total_users,
        (SELECT COUNT(*) FROM deals) as total_deals,
        (SELECT SUM(amount) FROM deals WHERE status = 'completed') as total_volume
      FROM users LIMIT 1
    `).get() as any;

    const message = `<b>Панель администратора</b>\n\n` +
      `Пользователей: ${stats.total_users}\n` +
      `Сделок: ${stats.total_deals}\n` +
      `Общий объем: ${stats.total_volume || 0} TON`;

    ctx.replyWithHTML(message, Markup.inlineKeyboard([
      [Markup.button.callback("Последние сделки", "admin_deals")],
      [Markup.button.callback("Последние юзеры", "admin_users")],
      [Markup.button.callback("Рассылка", "admin_broadcast")],
      [Markup.button.callback("Управление сделкой", "admin_manage_deal")],
      [Markup.button.callback("Управление юзером", "admin_manage_user")]
    ]));
  });

  bot.action('admin_manage_deal', (ctx) => {
    if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery("Нет прав");
    userStates.set(ctx.from.id, { action: 'wait_deal_id_manage' });
    ctx.reply("Введите ID сделки для управления:");
    ctx.answerCbQuery();
  });

  bot.action('admin_manage_user', (ctx) => {
    if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery("Нет прав");
    userStates.set(ctx.from.id, { action: 'wait_user_id_manage' });
    ctx.reply("Введите ID пользователя для управления:");
    ctx.answerCbQuery();
  });

  bot.action(/admin_user_ban_(.+)_(.+)/, (ctx) => {
    if (!isAdmin(ctx.from!.id)) return ctx.answerCbQuery("Нет прав");
    const action = ctx.match[1];
    const userId = parseInt(ctx.match[2]);
    const isBanned = action === 'ban' ? 1 : 0;
    db.prepare("UPDATE users SET is_banned = ? WHERE id = ?").run(isBanned, userId);
    ctx.reply(`Пользователь ${userId} ${isBanned ? 'забанен' : 'разбанен'}`);
    ctx.answerCbQuery();
  });

  bot.action(/admin_deal_status_(.+)_(.+)/, (ctx) => {
    if (!isAdmin(ctx.from!.id)) return ctx.answerCbQuery("Нет прав");
    const status = ctx.match[1];
    const dealId = ctx.match[2];
    db.prepare("UPDATE deals SET status = ? WHERE id = ?").run(status, dealId);
    ctx.reply(`Статус сделки ${dealId} изменен на ${status}`);
    ctx.answerCbQuery();
  });

  bot.action('admin_deals', (ctx) => {
    if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery("Нет прав");
    const deals = db.prepare("SELECT * FROM deals ORDER BY created_at DESC LIMIT 10").all() as any[];
    let message = "<b>Последние 10 сделок:</b>\n\n";
    deals.forEach(d => {
      message += `ID: <code>${d.id}</code> | ${d.amount} TON | ${d.status}\n`;
    });
    ctx.replyWithHTML(message);
    ctx.answerCbQuery();
  });

  bot.action('admin_users', (ctx) => {
    if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery("Нет прав");
    const users = db.prepare("SELECT * FROM users ORDER BY balance DESC LIMIT 20").all() as any[];
    let message = "<b>Топ 20 пользователей по балансу:</b>\n\n";
    users.forEach(u => {
      message += `ID: <code>${u.id}</code> | @${u.username || 'no_user'} | ${u.balance} TON\n`;
    });
    ctx.replyWithHTML(message);
    ctx.answerCbQuery();
  });

  bot.action('admin_broadcast', (ctx) => {
    if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery("Нет прав");
    userStates.set(ctx.from.id, { action: 'wait_broadcast' });
    ctx.reply("Введите сообщение для рассылки:");
    ctx.answerCbQuery();
  });

  bot.command('caronx', (ctx) => {
    if (!isAdmin(ctx.from.id)) return ctx.reply("У вас нет прав.");
    
    const args = ctx.message.text.split(' ');
    const targetId = args[1] ? parseInt(args[1]) : ctx.from.id;
    
    const message = `<b>Что накручиваем для ID: ${targetId}?</b>`;
    ctx.replyWithHTML(
      message,
      Markup.inlineKeyboard([
        [Markup.button.callback("Рейтинг", `boost_rating_${targetId}`), Markup.button.callback("Баланс", `boost_balance_${targetId}`)],
        [Markup.button.callback("Объем продаж", `boost_sales_${targetId}`), Markup.button.callback("Объем покупок", `boost_purchases_${targetId}`)],
        [Markup.button.callback("Всего сделок", `boost_deals_${targetId}`)]
      ])
    );
  });

  bot.action(/boost_(.+)_(.+)/, (ctx) => {
    if (!isAdmin(ctx.from!.id)) return ctx.answerCbQuery("Нет прав");
    const field = ctx.match[1];
    const targetId = parseInt(ctx.match[2]);
    userStates.set(ctx.from!.id, { action: `wait_value_${field}`, targetUserId: targetId });
    ctx.reply(`Введите число для накрутки (${field}) для пользователя ${targetId}:`);
    ctx.answerCbQuery();
  });

  const initiatePurchase = (ctx: any, amount: number) => {
    const rate = 103;
    const totalRub = amount * rate;
    const message = `Вы уверены, что хотите пополнить баланс на <b>${amount} TON</b> за <b>${totalRub} рублей</b>?`;
    
    const replyMarkup = Markup.inlineKeyboard([
      [Markup.button.callback(`✅ Подтвердить`, `confirm_buy_${amount}`)],
      [Markup.button.callback(`❌ Отмена`, `cancel_buy`)]
    ]);

    if (ctx.callbackQuery) {
      ctx.editMessageText(message, { parse_mode: 'HTML', ...replyMarkup });
      ctx.answerCbQuery();
    } else {
      ctx.replyWithHTML(message, replyMarkup);
    }
  };

  bot.action('cancel_buy', (ctx) => {
    ctx.editMessageText('Покупка отменена.');
    ctx.answerCbQuery();
  });

  bot.action(/confirm_buy_(\d+)/, (ctx) => {
    const amount = parseInt(ctx.match[1]);
    handlePurchase(ctx, amount);
  });

  const handlePurchase = (ctx: any, amount: number) => {
    const rate = 103; 
    const totalRub = amount * rate;
    const message = `<b>Пополнение баланса на ${amount} TON</b>\n\n` +
      `Для оплаты переведите <b>${totalRub} рублей</b> на номер:\n` +
      `<code>+79279982741</code>\n\n` +
      `<i>После перевода отправьте скриншот чека в поддержку.</i>`;

    const adminMessage = `<b>Запрос на пополнение!</b>\n\n` +
      `Пользователь: <code>${ctx.from.id}</code> (@${ctx.from.username || 'N/A'})\n` +
      `Сумма: ${amount} TON`;

    const adminKeyboard = Markup.inlineKeyboard([
      [Markup.button.callback(`✅ Зачислить ${amount} TON`, `credit_${ctx.from.id}_${amount}`)],
      [Markup.button.callback(`❌ Отклонить`, `decline_${ctx.from.id}`)]
    ]);

    ADMIN_IDS.forEach(adminId => {
      bot.telegram.sendMessage(adminId, adminMessage, { parse_mode: 'HTML', ...adminKeyboard });
    });
    
    if (ctx.callbackQuery) {
      ctx.editMessageText(message, { parse_mode: 'HTML' });
    } else {
      ctx.replyWithHTML(message);
    }
  };

  bot.action(/credit_(\d+)_(\d+)/, (ctx) => {
    if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery("Нет прав");
    const userId = parseInt(ctx.match[1]);
    const amount = parseInt(ctx.match[2]);

    db.prepare("UPDATE users SET balance = balance + ? WHERE id = ?").run(amount, userId);
    bot.telegram.sendMessage(userId, `✅ Ваш баланс пополнен на ${amount} TON.`);
    ctx.editMessageText(`✅ Пользователю ${userId} зачислено ${amount} TON.`);
    ctx.answerCbQuery();
  });

  bot.action(/decline_(\d+)/, (ctx) => {
    if (!isAdmin(ctx.from.id)) return ctx.answerCbQuery("Нет прав");
    const userId = parseInt(ctx.match[1]);

    bot.telegram.sendMessage(userId, `❌ Ваш запрос на пополнение отклонен.`);
    ctx.editMessageText(`❌ Запрос на пополнение для пользователя ${userId} отклонен.`);
    ctx.answerCbQuery();
  });

  bot.action(/buy_(\d+)/, (ctx) => {
    const amount = parseInt(ctx.match[1]);
    initiatePurchase(ctx, amount);
  });

  bot.action('buy_custom', (ctx) => {
    userStates.set(ctx.from!.id, { action: 'wait_custom_buy' });
    ctx.reply("Введите желаемое количество TON:");
    ctx.answerCbQuery();
  });

  bot.on('text', async (ctx) => {
    const state = userStates.get(ctx.from.id);
    if (!state) return;

    if (state.action === 'wait_broadcast') {
      const users = db.prepare("SELECT id FROM users").all() as { id: number }[];
      let success = 0;
      let fail = 0;
      
      ctx.reply(`Начинаю рассылку на ${users.length} пользователей...`);
      
      for (const u of users) {
        try {
          await bot.telegram.sendMessage(u.id, ctx.message.text);
          success++;
        } catch (e) {
          fail++;
        }
      }
      
      ctx.reply(`Рассылка завершена!\nУспешно: ${success}\nОшибка: ${fail}`);
      userStates.delete(ctx.from.id);
    } else if (state.action.startsWith('wait_value_')) {
      const field = state.action.replace('wait_value_', '');
      const value = parseFloat(ctx.message.text);
      if (isNaN(value)) return ctx.reply("Пожалуйста, введите число.");

      const columnMap: any = {
        rating: 'rating',
        balance: 'balance',
        sales: 'sales_volume',
        purchases: 'purchase_volume',
        deals: 'total_deals'
      };

      const column = columnMap[field];
      if (column) {
        const targetId = state.targetUserId || ctx.from.id;
        db.prepare(`UPDATE users SET ${column} = ? WHERE id = ?`).run(value, targetId);
        ctx.replyWithHTML(`<b>Накручено!</b>\n\nID: ${targetId}\n${field}: ${value}\n\n<i>Данные обновлены в приложении.</i>`, Markup.inlineKeyboard([
          [Markup.button.webApp("Проверить", appUrl)]
        ]));
      }
      userStates.delete(ctx.from.id);
    } else if (state.action === 'wait_custom_buy') {
      const amount = parseFloat(ctx.message.text);
      if (isNaN(amount)) return ctx.reply("Пожалуйста, введите число.");
      initiatePurchase(ctx, amount);
      userStates.delete(ctx.from.id);
    } else if (state.action === 'wait_deal_id_manage') {
      const dealId = ctx.message.text.toUpperCase();
      const deal = db.prepare("SELECT * FROM deals WHERE id = ?").get(dealId) as any;
      if (!deal) return ctx.reply("Сделка не найдена.");
      
      const message = `<b>Управление сделкой ${dealId}</b>\n\n` +
        `Продавец: ${deal.seller_id}\n` +
        `Покупатель: ${deal.buyer_id || 'Нет'}\n` +
        `Сумма: ${deal.amount} TON\n` +
        `Статус: ${deal.status}`;
      
      ctx.replyWithHTML(message, Markup.inlineKeyboard([
        [Markup.button.callback("В 'Оплачено'", `admin_deal_status_paid_${dealId}`)],
        [Markup.button.callback("В 'У гаранта'", `admin_deal_status_in_guarantor_${dealId}`)],
        [Markup.button.callback("В 'Завершено'", `admin_deal_status_completed_${dealId}`)]
      ]));
      userStates.delete(ctx.from.id);
    } else if (state.action === 'wait_user_id_manage') {
      const userId = parseInt(ctx.message.text);
      const user = db.prepare("SELECT * FROM users WHERE id = ?").get(userId) as any;
      if (!user) return ctx.reply("Пользователь не найден.");
      
      const message = `<b>Управление пользователем ${userId}</b>\n\n` +
        `Username: @${user.username || 'no'}\n` +
        `Баланс: ${user.balance} TON\n` +
        `Рейтинг: ${user.rating}\n` +
        `Статус: ${user.is_banned ? '❌ ЗАБАНЕН' : '✅ Активен'}`;
      
      ctx.replyWithHTML(message, Markup.inlineKeyboard([
        [Markup.button.callback("Накрутить статы", `boost_rating_${userId}`)],
        [
          user.is_banned 
            ? Markup.button.callback("Разбанить", `admin_user_ban_unban_${userId}`)
            : Markup.button.callback("Забанить", `admin_user_ban_ban_${userId}`)
        ]
      ]));
      userStates.delete(ctx.from.id);
    }
  });

  // Launch bot with a delay to prevent conflict on restart
  console.log("Waiting 2 seconds to launch bot...");
  setTimeout(() => {
    console.log("Launching bot now.");
    bot.launch().catch(err => console.error("Bot launch error:", err));
  }, 2000);

  // API routes
  app.get("/api/bot-info", (req, res) => {
    res.json(botInfo || { error: "Bot info not available" });
  });

  app.get("/api/user/:id/photo", async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const photos = await bot.telegram.getUserProfilePhotos(userId, 0, 1);
      if (photos.total_count > 0) {
        const fileId = photos.photos[0][0].file_id;
        const fileLink = await bot.telegram.getFileLink(fileId);
        res.json({ photoUrl: fileLink.href });
      } else {
        res.json({ photoUrl: null });
      }
    } catch (e) {
      console.error("Photo fetch error:", e);
      res.json({ photoUrl: null });
    }
  });

  app.get("/api/user/:id", (req, res) => {
    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.params.id);
    res.json(user || { error: "User not found" });
  });

  app.post("/api/user/wallet", (req, res) => {
    const { userId, walletAddress } = req.body;
    if (!userId) return res.status(400).json({ error: "Missing userId" });
    
    try {
      const result = db.prepare("UPDATE users SET wallet_address = ? WHERE id = ?").run(walletAddress, userId);
      if (result.changes === 0) {
        // If user doesn't exist in DB yet, create them
        db.prepare("INSERT INTO users (id, wallet_address) VALUES (?, ?)").run(userId, walletAddress);
      }
      res.json({ success: true });
    } catch (e) {
      console.error("Wallet update error:", e);
      res.status(500).json({ error: "Database error" });
    }
  });

  app.post("/api/deals", (req, res) => {
    const { sellerId, name, type, amount, feePayer, extraInfo } = req.body;
    const id = Math.random().toString(36).substring(2, 10).toUpperCase();
    db.prepare(`
      INSERT INTO deals (id, seller_id, name, type, amount, fee_payer, extra_info) 
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, sellerId, name, type, amount, feePayer, extraInfo);
    
    // Notify admin
    const adminMsg = `🆕 <b>Новая сделка создана!</b>\n\n` +
      `ID: <code>${id}</code>\n` +
      `Название: ${name}\n` +
      `Сумма: ${amount} TON\n` +
      `Продавец: <code>${sellerId}</code>`;
    
    ADMIN_IDS.forEach(adminId => {
      bot.telegram.sendMessage(adminId, adminMsg, { parse_mode: 'HTML' }).catch(console.error);
    });

    res.json({ id });
  });



  app.get("/api/ads", (req, res) => {
    const ads = db.prepare("SELECT * FROM board_ads ORDER BY created_at DESC").all();
    res.json(ads);
  });

  app.post("/api/ads", (req, res) => {
    const { userId, title, content } = req.body;
    if (!isAdmin(userId)) return res.status(403).json({ error: "Forbidden" });

    db.prepare("INSERT INTO board_ads (title, content) VALUES (?, ?)").run(title, content);
    res.json({ success: true });
  });

  app.get("/api/deals/user/:userId", (req, res) => {
    const deals = db.prepare("SELECT * FROM deals WHERE seller_id = ? OR buyer_id = ? ORDER BY created_at DESC").all(req.params.userId, req.params.userId);
    res.json(deals);
  });



  const upload = multer({ storage: multer.memoryStorage() });

  app.post('/api/upload', upload.single('file'), async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    try {
      const adminId = ADMIN_IDS[0]; // Send to the first admin
      let sentMessage;
      if (req.file.mimetype.startsWith('image/')) {
        sentMessage = await bot.telegram.sendPhoto(adminId, { source: req.file.buffer });
        const photo = sentMessage.photo.pop();
        res.json({ fileId: photo.file_id, fileType: 'photo' });
      } else {
        sentMessage = await bot.telegram.sendDocument(adminId, { source: req.file.buffer, filename: req.file.originalname });
        res.json({ fileId: sentMessage.document.file_id, fileType: 'document' });
      }
    } catch (error) {
      console.error('File upload to Telegram error:', error);
      res.status(500).json({ error: 'Failed to upload file.' });
    }
  });

  app.post('/api/reports', (req, res) => {
    const { userId, title, description, fileId, fileType } = req.body;
    db.prepare(`
      INSERT INTO reports (user_id, title, description, file_id, file_type)
      VALUES (?, ?, ?, ?, ?)
    `).run(userId, title, description, fileId, fileType);

    const adminMsg = `📢 <b>Новый отчет об ошибке!</b>\n\n` +
      `<b>От:</b> <code>${userId}</code>\n` +
      `<b>Тема:</b> ${title}\n` +
      `<b>Описание:</b> ${description}`;

    ADMIN_IDS.forEach(adminId => {
      bot.telegram.sendMessage(adminId, adminMsg, { parse_mode: 'HTML' }).catch(console.error);
      if (fileId && fileType === 'photo') {
        bot.telegram.sendPhoto(adminId, fileId).catch(console.error);
      } else if (fileId && fileType === 'document') {
        bot.telegram.sendDocument(adminId, fileId).catch(console.error);
      }
    });

    res.json({ success: true });
  });

  app.get("/api/deals/:id", (req, res) => {
    const deal = db.prepare("SELECT * FROM deals WHERE id = ?").get(req.params.id);
    res.json(deal || { error: "Deal not found" });
  });

  app.post("/api/deals/:id/action", (req, res) => {
    const { action, userId } = req.body;
    const dealId = req.params.id;
    const deal = db.prepare("SELECT * FROM deals WHERE id = ?").get(dealId) as any;

    if (!deal) return res.status(404).json({ error: "Deal not found" });

    if (action === 'pay') {
      db.prepare("UPDATE deals SET status = 'paid', buyer_id = ? WHERE id = ?").run(userId, dealId);
    } else if (action === 'transfer') {
      db.prepare("UPDATE deals SET status = 'in_guarantor' WHERE id = ?").run(dealId);
    } else if (action === 'release') {
      db.prepare("UPDATE deals SET status = 'completed', completed_at = CURRENT_TIMESTAMP WHERE id = ?").run(dealId);
      // Update stats
      db.prepare("UPDATE users SET sales_volume = sales_volume + ?, total_deals = total_deals + 1 WHERE id = ?").run(deal.amount, deal.seller_id);
      db.prepare("UPDATE users SET purchase_volume = purchase_volume + ?, total_deals = total_deals + 1 WHERE id = ?").run(deal.amount, deal.buyer_id);
    }

    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
    app.get("*", (req, res) => {
      res.sendFile("dist/index.html", { root: "." });
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  // Enable graceful stop
  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));
}

startServer();
