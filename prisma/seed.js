// Idempotent DEMO seed. Safe to run many times (upsert by fixed IDs).
// Everything here is FAKE demo data for development only (isDemo = true).
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

// Demo rows must never reach a real farmer database. To seed a staging copy on purpose, set ALLOW_DEMO_SEED=true.
if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
  console.error('Refusing to seed demo data when NODE_ENV=production. (Set ALLOW_DEMO_SEED=true only for a staging database.)');
  process.exit(1);
}

const prisma = new PrismaClient();

const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const ids = { admin: id(1), farmer: id(2), profile: id(3), expense: id(4), work: id(5), family: id(6), approval: id(7) };

async function main() {
  const adminData = {
    name: 'Demo State Admin (DEMO DATA)',
    email: 'demo.stateadmin@krishimitra.demo',
    role: 'STATE_ADMIN',
    state: 'Uttar Pradesh',
    approvalStatus: 'APPROVED',
    isDemo: true,
  };
  await prisma.user.upsert({ where: { id: ids.admin }, update: adminData, create: { id: ids.admin, ...adminData } });

  const farmerData = {
    name: 'Demo Farmer (DEMO DATA)',
    email: 'demo.farmer@krishimitra.demo',
    mobile: '9000000001',
    role: 'FARMER',
    state: 'Uttar Pradesh',
    district: 'Demo District',
    landSize: '2.50',
    approvalStatus: 'APPROVED',
    isDemo: true,
  };
  await prisma.user.upsert({ where: { id: ids.farmer }, update: farmerData, create: { id: ids.farmer, ...farmerData } });

  const profileData = {
    userId: ids.farmer,
    village: 'Demo Village',
    farmName: 'Demo Farm (DEMO DATA)',
    currentCrop: 'Demo Crop',
    preferredLanguage: 'en',
    isDemo: true,
  };
  await prisma.farmerProfile.upsert({ where: { id: ids.profile }, update: profileData, create: { id: ids.profile, ...profileData } });

  const expenseData = {
    userId: ids.farmer,
    type: 'EXPENSE',
    category: 'Seeds',
    amount: '1000.00',
    description: 'DEMO DATA: sample expense entry',
    date: new Date('2026-10-01T00:00:00.000Z'),
    isDemo: true,
  };
  await prisma.expense.upsert({ where: { id: ids.expense }, update: expenseData, create: { id: ids.expense, ...expenseData } });

  const workData = {
    userId: ids.farmer,
    date: new Date('2026-10-03T00:00:00.000Z'),
    workType: 'Irrigation',
    description: 'DEMO DATA: sample work entry',
    notes: 'Demo notes',
    isDemo: true,
  };
  await prisma.workHistory.upsert({ where: { id: ids.work }, update: workData, create: { id: ids.work, ...workData } });

  const familyData = {
    userId: ids.farmer,
    name: 'Demo Family Member (DEMO DATA)',
    mobileOrEmail: 'demo.family@krishimitra.demo',
    relationship: 'Demo Relative',
    permissions: ['VIEW_FARM', 'VIEW_EXPENSES'],
    isDemo: true,
  };
  await prisma.familyMember.upsert({ where: { id: ids.family }, update: familyData, create: { id: ids.family, ...familyData } });

  const approvalData = {
    farmerId: ids.farmer,
    stateAdminId: ids.admin,
    status: 'APPROVED',
    reason: null,
    submittedAt: new Date('2026-10-02T00:00:00.000Z'),
    reviewedAt: new Date('2026-10-02T06:00:00.000Z'),
    isDemo: true,
  };
  await prisma.approvalRecord.upsert({ where: { id: ids.approval }, update: approvalData, create: { id: ids.approval, ...approvalData } });

  const [users, profiles, expenses, work, family, approvals] = await Promise.all([
    prisma.user.count({ where: { isDemo: true } }),
    prisma.farmerProfile.count({ where: { isDemo: true } }),
    prisma.expense.count({ where: { isDemo: true } }),
    prisma.workHistory.count({ where: { isDemo: true } }),
    prisma.familyMember.count({ where: { isDemo: true } }),
    prisma.approvalRecord.count({ where: { isDemo: true } }),
  ]);
  console.log('Demo seed complete (idempotent). Demo rows now in database:');
  console.table({ users, profiles, expenses, workHistory: work, familyMembers: family, approvalRecords: approvals });
}

main()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
