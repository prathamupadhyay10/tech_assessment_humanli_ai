const { EventEmitter } = require('events');
const logger = require('../utils/logger');

/**
 * In-process event bus.
 *
 * Services publish domain events ("ticket.created", "comment.added", ...) and
 * don't care who listens. Listeners (activity log, notifications, email) are
 * registered once at startup. A failing listener is logged and swallowed so it
 * can never break the HTTP request that triggered the event.
 *
 * If this ever has to scale to multiple instances, this is the only file that
 * needs to change (e.g. publish to Redis / RabbitMQ instead of EventEmitter).
 */
class EventBus extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(30);
    this.pending = new Set();
  }

  publish(eventName, payload = {}) {
    logger.debug(`event -> ${eventName}`);
    this.emit(eventName, { ...payload, event: eventName, occurredAt: new Date() });
  }

  subscribe(eventName, handler, name = handler.name || 'anonymous') {
    this.on(eventName, (payload) => {
      const task = Promise.resolve()
        .then(() => handler(payload))
        .catch((err) => logger.error(`[${name}] failed while handling "${eventName}":`, err.message))
        .finally(() => this.pending.delete(task));
      this.pending.add(task);
    });
  }

  // Lets tests (and graceful shutdown) wait until async listeners are done.
  async flush() {
    while (this.pending.size) {
      // eslint-disable-next-line no-await-in-loop
      await Promise.allSettled([...this.pending]);
    }
  }
}

module.exports = new EventBus();
