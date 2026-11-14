import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { localDateString, daysBetween } from '../src/utils/time.js';

let mongo;
let app;
let tokenA;
let userA;
let tokenB;
let userB;
let categoryIdTransport;
let categoryIdFood;
let transactionId600;

// The budget cycle starts yesterday so "today" is cycle Day 2 (tests the whole spec workflow).
function cycleStartStr() {
  return localDateString(new Date(Date.now() - 24 * 3600 * 1000));
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri('rupeesense_tests'));
  app = createApp();
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongo.stop();
});

async function registerAndPlan(email) {
  const reg = await request(app).post('/api/auth/register').send({ name: 'Test User', email, password: 'password123' });
  const code = reg.body.data.devCode;
  const ver = await request(app).post('/api/auth/verify-email').send({ email, code });
  const token = ver.body.data.token;
  const userId = ver.body.data.user.id;
  const start = cycleStartStr();
  const plan = await request(app)
    .post('/api/budget-plan')
    .set('Authorization', `Bearer ${token}`)
    .send({ monthlyIncome: 15000, cycleDays: 30, cycleStartDate: start, mode: 'simple' });
  expect(plan.status).toBe(201);
  return { token, userId };
}

describe('RupeeSense MVP workflow (spec test)', () => {
  it('1-3: registers user and creates ₹15,000 / 30-day plan → allowance ₹500', async () => {
    const a = await registerAndPlan(`workflow.a.${Date.now()}@test.dev`);
    tokenA = a.token;
    userA = a.userId;
    const today = await request(app).get('/api/daily-plan/today').set('Authorization', `Bearer ${tokenA}`);
    expect(today.status).toBe(200);
    expect(today.body.data.plan.hasPlan).toBe(true);
    expect(today.body.data.plan.allowancePaise).toBe(50000); // ₹500
  });

  it('4-5: adds ₹15,000 salary → balance ₹15,000', async () => {
    const cats = await request(app).get('/api/categories').set('Authorization', `Bearer ${tokenA}`);
    expect(cats.status).toBe(200);
    const names = cats.body.data.categories.map((c) => c.name);
    expect(names).toEqual(expect.arrayContaining(['Transport', 'Food', 'Snacks', 'Education', 'Bills', 'Personal']));
    categoryIdTransport = cats.body.data.categories.find((c) => c.name === 'Transport').id;
    categoryIdFood = cats.body.data.categories.find((c) => c.name === 'Food').id;

    const income = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ type: 'income', amount: 15000, incomeSource: 'Salary', description: 'Monthly salary', paymentMethod: 'Bank Transfer', transactionDate: localDateString(new Date()) });
    expect(income.status).toBe(201);
    expect(income.body.data.transaction.amountPaise).toBe(1500000);

    const list = await request(app).get('/api/transactions').set('Authorization', `Bearer ${tokenA}`);
    expect(list.body.data.balancePaise).toBe(1500000);
  });

  it('6-8: adds ₹60 Transport and ₹140 Food on Day 1 → balance ₹14,800', async () => {
    const day1 = cycleStartStr();
    const t1 = await request(app).post('/api/transactions').set('Authorization', `Bearer ${tokenA}`)
      .send({ type: 'expense', amount: 60, categoryId: categoryIdTransport, description: 'Metro card', paymentMethod: 'UPI', transactionDate: day1 });
    expect(t1.status).toBe(201);
    const t2 = await request(app).post('/api/transactions').set('Authorization', `Bearer ${tokenA}`)
      .send({ type: 'expense', amount: 140, categoryId: categoryIdFood, description: 'Groceries', paymentMethod: 'Card', transactionDate: day1 });
    expect(t2.status).toBe(201);

    const list = await request(app).get('/api/transactions').set('Authorization', `Bearer ${tokenA}`);
    expect(list.body.data.balancePaise).toBe(1480000); // ₹14,800
  });

  it('9-10: Day 1 spending ₹200 → unspent allowance ₹300', async () => {
    const day1 = cycleStartStr();
    const res = await request(app).get(`/api/daily-plan/today?date=${day1}`).set('Authorization', `Bearer ${tokenA}`);
    const day = res.body.data.plan;
    expect(day.dayNumber).toBe(1);
    expect(day.spentPaise).toBe(20000); // ₹200
    expect(day.variancePaise).toBe(30000); // +₹300 unspent
  });

  it('11-13: ₹600 on Day 2 → overspend ₹100, cumulative variance +₹200', async () => {
    const todayStr = localDateString(new Date());
    const t3 = await request(app).post('/api/transactions').set('Authorization', `Bearer ${tokenA}`)
      .send({ type: 'expense', amount: 600, categoryId: categoryIdTransport, description: 'Day 2 misc', transactionDate: todayStr });
    expect(t3.status).toBe(201);
    transactionId600 = t3.body.data.transaction.id;

    const day2 = await request(app).get('/api/daily-plan/today').set('Authorization', `Bearer ${tokenA}`);
    const d = day2.body.data.plan;
    expect(d.dayNumber).toBe(2);
    expect(d.spentPaise).toBe(60000); // ₹600
    expect(d.status).toBe('exceeded');
    expect(d.variancePaise).toBe(-10000); // -₹100 overspend
    // cumulative: planned ₹1,000 vs actual ₹800 → +₹200
    expect(d.plannedCumulativePaise).toBe(100000);
    expect(d.actualCumulativePaise).toBe(80000);
    expect(d.cumulativeVariancePaise).toBe(20000);
  });

  it('14: main balance reflects all income and expenses (₹14,200)', async () => {
    const summary = await request(app).get('/api/dashboard/summary').set('Authorization', `Bearer ${tokenA}`);
    expect(summary.body.data.balancePaise).toBe(1420000);
  });

  it('15-16: assistant answers balance & transport from database values', async () => {
    const q1 = await request(app).post('/api/ai/chat').set('Authorization', `Bearer ${tokenA}`)
      .send({ message: 'What is my current balance?' });
    expect(q1.status).toBe(200);
    expect(q1.body.data.reply).toContain('14,200.00');
    expect(q1.body.data.engine).toBe('deterministic');

    const q2 = await request(app).post('/api/ai/chat').set('Authorization', `Bearer ${tokenA}`)
      .send({ message: 'How much did I spend on transport this month?' });
    expect(q2.status).toBe(200);
    expect(q2.body.data.reply).toContain('60.00');
    expect(q2.body.data.reply).toMatch(/transport/i);
  });

  it('17: daily summary generated once, duplicate prevented, notification created once', async () => {
    const r1 = await request(app).post('/api/notifications/test-daily-summary').set('Authorization', `Bearer ${tokenA}`).send({});
    expect(r1.status).toBe(200);
    expect(r1.body.data.created).toBe(true);
    const r2 = await request(app).post('/api/notifications/test-daily-summary').set('Authorization', `Bearer ${tokenA}`).send({});
    expect(r2.status).toBe(200);
    expect(r2.body.data.created).toBe(false);
    expect(r2.body.data.summaryId).toBe(r1.body.data.summaryId);
    expect(r2.body.data.message).toBe(r1.body.data.message);
    // message uses real numbers
    expect(r1.body.data.message).toContain('600.00');
    expect(r1.body.data.message).toContain('exceeded');

    const notifs = await request(app).get('/api/notifications').set('Authorization', `Bearer ${tokenA}`);
    const dailyOnes = notifs.body.data.items.filter((n) => n.type === 'daily_summary');
    expect(dailyOnes.length).toBe(1);
  });

  it('18: another user cannot access the first user’s records', async () => {
    const b = await registerAndPlan(`workflow.b.${Date.now()}@test.dev`);
    tokenB = b.token;
    // B must not see A's transaction
    const res = await request(app).get(`/api/transactions/${transactionId600}`).set('Authorization', `Bearer ${tokenB}`);
    expect(res.status).toBe(404);
    // B cannot edit it
    const patch = await request(app).patch(`/api/transactions/${transactionId600}`).set('Authorization', `Bearer ${tokenB}`).send({ amount: 1 });
    expect(patch.status).toBe(404);
    // B cannot delete it
    const del = await request(app).delete(`/api/transactions/${transactionId600}`).set('Authorization', `Bearer ${tokenB}`);
    expect(del.status).toBe(404);
    // B's transaction list does not contain A's records
    const listB = await request(app).get('/api/transactions').set('Authorization', `Bearer ${tokenB}`);
    expect(listB.body.data.balancePaise).toBe(0);
    // unauthenticated access rejected
    const anon = await request(app).get('/api/transactions');
    expect(anon.status).toBe(401);
  });

  it('editing a transaction updates every dependent calculation', async () => {
    // Find the ₹140 Food expense on day 1 and edit it to ₹140.50
    const list = await request(app).get('/api/transactions?search=Groceries').set('Authorization', `Bearer ${tokenA}`);
    const id = list.body.data.items.find((t) => t.description === 'Groceries').id;
    const patch = await request(app).patch(`/api/transactions/${id}`).set('Authorization', `Bearer ${tokenA}`).send({ amount: 140.5 });
    expect(patch.status).toBe(200);
    expect(patch.body.data.transaction.amountPaise).toBe(14050);

    const bal = await request(app).get('/api/transactions').set('Authorization', `Bearer ${tokenA}`);
    // 1,500,000 - 6,000 - 14,050 - 60,000 = 1,419,950
    expect(bal.body.data.balancePaise).toBe(1419950);

    const day1 = await request(app).get(`/api/daily-plan/today?date=${cycleStartStr()}`).set('Authorization', `Bearer ${tokenA}`);
    expect(day1.body.data.plan.spentPaise).toBe(20050); // 6000 + 14050 = 20050
  });

  it('deleting a transaction updates balance, day and cumulative variance', async () => {
    const del = await request(app).delete(`/api/transactions/${transactionId600}`).set('Authorization', `Bearer ${tokenA}`);
    expect(del.status).toBe(200);

    const bal = await request(app).get('/api/transactions').set('Authorization', `Bearer ${tokenA}`);
    expect(bal.body.data.balancePaise).toBe(1479950); // 1,500,000 - 6,000 - 14,050

    const todayPlan = await request(app).get('/api/daily-plan/today').set('Authorization', `Bearer ${tokenA}`);
    expect(todayPlan.body.data.plan.spentPaise).toBe(0);
    expect(todayPlan.body.data.plan.status).toBe('on_track');
    expect(todayPlan.body.data.plan.cumulativeVariancePaise).toBe(79950); // planned 1,000 - actual 200.50
  });

  it('category management: create/duplicate/archive rules', async () => {
    const created = await request(app).post('/api/categories').set('Authorization', `Bearer ${tokenA}`).send({ name: 'Gifts' });
    expect(created.status).toBe(201);
    const dup = await request(app).post('/api/categories').set('Authorization', `Bearer ${tokenA}`).send({ name: 'gifts' });
    expect(dup.status).toBe(409);
    const archived = await request(app).post(`/api/categories/${created.body.data.category.id}/archive`).set('Authorization', `Bearer ${tokenA}`);
    expect(archived.status).toBe(200);
    const useArchived = await request(app).post('/api/transactions').set('Authorization', `Bearer ${tokenA}`)
      .send({ type: 'expense', amount: 10, categoryId: created.body.data.category.id });
    expect(useArchived.status).toBe(400);
    const addArchivedVisible = await request(app).get('/api/categories').set('Authorization', `Bearer ${tokenA}`);
    expect(addArchivedVisible.body.data.categories.find((c) => c.name === 'Gifts')).toBeUndefined();
  });

  it('validation: rejects invalid type, amount, date and missing category', async () => {
    const bad1 = await request(app).post('/api/transactions').set('Authorization', `Bearer ${tokenA}`).send({ type: 'transfer', amount: 10 });
    expect(bad1.status).toBe(400);
    const bad2 = await request(app).post('/api/transactions').set('Authorization', `Bearer ${tokenA}`).send({ type: 'expense', amount: -50, categoryId: categoryIdFood });
    expect(bad2.status).toBe(400);
    const bad3 = await request(app).post('/api/transactions').set('Authorization', `Bearer ${tokenA}`).send({ type: 'expense', amount: 10, categoryId: categoryIdFood, transactionDate: 'not-a-date' });
    expect(bad3.status).toBe(400);
    const bad4 = await request(app).post('/api/transactions').set('Authorization', `Bearer ${tokenA}`).send({ type: 'expense', amount: 10 });
    expect(bad4.status).toBe(400);
  });

  it('email verification: blocks unverified login, rejects wrong code, accepts correct code', async () => {
    const email = `verify.${Date.now()}@test.dev`;
    const reg = await request(app).post('/api/auth/register').send({ name: 'Verify Me', email, password: 'password123' });
    expect(reg.status).toBe(201);
    expect(reg.body.data.needsVerification).toBe(true);

    const blocked = await request(app).post('/api/auth/login').send({ email, password: 'password123' });
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe('EMAIL_NOT_VERIFIED');

    const wrong = await request(app).post('/api/auth/verify-email').send({ email, code: '000000' });
    expect(wrong.status).toBe(400);
    expect(wrong.body.error.code).toBe('INVALID_CODE');

    const ok = await request(app).post('/api/auth/verify-email').send({ email, code: reg.body.data.devCode });
    expect(ok.status).toBe(200);
    expect(ok.body.data.token).toBeTruthy();

    const nowLogin = await request(app).post('/api/auth/login').send({ email, password: 'password123' });
    expect(nowLogin.status).toBe(200);
  });

  it('forgot password: generic response, wrong code rejected, correct code resets and logs in', async () => {
    const email = `reset.${Date.now()}@test.dev`;
    await registerAndPlan(email);

    const unknown = await request(app).post('/api/auth/forgot-password').send({ email: `ghost.${Date.now()}@test.dev` });
    expect(unknown.status).toBe(200);
    expect(unknown.body.data.sent).toBe(true);

    const req = await request(app).post('/api/auth/forgot-password').send({ email });
    expect(req.status).toBe(200);

    const badNew = await request(app).post('/api/auth/reset-password').send({ email, code: req.body.data.devCode, newPassword: 'short' });
    expect(badNew.status).toBe(400);

    const wrong = await request(app).post('/api/auth/reset-password').send({ email, code: '000000', newPassword: 'newpassword99' });
    expect(wrong.status).toBe(400);
    expect(wrong.body.error.code).toBe('INVALID_CODE');

    const ok = await request(app).post('/api/auth/reset-password').send({ email, code: req.body.data.devCode, newPassword: 'newpassword99' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.token).toBeTruthy();

    const oldPw = await request(app).post('/api/auth/login').send({ email, password: 'password123' });
    expect(oldPw.status).toBe(401);
    const newPw = await request(app).post('/api/auth/login').send({ email, password: 'newpassword99' });
    expect(newPw.status).toBe(200);
  });
});
