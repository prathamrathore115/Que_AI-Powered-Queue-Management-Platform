import env from '../config/env.js';

const LOG_LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };
const currentLevel = LOG_LEVELS[env.LOG_LEVEL] ?? LOG_LEVELS.debug;

function formatMessage(level, message, meta = {}) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...meta,
  };
  // Never log passwords, tokens, or PII
  if (entry.password) entry.password = '[REDACTED]';
  if (entry.token) entry.token = '[REDACTED]';
  if (entry.accessToken) entry.accessToken = '[REDACTED]';
  if (entry.refreshToken) entry.refreshToken = '[REDACTED]';
  return JSON.stringify(entry);
}

export const logger = {
  debug(message, meta) {
    if (currentLevel <= LOG_LEVELS.debug) {
      console.debug(formatMessage('debug', message, meta));
    }
  },
  info(message, meta) {
    if (currentLevel <= LOG_LEVELS.info) {
      console.info(formatMessage('info', message, meta));
    }
  },
  warn(message, meta) {
    if (currentLevel <= LOG_LEVELS.warn) {
      console.warn(formatMessage('warn', message, meta));
    }
  },
  error(message, meta) {
    if (currentLevel <= LOG_LEVELS.error) {
      console.error(formatMessage('error', message, meta));
    }
  },
};
