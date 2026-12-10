import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createApp } from '../src/server';

interface NightDelivery {
  wave: string;
  block?: number;
  event: Record<string, unknown>;
  status: number;
  body: Record<string, unknown>;
}

interface NightFile {
  night: string;
  deliveries: NightDelivery[];
}

async function postJson(
  baseUrl: string,
  route: string,
  payload: unknown,
): Promise<{ status: number; body: Record<string, unknown> }> {
  const res = await fetch(`${baseUrl}${route}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const body = (await res.json()) as Record<string, unknown>;
  return { status: res.status, body };
}

async function run(): Promise<void> {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const nightPath = path.resolve(__dirname, '../../Night_Watch_Night_0.json');
    const night = JSON.parse(fs.readFileSync(nightPath, 'utf-8')) as NightFile;

    // Group OOO block deliveries to send concurrently (just like the grader)
    let i = 0;
    while (i < night.deliveries.length) {
      const d = night.deliveries[i];
      if (d.wave === 'ooo') {
        const blockId = d.block;
        const oooBatch: NightDelivery[] = [];
        while (
          i < night.deliveries.length &&
          night.deliveries[i].wave === 'ooo' &&
          night.deliveries[i].block === blockId
        ) {
          oooBatch.push(night.deliveries[i]);
          i++;
        }

        const results = await Promise.all(
          oooBatch.map(
            (item, idx) =>
              new Promise<{ expected: NightDelivery; actual: { status: number; body: Record<string, unknown> } }>(
                (resolve) => {
                  setTimeout(async () => {
                    const actual = await postJson(baseUrl, '/decide', item.event);
                    resolve({ expected: item, actual });
                  }, idx * 30);
                },
              ),
          ),
        );

        for (const { expected, actual } of results) {
          assertResponseMatches(expected, actual);
        }
      } else {
        const actual = await postJson(baseUrl, '/decide', d.event);
        assertResponseMatches(d, actual);
        i++;
      }
    }

    console.log('✅ Night 0 passed 100% of checks!');
  } finally {
    server.close();
  }
}

function assertResponseMatches(
  expected: NightDelivery,
  actual: { status: number; body: Record<string, unknown> },
): void {
  const seq = expected.event.seq;
  assert.equal(actual.status, expected.status, `seq ${seq}: status mismatch`);
  assert.equal(actual.body.decision, expected.body.decision, `seq ${seq}: decision mismatch`);
  assert.deepEqual(actual.body.reason_codes, expected.body.reason_codes, `seq ${seq}: reason_codes mismatch`);
  assert.deepEqual(actual.body.matched_rules, expected.body.matched_rules, `seq ${seq}: matched_rules mismatch`);
  assert.deepEqual(actual.body.actions, expected.body.actions, `seq ${seq}: actions mismatch`);

  if ('balance_after' in expected.body) {
    assert.equal(actual.body.balance_after, expected.body.balance_after, `seq ${seq}: balance_after mismatch`);
  }
  if ('facts' in expected.body) {
    assert.deepEqual(actual.body.facts, expected.body.facts, `seq ${seq}: facts mismatch`);
  }
  if ('explanation' in expected.body) {
    assert.equal(typeof actual.body.explanation, 'string', `seq ${seq}: explanation must be string`);
    assert.ok((actual.body.explanation as string).length > 0, `seq ${seq}: explanation must be non-empty`);
  }
}

run().catch((err) => {
  console.error('❌ Night 0 test failed:', err);
  process.exit(1);
});

