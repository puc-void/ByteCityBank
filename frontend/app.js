const NIGHT_0_PRESET = {
  night: 'P-03',
  deliveries: [
    {
      wave: 'seq',
      status: 200,
      event: {
        session_id: 'S-014',
        seq: 1,
        received_at: '2026-12-10T22:30:00+06:00',
        ts: '2026-12-10T22:30:00+06:00',
        type: 'SESSION_START',
        config: {
          night_start: '2026-12-10T22:30:00+06:00',
          night_end: '2026-12-11T04:00:00+06:00',
          hold_capacity_per_hour: 5,
          gap_timeout_ms: 1500,
          accounts: [{ account_id: 'A-113', customer_id: 'C-113', balance: 80000 }],
          rules: {
            version: 'R-1',
            default: { decision: 'APPROVE', reason: 'NONE' },
            rules: [
              {
                id: 'R-ATO-02',
                priority: 10,
                enabled: true,
                text: "If the customer's SIM was swapped 60 minutes ago or less, and it's a transfer to a payee they have never paid before, and on top of both of those either the amount is 50000 Taka or more or the account has already sent 1 or more outgoing payments (transfers, MFS cash-outs, card payments or bill payments) in the 10 minutes before this one, then decline it as an account takeover, freeze the account, and don't check any further rules.",
              },
            ],
          },
        },
      },
      body: { decision: 'ACK', reason_codes: ['NONE'], matched_rules: [], actions: [] },
    },
    {
      wave: 'seq',
      status: 200,
      event: {
        session_id: 'S-014',
        seq: 2,
        received_at: '2026-12-10T22:40:02+06:00',
        ts: '2026-12-10T22:40:00+06:00',
        type: 'LOGIN',
        customer: {
          id: 'C-113',
          segment: 'SALARIED',
          age_band: '26-35',
          avg_monthly_out: 30000,
          home_geo: 'Rajshahi',
          account_age_days: 1460,
          last_active_days: 1,
        },
        device_id: 'D-ff02',
        geo: 'Dhaka',
        success: false,
      },
      body: { decision: 'ACK', reason_codes: ['NONE'], matched_rules: [], actions: [] },
    },
    {
      wave: 'ooo',
      block: 0,
      status: 200,
      event: {
        session_id: 'S-014',
        seq: 3,
        received_at: '2026-12-10T23:06:10+06:00',
        ts: '2026-12-10T23:03:00+06:00',
        type: 'LOGIN',
        customer: {
          id: 'C-113',
          segment: 'SALARIED',
          age_band: '26-35',
          avg_monthly_out: 30000,
          home_geo: 'Rajshahi',
          account_age_days: 1460,
          last_active_days: 1,
        },
        device_id: 'D-ff02',
        geo: 'Dhaka',
        success: false,
      },
      body: { decision: 'ACK', reason_codes: ['NONE'], matched_rules: [], actions: [] },
    },
    {
      wave: 'ooo',
      block: 0,
      status: 200,
      event: {
        session_id: 'S-014',
        seq: 4,
        received_at: '2026-12-10T23:05:04+06:00',
        ts: '2026-12-10T23:05:00+06:00',
        type: 'SIM_SWAP',
        customer: {
          id: 'C-113',
          segment: 'SALARIED',
          age_band: '26-35',
          avg_monthly_out: 30000,
          home_geo: 'Rajshahi',
          account_age_days: 1460,
          last_active_days: 1,
        },
      },
      body: { decision: 'ACK', reason_codes: ['NONE'], matched_rules: [], actions: [] },
    },
    {
      wave: 'seq',
      status: 200,
      event: {
        session_id: 'S-014',
        seq: 5,
        received_at: '2026-12-10T23:10:00+06:00',
        ts: '2026-12-10T23:10:00+06:00',
        type: 'RULES_UPDATE',
        rules: {
          version: 'R-2',
          default: { decision: 'APPROVE', reason: 'NONE' },
          rules: [
            {
              id: 'R-ATO-02',
              priority: 10,
              enabled: true,
              text: "Decline it as an account takeover and freeze the account when three things come together: the customer's latest SIM swap was 60 minutes ago or less, it's a transfer to a payee this customer has never paid before, and either the amount is at least 50000 Taka or this account already made at least 1 outgoing payment (a transfer, MFS cash-out, card payment or bill payment) in the 10 minutes before this one. Once that matches, don't check any further rules.",
            },
            {
              id: 'R-ATO-03',
              priority: 20,
              enabled: true,
              text: 'If the customer has failed to log in 2 or more times in the 45 minutes before this event, and their SIM was swapped 60 minutes ago or less, hold it for the analysts as an account takeover, and keep checking the rest.',
            },
          ],
        },
      },
      body: { decision: 'ACK', reason_codes: ['NONE'], matched_rules: [], actions: [] },
    },
    {
      wave: 'seq',
      status: 200,
      event: {
        session_id: 'S-014',
        seq: 6,
        received_at: '2026-12-10T23:20:03+06:00',
        ts: '2026-12-10T23:20:00+06:00',
        type: 'TRANSFER',
        customer: {
          id: 'C-113',
          segment: 'SALARIED',
          age_band: '26-35',
          avg_monthly_out: 30000,
          home_geo: 'Rajshahi',
          account_age_days: 1460,
          last_active_days: 1,
        },
        account_id: 'A-113',
        rail: 'NPSB',
        device_id: 'D-ff02',
        geo: 'Dhaka',
        counterparty: {
          account_id: 'X-771',
          bank: 'Eastern Bank',
          name: 'Rakib Traders',
          first_seen: null,
        },
        amount: 15000,
        memo: 'invest bonus',
      },
      body: {
        decision: 'HOLD',
        reason_codes: ['ACCOUNT_TAKEOVER'],
        matched_rules: ['R-ATO-03'],
        actions: [],
        balance_after: 65000,
        facts: {
          'f.mins_since_sim_swap': 15,
          'counterparty.is_new': true,
          'f.out_count_10m': 0,
          'f.failed_logins_45m': 2,
        },
      },
    },
    {
      wave: 'seq',
      status: 200,
      event: {
        session_id: 'S-014',
        seq: 7,
        received_at: '2026-12-10T23:30:00+06:00',
        ts: '2026-12-10T23:30:00+06:00',
        type: 'SESSION_END',
      },
      body: { decision: 'ACK', reason_codes: ['NONE'], matched_rules: [], actions: [] },
    },
  ],
};

