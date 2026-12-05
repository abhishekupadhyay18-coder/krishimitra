// The exact text of every SMS. In India, SMS gateways (DLT rules) only deliver messages that match a template
// registered in advance, so keep this text identical to the template you register with your provider.
export const otpSms = (code) =>
  `KrishiMitra: ${code} is your verification code. It is valid for 10 minutes. Do not share it with anyone.`;
