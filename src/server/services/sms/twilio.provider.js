import { env } from '../../config/env.js';

/**
 * Twilio Programmable Messaging. TWILIO_FROM is a phone number / sender ID, or a Messaging Service SID (starts with "MG").
 * India needs a DLT-registered sender and template for the message to reach the phone: see README, "SMS and OTP".
 */
export const twilioProvider = {
  name: 'twilio',
  async send({ to, body }) {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(env.TWILIO_ACCOUNT_SID)}/Messages.json`;
    const form = new URLSearchParams({ To: to, Body: body });
    if (env.TWILIO_FROM.startsWith('MG')) form.set('MessagingServiceSid', env.TWILIO_FROM);
    else form.set('From', env.TWILIO_FROM);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form,
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`Twilio responded with HTTP ${res.status}`);
    } finally {
      clearTimeout(timer);
    }
  },
};