const TEMPLATES = {
  SESSION_START: NIGHT_0_PRESET.deliveries[0].event,
  LOGIN: NIGHT_0_PRESET.deliveries[1].event,
  SIM_SWAP: NIGHT_0_PRESET.deliveries[3].event,
  RULES_UPDATE: NIGHT_0_PRESET.deliveries[4].event,
  TRANSFER: NIGHT_0_PRESET.deliveries[5].event,
  ANALYST_VERDICT: {
    session_id: 'S-014',
    seq: 7,
    ts: '2026-12-10T23:25:00+06:00',
    received_at: '2026-12-10T23:25:00+06:00',
    type: 'ANALYST_VERDICT',
    ref_seq: 6,
    verdict: 'FRAUD',
  },
  SESSION_END: NIGHT_0_PRESET.deliveries[6].event,
};

let loadedNight = null;

const backendUrlInput = document.getElementById('backendUrl');
const checkHealthBtn = document.getElementById('checkHealthBtn');
const healthStatus = document.getElementById('healthStatus');
const loadNight0Btn = document.getElementById('loadNight0Btn');
const nightFileInput = document.getElementById('nightFileInput');
const runNightBtn = document.getElementById('runNightBtn');
const nightSummary = document.getElementById('nightSummary');
const resultsBody = document.getElementById('resultsBody');
const templateSelect = document.getElementById('templateSelect');
const eventPayload = document.getElementById('eventPayload');
const sendEventBtn = document.getElementById('sendEventBtn');
const manualHttpBadge = document.getElementById('manualHttpBadge');
const manualResponse = document.getElementById('manualResponse');

function baseUrl() {
  return backendUrlInput.value.trim().replace(/\/+$/, '');
}

eventPayload.value = JSON.stringify(TEMPLATES.SESSION_START, null, 2);

templateSelect.addEventListener('change', () => {
  const tpl = TEMPLATES[templateSelect.value];
  if (tpl) eventPayload.value = JSON.stringify(tpl, null, 2);
});

checkHealthBtn.addEventListener('click', async () => {
  healthStatus.textContent = 'Checking...';
  healthStatus.className = 'status-pill warn';
  const t0 = performance.now();
  try {
    const res = await fetch(`${baseUrl()}/health`);
    const data = await res.json();
    const ms = Math.round(performance.now() - t0);
    if (res.ok && data.status === 'ok') {
      healthStatus.textContent = `OK (${ms}ms)`;
      healthStatus.className = 'status-pill ok';
    } else {
      healthStatus.textContent = `HTTP ${res.status}`;
      healthStatus.className = 'status-pill err';
    }
  } catch (err) {
    healthStatus.textContent = 'Unreachable';
    healthStatus.className = 'status-pill err';
  }
});

function setLoadedNight(night) {
  loadedNight = night;
  runNightBtn.disabled = false;
  nightSummary.textContent = `Loaded night "${night.night || 'Custom'}" with ${night.deliveries.length} deliveries. Click "Run Full Night (with OOO)" to test.`;
}

