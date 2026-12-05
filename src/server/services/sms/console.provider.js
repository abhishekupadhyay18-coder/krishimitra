// DEVELOPMENT ONLY. Prints the message to the server terminal instead of sending it, and keeps the last
// few in memory so automated tests can read them. env.js refuses to start in production with this provider.
const outbox = [];

export const consoleProvider = {
  name: 'console',
  async send({ to, body }) {
    outbox.unshift({ to, body, at: new Date().toISOString() });
    outbox.length = Math.min(outbox.length, 50);
    console.log(`[DEV SMS] to ${to}: ${body}`);
  },
  last(to) {
    return outbox.find((m) => m.to === to) ?? null;
  },
};
