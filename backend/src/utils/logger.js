/* eslint-disable no-console */
// Tiny logger so we don't pull in winston for a project this size.
// Swap this file out if you ever need log shipping.

const isTest = process.env.NODE_ENV === 'test';

const stamp = () => new Date().toISOString();

const write = (level, args) => {
  if (isTest) return;
  const fn = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
  fn(`[${stamp()}] ${level.toUpperCase()}:`, ...args);
};

module.exports = {
  info: (...args) => write('info', args),
  warn: (...args) => write('warn', args),
  error: (...args) => write('error', args),
  debug: (...args) => {
    if (process.env.NODE_ENV === 'development') write('debug', args);
  },
};
