/**
 * Logger utility for the holiday finder service
 * Provides consistent logging across the application
 */

const LOG_LEVELS = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

const getCurrentLogLevel = () => {
  const level = process.env.LOG_LEVEL || 'info';
  return LOG_LEVELS[level] || LOG_LEVELS.info;
};

const formatTimestamp = () => {
  return new Date().toISOString();
};

const log = (level, message, data = null) => {
  const currentLevel = getCurrentLogLevel();
  if (LOG_LEVELS[level] > currentLevel) return;

  const timestamp = formatTimestamp();
  const prefix = `[${timestamp}] [${level.toUpperCase()}]`;

  if (data) {
    console.log(`${prefix} ${message}`, data);
  } else {
    console.log(`${prefix} ${message}`);
  }
};

module.exports = {
  error: (message, data) => log('error', message, data),
  warn: (message, data) => log('warn', message, data),
  info: (message, data) => log('info', message, data),
  debug: (message, data) => log('debug', message, data),
};
