const bus = require('./eventBus');
const { EVENTS } = require('./eventTypes');
const registerActivityListener = require('./listeners/activity.listener');
const registerNotificationListener = require('./listeners/notification.listener');
const registerEmailListener = require('./listeners/email.listener');

let registered = false;

function registerListeners() {
  if (registered) return;
  registerActivityListener(bus);
  registerNotificationListener(bus);
  registerEmailListener(bus);
  registered = true;
}

module.exports = { bus, EVENTS, registerListeners };
