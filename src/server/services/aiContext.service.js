import { prisma } from '../lib/prisma.js';
import { getWeatherFor } from './weather/index.js';
import { DEFAULT_LANGUAGE, isSupportedLanguage } from '../../shared/i18n/languages.js';

const clean = (v) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 200);
const or = (v) => (v ? clean(v) : 'not provided');
const money = (n) => `Rs ${Number(n).toFixed(2)}`;
const languageOrDefault = (code) => (isSupportedLanguage(code) ? code : DEFAULT_LANGUAGE);

export async function getPreferredLanguage(userId) {
  const profile = await prisma.farmerProfile.findUnique({ where: { userId }, select: { preferredLanguage: true } });
  return languageOrDefault(profile?.preferredLanguage);
}

/**
 * Builds the farmer's context from the DATABASE using the authenticated user id.
 * Nothing in here comes from the request body.
 */
export async function buildFarmerContext(userId, { includeWeather = false } = {}) {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const monthLabel = monthStart.toISOString().slice(0, 7);

  const [user, profile, work, byType, byCategory] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { name: true, state: true, district: true, landSize: true } }),
    prisma.farmerProfile.findUnique({ where: { userId } }),
    prisma.workHistory.findMany({ where: { userId }, orderBy: [{ date: 'desc' }], take: 8 }),
    prisma.expense.groupBy({ by: ['type'], where: { userId, date: { gte: monthStart } }, _sum: { amount: true } }),
    prisma.expense.groupBy({ by: ['category'], where: { userId, type: 'EXPENSE', date: { gte: monthStart } }, _sum: { amount: true } }),
  ]);

  const sum = (type) => Number(byType.find((r) => r.type === type)?._sum.amount ?? 0);
  const income = sum('INCOME');
  const expenses = sum('EXPENSE');

  const lines = [
    'FARMER DATA (from the KrishiMitra database):',
    `- Name: ${or(user?.name)}`,
    `- State: ${or(user?.state)}, District: ${or(user?.district)}`,
    `- Land size: ${user?.landSize == null ? 'not provided' : `${Number(user.landSize)} acres`}`,
    `- Current crop: ${or(profile?.currentCrop)}, Crop stage: ${or(profile?.cropStage)}`,
    `- Soil type: ${or(profile?.soilType)}, Irrigation source: ${or(profile?.irrigationSource)}`,
    '',
    'RECENT WORK (latest first):',
    ...(work.length
      ? work.map((w) => `- ${w.date.toISOString().slice(0, 10)} ${clean(w.workType)}: ${clean(w.description)}`)
      : ['- no work entries recorded']),
    '',
    `THIS MONTH (${monthLabel}):`,
    byType.length
      ? `- Income ${money(income)}, Expenses ${money(expenses)}, Net ${money(income - expenses)}`
      : '- no income or expense entries recorded this month',
    ...byCategory.map((r) => `- Expense (${clean(r.category)}): ${money(r._sum.amount ?? 0)}`),
  ];

  if (includeWeather && user) {
    lines.push('', 'WEATHER:');
    try {
      const w = await getWeatherFor(user);
      lines.push(
        `- Now in ${clean(w.location.name)}: ${w.current.temperatureC}C, ${w.current.condition}, humidity ${w.current.humidityPercent}%, wind ${w.current.windSpeedKmh} km/h`,
        ...w.daily.map((d) => `- ${d.date}: ${d.condition}, ${d.tempMinC} to ${d.tempMaxC}C, rain ${d.precipitationMm} mm`),
      );
    } catch {
      lines.push('- weather data is not available right now');
    }
  }

  return { text: lines.join('\n'), preferredLanguage: languageOrDefault(profile?.preferredLanguage) };
}
