import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/server';

async function req(
  baseUrl: string,
  method: string,
  route: string,
  rawBody?: string,
): Promise<{ status: number; body: Record<string, unknown> }> {
  const res = await fetch(`${baseUrl}${route}`, {
    method,
    headers: rawBody !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: rawBody,
  });
  const body = (await res.json()) as Record<string, unknown>;
  return { status: res.status, body };
}

function makeTransfer(seq: number, ts: string, overrides: Record<string, unknown> = {}) {
  return {
    session_id: 'S-TEST-1',
    seq,
    type: 'TRANSFER',
    ts,
    received_at: ts,
    customer: {
      id: 'C-1',
      segment: 'SALARIED',
      age_band: '26-35',
      account_age_days: 500,
      last_active_days: 2,
      avg_monthly_out: 20000,
      home_geo: 'Dhaka',
    },
    account_id: 'A-1',
    amount: 1000,
    rail: 'NPSB',
    device_id: 'D-1',
    geo: 'Dhaka',
    counterparty: {
      account_id: 'X-1',
      bank: 'City Bank',
      name: 'Test Payee',
      first_seen: null,
    },
    memo: 'gift',
    ...overrides,
  };
}

async function run(): Promise<void> {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 1. Health
    const health = await req(baseUrl, 'GET', '/health');
    assert.equal(health.status, 200);
    assert.deepEqual(health.body, { status: 'ok' });

    // 2. Malformed JSON & Validation errors
    const malformed = await req(baseUrl, 'POST', '/decide', '{bad json');
    assert.equal(malformed.status, 400);
    assert.equal(malformed.body.error, 'MALFORMED_JSON');

    const unknownSess = await req(
      baseUrl,
      'POST',
      '/decide',
      JSON.stringify(makeTransfer(1, '2026-12-10T22:00:00+06:00', { session_id: 'NO-SUCH' })),
    );
    assert.equal(unknownSess.status, 400);
    assert.equal(unknownSess.body.error, 'UNKNOWN_SESSION');

    // 3. Start session with hold_capacity_per_hour = 1, gap_timeout_ms = 200 (fast test)
    const startEvt = {
      session_id: 'S-TEST-1',
      seq: 1,
      type: 'SESSION_START',
      ts: '2026-12-10T22:00:00+06:00',
      received_at: '2026-12-10T22:00:00+06:00',
      config: {
        night_start: '2026-12-10T22:00:00+06:00',
        night_end: '2026-12-11T04:00:00+06:00',
        hold_capacity_per_hour: 1,
        gap_timeout_ms: 200,
        accounts: [
          { account_id: 'A-1', customer_id: 'C-1', balance: 10000 },
          { account_id: 'A-2', customer_id: 'C-2', balance: 5000 },
        ],
        rules: {
          version: 'V-1',
          default: { decision: 'APPROVE', reason: 'NONE' },
          rules: [
            {
              id: 'R-HOLD-NEW',
              priority: 10,
              enabled: true,
              text: "If it's a transfer to a payee they have never paid before, then hold it for the analysts as mule activity, and keep checking the rest.",
            },
          ],
        },
      },
    };
    const r1 = await req(baseUrl, 'POST', '/decide', JSON.stringify(startEvt));
    assert.equal(r1.status, 200);
    assert.equal(r1.body.decision, 'ACK');

    // Unknown account
    const unkAcc = await req(
      baseUrl,
      'POST',
      '/decide',
      JSON.stringify(makeTransfer(2, '2026-12-10T22:05:00+06:00', { account_id: 'A-999' })),
    );
    assert.equal(unkAcc.status, 400);
    assert.equal(unkAcc.body.error, 'UNKNOWN_ACCOUNT');

    // 4. seq 2: INTERNAL transfer held (capacity 1 -> 0 left)
    const t2 = makeTransfer(2, '2026-12-10T22:05:00+06:00', {
      rail: 'INTERNAL',
      amount: 3000,
      counterparty: { account_id: 'A-2', bank: 'Byte City Bank', name: 'C2', first_seen: null },
    });
    const r2 = await req(baseUrl, 'POST', '/decide', JSON.stringify(t2));
    assert.equal(r2.status, 200);
    assert.equal(r2.body.decision, 'HOLD');
    assert.equal(r2.body.balance_after, 7000);

    // 5. Duplicate seq 2 with different payload -> 409 PAYLOAD_MISMATCH
    const t2Diff = makeTransfer(2, '2026-12-10T22:05:00+06:00', { amount: 3001 });
    const r2Mismatch = await req(baseUrl, 'POST', '/decide', JSON.stringify(t2Diff));
    assert.equal(r2Mismatch.status, 409);
    assert.equal(r2Mismatch.body.error, 'PAYLOAD_MISMATCH');

    // 6. Duplicate seq 2 with same payload -> exact cached HOLD
    const r2Dup = await req(baseUrl, 'POST', '/decide', JSON.stringify(t2));
    assert.equal(r2Dup.status, 200);
    assert.equal(r2Dup.body.decision, 'HOLD');

    // 7. seq 3: Hold capacity exceeded in hour 22 -> APPROVE with HOLD_CAPACITY_EXCEEDED
    const t3 = makeTransfer(3, '2026-12-10T22:10:00+06:00', { amount: 1000 });
    const r3 = await req(baseUrl, 'POST', '/decide', JSON.stringify(t3));
    assert.equal(r3.status, 200);
    assert.equal(r3.body.decision, 'APPROVE');
    assert.deepEqual(r3.body.reason_codes, ['HOLD_CAPACITY_EXCEEDED']);
    assert.deepEqual(r3.body.matched_rules, ['R-HOLD-NEW']);
    assert.equal(r3.body.balance_after, 6000);

    // 8. seq 4: ANALYST_VERDICT LEGIT on seq 2 -> credits A-2 (5000 + 3000 = 8000)
    const v4 = {
      session_id: 'S-TEST-1',
      seq: 4,
      type: 'ANALYST_VERDICT',
      ts: '2026-12-10T22:15:00+06:00',
      received_at: '2026-12-10T22:15:00+06:00',
      ref_seq: 2,
      verdict: 'LEGIT',
    };
    const r4 = await req(baseUrl, 'POST', '/decide', JSON.stringify(v4));
    assert.equal(r4.status, 200);
    assert.equal(r4.body.decision, 'ACK');

    // Verify A-2 balance via SALARY_CREDIT of 500 -> 8000 + 500 = 8500
    const s5 = {
      session_id: 'S-TEST-1',
      seq: 5,
      type: 'SALARY_CREDIT',
      ts: '2026-12-10T22:16:00+06:00',
      received_at: '2026-12-10T22:16:00+06:00',
      customer: {
        id: 'C-2',
        segment: 'SALARIED',
        age_band: '26-35',
        account_age_days: 300,
        last_active_days: 1,
        avg_monthly_out: 10000,
        home_geo: 'Dhaka',
      },
      account_id: 'A-2',
      amount: 500,
      source: 'Acme Corp',
    };
    const r5 = await req(baseUrl, 'POST', '/decide', JSON.stringify(s5));
    assert.equal(r5.status, 200);
    assert.equal(r5.body.balance_after, 8500);

    // 9. OOO gap timeout -> seq 7 arrives without seq 6, waits 200ms, then seq 6 is STALE_SEQ
    const t7 = makeTransfer(7, '2026-12-10T22:25:00+06:00', { amount: 500 });
    const r7 = await req(baseUrl, 'POST', '/decide', JSON.stringify(t7));
    assert.equal(r7.status, 200);

    const t6Late = makeTransfer(6, '2026-12-10T22:20:00+06:00', { amount: 500 });
    const r6Late = await req(baseUrl, 'POST', '/decide', JSON.stringify(t6Late));
    assert.equal(r6Late.status, 409);
    assert.equal(r6Late.body.error, 'STALE_SEQ');

    console.log('✅ Comprehensive test suite passed 100%!');
  } finally {
    server.close();
  }
}

run().catch((err) => {
  console.error('❌ Comprehensive test failed:', err);
  process.exit(1);
});

