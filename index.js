require('dotenv').config();
const { Telegraf, Markup } = require('telegraf');

// Initialize bot with token from environment
const bot = new Telegraf(process.env.BOT_TOKEN);

// Game state storage (in production, use a database)
const games = new Map();

// Helper function to generate random number
function generateRandomNumber() {
  return Math.floor(Math.random() * 100) + 1;
}

// Start command
bot.start((ctx) => {
  ctx.reply(
    '🎮 Добро пожаловать в игру "Угадай число"!\n\n' +
    'Я загадал число от 1 до 100. Попробуй угадать!\n\n' +
    'Используй /play чтобы начать игру.',
    Markup.keyboard([
      ['/play', '/help']
    ]).resize()
  );
});

// Help command
bot.help((ctx) => {
  ctx.reply(
    '📖 Правила игры:\n\n' +
    '• /play - начать новую игру\n' +
    '• /stop - остановить текущую игру\n' +
    '• Просто введи число от 1 до 100\n\n' +
    'Я буду давать подсказки: "больше" или "меньше"!'
  );
});

// Play command - start new game
bot.command('play', (ctx) => {
  const userId = ctx.from.id;
  const randomNumber = generateRandomNumber();

  games.set(userId, {
    number: randomNumber,
    attempts: 0,
    maxAttempts: 10
  });

  ctx.reply(
    '🎯 Новая игра началась!\n' +
    'Я загадал число от 1 до 100.\n' +
    'У тебя есть 10 попыток.\n\n' +
    'Введи своё предположение:',
    Markup.removeKeyboard()
  );
});

// Stop command - end current game
bot.command('stop', (ctx) => {
  const userId = ctx.from.id;

  if (games.has(userId)) {
    const game = games.get(userId);
    games.delete(userId);

    ctx.reply(
      `🛑 Игра остановлена!\n` +
      `Загаданное число было: ${game.number}\n` +
      `Количество попыток: ${game.attempts}`
    );
  } else {
    ctx.reply('❌ У тебя нет активной игры. Используй /play чтобы начать.');
  }
});

// Handle text messages (guesses)
bot.on('text', (ctx) => {
  const userId = ctx.from.id;
  const message = ctx.message.text;

  // Skip if it's a command
  if (message.startsWith('/')) return;

  // Check if user has an active game
  if (!games.has(userId)) {
    ctx.reply('❌ У тебя нет активной игры. Используй /play чтобы начать.');
    return;
  }

  const game = games.get(userId);
  const guess = parseInt(message);

  // Validate input
  if (isNaN(guess) || guess < 1 || guess > 100) {
    ctx.reply('❌ Пожалуйста, введи число от 1 до 100.');
    return;
  }

  game.attempts++;

  if (guess === game.number) {
    // Win condition
    games.delete(userId);
    ctx.reply(
      `🎉 Поздравляю! Ты угадал число ${game.number} за ${game.attempts} попыток!\n\n` +
      `Используй /play чтобы сыграть ещё раз.`,
      Markup.keyboard([
        ['/play', '/help']
      ]).resize()
    );
  } else if (game.attempts >= game.maxAttempts) {
    // Lose condition
    games.delete(userId);
    ctx.reply(
      `😞 К сожалению, ты не угадал число за 10 попыток.\n` +
      `Загаданное число было: ${game.number}\n\n` +
      `Используй /play чтобы сыграть ещё раз.`,
      Markup.keyboard([
        ['/play', '/help']
      ]).resize()
    );
  } else {
    // Continue game with hint
    const hint = guess < game.number ? 'больше' : 'меньше';
    const attemptsLeft = game.maxAttempts - game.attempts;

    ctx.reply(
      `📊 Попытка ${game.attempts}/10\n` +
      `Моё число ${hint} чем ${guess}.\n` +
      `Осталось попыток: ${attemptsLeft}`
    );
  }
});

// Error handling
bot.catch((err, ctx) => {
  console.error('Bot error:', err);
  ctx.reply('❌ Произошла ошибка. Попробуй ещё раз.');
});

// Start polling
bot.launch();
console.log('🤖 Bot started successfully!');

// Graceful shutdown
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));