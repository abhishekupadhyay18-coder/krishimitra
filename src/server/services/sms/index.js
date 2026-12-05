import { env } from '../../config/env.js';
import { consoleProvider } from './console.provider.js';
import { twilioProvider } from './twilio.provider.js';

const providers = { console: consoleProvider, twilio: twilioProvider };
const active = env.SMS_PROVIDER ? providers[env.SMS_PROVIDER] ?? null : null;

/** False means NO SMS can be sent. Features that need SMS must then say so instead of pretending. */
export const isSmsConfigured = () => active !== null;

/**
 * @param {{to: string, body: string, template?: {name: string, vars: object}}} message `template` lets a
 *   DLT-style provider send a registered template with variables instead of the free text.
 */
export async function sendSms(message) {
  if (!active) throw new Error('SMS provider is not configured');
  await active.send(message);
}

/** Development helper for the test-only /api/dev/last-sms route. Always null unless SMS_PROVIDER=console. */
export const getLastSms = (to) => (env.SMS_PROVIDER === 'console' ? consoleProvider.last(to) : null);