loadNight0Btn.addEventListener('click', () => {
  // Clone with fresh session_id timestamp suffix so re-runs don't hit old session state
  const copy = JSON.parse(JSON.stringify(NIGHT_0_PRESET));
  const suffix = String(Date.now()).slice(-4);
  const newSessionId = `S-014-${suffix}`;
  copy.deliveries.forEach((d) => {
    d.event.session_id = newSessionId;
  });
  setLoadedNight(copy);
});

nightFileInput.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const json = JSON.parse(text);
    setLoadedNight(json);
  } catch {
    alert('Invalid JSON file.');
  }
});

function deepEqual(a, b) {
  if (a === b) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    return a.length === b.length && a.every((v, i) => deepEqual(v, b[i]));
  }
  const ka = Object.keys(a).sort();
  const kb = Object.keys(b).sort();
  return deepEqual(ka, kb) && ka.every((k) => deepEqual(a[k], b[k]));
}

function checkMatch(expected, actual) {
  if (!expected || !expected.body) return true;
  if (actual.status !== expected.status) return false;
  const eb = expected.body;
  const ab = actual.body;
  if ('error' in eb) return eb.error === ab.error;
  if (eb.decision !== ab.decision) return false;
  if (!deepEqual(eb.reason_codes, ab.reason_codes)) return false;
  if (!deepEqual(eb.matched_rules, ab.matched_rules)) return false;
  if (!deepEqual(eb.actions, ab.actions)) return false;
  if ('balance_after' in eb && eb.balance_after !== ab.balance_after) return false;
  if ('facts' in eb && !deepEqual(eb.facts, ab.facts)) return false;
  return true;
}

async function postEvent(evt) {
  const res = await fetch(`${baseUrl()}/decide`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(evt),
  });
  const body = await res.json();
  return { status: res.status, body };
}

runNightBtn.addEventListener('click', async () => {
  if (!loadedNight) return;
  runNightBtn.disabled = true;
  resultsBody.innerHTML = '';
  const rows = [];
  const deliveries = loadedNight.deliveries;

  let i = 0;
  while (i < deliveries.length) {
    const d = deliveries[i];
    if (d.wave === 'ooo') {
      const blockId = d.block;
      const batch = [];
      while (i < deliveries.length && deliveries[i].wave === 'ooo' && deliveries[i].block === blockId) {
        batch.push(deliveries[i]);
        i++;
      }
      const batchRes = await Promise.all(
        batch.map(
          (item, idx) =>
            new Promise((resolve) => {
              setTimeout(async () => {
                const actual = await postEvent(item.event);
                resolve({ expected: item, actual });
              }, idx * 30);
            }),
        ),
      );
      rows.push(...batchRes);
    } else {
      const actual = await postEvent(d.event);
      rows.push({ expected: d, actual });
      i++;
    }
  }

  let passCount = 0;
  for (const { expected, actual } of rows) {
    const ok = checkMatch(expected, actual);
    if (ok) passCount++;
    const b = actual.body;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${expected.event.seq}</td>
      <td class="mono">${expected.event.type}</td>
      <td>${expected.wave || 'seq'}</td>
      <td>${actual.status}</td>
      <td><span class="status-pill ${b.decision === 'DECLINE' ? 'err' : b.decision === 'HOLD' ? 'warn' : 'ok'}">${b.decision || b.error}</span></td>
      <td class="mono">${JSON.stringify(b.reason_codes || [])}</td>
      <td class="mono">${JSON.stringify(b.matched_rules || [])}</td>
      <td class="mono">${b.balance_after ?? '—'}</td>
      <td class="mono">${b.facts ? JSON.stringify(b.facts) : '—'}</td>
      <td><span class="status-pill ${ok ? 'ok' : 'err'}">${ok ? 'PASS' : 'FAIL'}</span></td>
    `;
    resultsBody.appendChild(tr);
  }

  nightSummary.textContent = `Completed ${rows.length} deliveries: ${passCount}/${rows.length} matched expected responses.`;
  runNightBtn.disabled = false;
});

sendEventBtn.addEventListener('click', async () => {
  try {
    const parsed = JSON.parse(eventPayload.value);
    const actual = await postEvent(parsed);
    manualHttpBadge.textContent = `HTTP ${actual.status}`;
    manualHttpBadge.className = `status-pill ${actual.status === 200 ? 'ok' : 'err'}`;
    manualResponse.textContent = JSON.stringify(actual.body, null, 2);
  } catch (err) {
    manualHttpBadge.textContent = 'Error';
    manualHttpBadge.className = 'status-pill err';
    manualResponse.textContent = String(err);
  }
});

