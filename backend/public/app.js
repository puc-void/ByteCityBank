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

const toastContainer = document.getElementById('toastContainer');
const backendUrlInput = document.getElementById('backendUrl');
const checkHealthBtn = document.getElementById('checkHealthBtn');
const healthStatus = document.getElementById('healthStatus');
const runJudgeSuiteBtn = document.getElementById('runJudgeSuiteBtn');
const judgeProgressWrap = document.getElementById('judgeProgressWrap');
const judgeProgressBar = document.getElementById('judgeProgressBar');
const judgeBody = document.getElementById('judgeBody');
const dimensionPills = document.getElementById('dimensionPills');
const statChecks = document.getElementById('statChecks');
const statNights = document.getElementById('statNights');
const statLatency = document.getElementById('statLatency');
const statSla = document.getElementById('statSla');
const dropZone = document.getElementById('dropZone');
const nightFileInput = document.getElementById('nightFileInput');
const uploadProgressWrap = document.getElementById('uploadProgressWrap');
const uploadProgressBar = document.getElementById('uploadProgressBar');
const autoRunToggle = document.getElementById('autoRunToggle');
const loadNight0Btn = document.getElementById('loadNight0Btn');
const runNightBtn = document.getElementById('runNightBtn');
const nightSummary = document.getElementById('nightSummary');
const resultsBody = document.getElementById('resultsBody');
const templateSelect = document.getElementById('templateSelect');
const eventPayload = document.getElementById('eventPayload');
const sendEventBtn = document.getElementById('sendEventBtn');
const manualHttpBadge = document.getElementById('manualHttpBadge');
const manualResponse = document.getElementById('manualResponse');

function showToast(msg, type = 'ok') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  toastContainer.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function baseUrl() {
  return backendUrlInput.value.trim().replace(/\/+$/, '');
}

if (window.location.protocol.startsWith('http')) {
  backendUrlInput.value = window.location.origin;
}

eventPayload.value = JSON.stringify(TEMPLATES.SESSION_START, null, 2);

templateSelect.addEventListener('change', () => {
  const tpl = TEMPLATES[templateSelect.value];
  if (tpl) eventPayload.value = JSON.stringify(tpl, null, 2);
});

async function postEventTimed(evt) {
  const t0 = performance.now();
  const res = await fetch(`${baseUrl()}/decide`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(evt),
  });
  const body = await res.json();
  const ms = Math.round(performance.now() - t0);
  return { status: res.status, body, ms };
}

async function checkHealth(silent = false) {
  healthStatus.innerHTML = '<span class="pulse-dot"></span> Checking...';
  healthStatus.className = 'status-pill warn';
  const t0 = performance.now();
  try {
    const res = await fetch(`${baseUrl()}/health`);
    const data = await res.json();
    const ms = Math.round(performance.now() - t0);
    if (res.ok && data.status === 'ok') {
      healthStatus.innerHTML = `<span class="pulse-dot"></span> OK (${ms}ms)`;
      healthStatus.className = 'status-pill ok';
      if (!silent) showToast(`Backend connected (${ms}ms)`, 'ok');
    } else {
      healthStatus.textContent = `HTTP ${res.status}`;
      healthStatus.className = 'status-pill err';
      showToast(`Health check failed: HTTP ${res.status}`, 'err');
    }
  } catch {
    healthStatus.textContent = 'Unreachable';
    healthStatus.className = 'status-pill err';
    showToast('Backend unreachable', 'err');
  }
}

checkHealthBtn.addEventListener('click', () => checkHealth(false));

function setLoadedNight(night, sourceName = 'Night JSON') {
  loadedNight = night;
  runNightBtn.disabled = false;
  nightSummary.textContent = `Loaded "${night.night || sourceName}" (${night.deliveries.length} deliveries). Ready to execute.`;
}

loadNight0Btn.addEventListener('click', () => {
  const copy = JSON.parse(JSON.stringify(NIGHT_0_PRESET));
  const suffix = String(Date.now()).slice(-4);
  const newSessionId = `S-014-${suffix}`;
  copy.deliveries.forEach((d) => {
    d.event.session_id = newSessionId;
  });
  setLoadedNight(copy, 'Night 0');
  showToast('Night 0 (P-03) loaded with fresh session ID', 'ok');
  if (autoRunToggle.checked) {
    void executeLoadedNight();
  }
});

async function handleFileUpload(file) {
  if (!file) return;
  uploadProgressWrap.classList.remove('hidden');
  uploadProgressBar.style.width = '25%';

  try {
    const text = await file.text();
    uploadProgressBar.style.width = '70%';
    const parsed = JSON.parse(text);
    if (!parsed || !Array.isArray(parsed.deliveries)) {
      throw new Error('Missing deliveries array');
    }
    await new Promise((r) => setTimeout(r, 180));
    uploadProgressBar.style.width = '100%';
    setLoadedNight(parsed, file.name);
    showToast(`Uploaded ${file.name} (${parsed.deliveries.length} deliveries)`, 'ok');

    setTimeout(() => {
      uploadProgressWrap.classList.add('hidden');
      uploadProgressBar.style.width = '0%';
    }, 500);

    if (autoRunToggle.checked) {
      await executeLoadedNight();
    }
  } catch (err) {
    uploadProgressWrap.classList.add('hidden');
    uploadProgressBar.style.width = '0%';
    showToast(`Upload failed: ${err.message}`, 'err');
  }
}

dropZone.addEventListener('click', () => nightFileInput.click());
dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('dragover');
});
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('dragover');
  const file = e.dataTransfer?.files?.[0];
  void handleFileUpload(file);
});
nightFileInput.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  void handleFileUpload(file);
  nightFileInput.value = '';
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

async function executeLoadedNight() {
  if (!loadedNight) return;
  runNightBtn.disabled = true;
  runNightBtn.innerHTML = '<span class="spinner"></span> Running...';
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
                const actual = await postEventTimed(item.event);
                resolve({ expected: item, actual });
              }, idx * 30);
            }),
        ),
      );
      rows.push(...batchRes);
    } else {
      const actual = await postEventTimed(d.event);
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
  showToast(`Night replay finished: ${passCount}/${rows.length} passed`, passCount === rows.length ? 'ok' : 'err');
  runNightBtn.disabled = false;
  runNightBtn.textContent = 'Run Night (with OOO)';
}

runNightBtn.addEventListener('click', () => void executeLoadedNight());

// Judge Multi-Night Concurrent Stress Suite
runJudgeSuiteBtn.addEventListener('click', async () => {
  runJudgeSuiteBtn.disabled = true;
  runJudgeSuiteBtn.innerHTML = '<span class="spinner"></span> Running 5 Parallel Nights...';
  judgeProgressWrap.classList.remove('hidden');
  judgeProgressBar.style.width = '15%';
  judgeBody.innerHTML = '<tr><td colspan="6" class="empty">Executing concurrent nights against backend...</td></tr>';

  const tag = String(Date.now()).slice(-5);

  const makeCust = (id = 'C-1') => ({
    id,
    segment: 'SALARIED',
    age_band: '26-35',
    account_age_days: 400,
    last_active_days: 1,
    avg_monthly_out: 25000,
    home_geo: 'Dhaka',
  });

  const makeTr = (sessionId, seq, ts, amount, extra = {}) => ({
    session_id: sessionId,
    seq,
    type: 'TRANSFER',
    ts,
    received_at: ts,
    customer: makeCust(),
    account_id: 'A-1',
    amount,
    rail: 'NPSB',
    device_id: 'D-1',
    geo: 'Dhaka',
    counterparty: { account_id: 'X-1', bank: 'City Bank', name: 'Payee', first_seen: null },
    memo: 'test',
    ...extra,
  });

  let completedNights = 0;
  const trackProgress = (res) => {
    completedNights++;
    judgeProgressBar.style.width = `${Math.round((completedNights / 5) * 100)}%`;
    return res;
  };

  async function runNight1() {
    const sid = `J-N0-${tag}`;
    let passed = 0;
    const latencies = [];
    const deliveries = JSON.parse(JSON.stringify(NIGHT_0_PRESET.deliveries));
    deliveries.forEach((d) => (d.event.session_id = sid));

    const r1 = await postEventTimed(deliveries[0].event);
    latencies.push(r1.ms);
    if (checkMatch(deliveries[0], r1)) passed++;
    const r2 = await postEventTimed(deliveries[1].event);
    latencies.push(r2.ms);
    if (checkMatch(deliveries[1], r2)) passed++;
    const [r4, r3] = await Promise.all([
      postEventTimed(deliveries[3].event),
      new Promise((res) => setTimeout(async () => res(await postEventTimed(deliveries[2].event)), 30)),
    ]);
    latencies.push(r4.ms, r3.ms);
    if (checkMatch(deliveries[3], r4)) passed++;
    if (checkMatch(deliveries[2], r3)) passed++;
    for (const idx of [4, 5, 6]) {
      const r = await postEventTimed(deliveries[idx].event);
      latencies.push(r.ms);
      if (checkMatch(deliveries[idx], r)) passed++;
    }
    return trackProgress({ name: 'Night 0 (OOO + Rules + Facts)', sid, total: 7, passed, latencies });
  }

  async function runNight2RushHour() {
    const sid = `J-RUSH-${tag}`;
    let passed = 0;
    const latencies = [];
    const r1 = await postEventTimed({
      session_id: sid,
      seq: 1,
      type: 'SESSION_START',
      ts: '2026-12-10T22:00:00+06:00',
      received_at: '2026-12-10T22:00:00+06:00',
      config: {
        night_start: '2026-12-10T22:00:00+06:00',
        night_end: '2026-12-11T04:00:00+06:00',
        hold_capacity_per_hour: 5,
        gap_timeout_ms: 1500,
        accounts: [{ account_id: 'A-1', customer_id: 'C-1', balance: 5000 }],
        rules: { version: 'V-1', default: { decision: 'APPROVE', reason: 'NONE' }, rules: [] },
      },
    });
    latencies.push(r1.ms);
    if (r1.status === 200) passed++;

    const burst = Array.from({ length: 10 }, (_, i) =>
      postEventTimed(makeTr(sid, i + 2, `2026-12-10T22:01:${String(i).padStart(2, '0')}+06:00`, 1000)),
    );
    const results = await Promise.all(burst);
    let approved = 0;
    let declined = 0;
    for (const r of results) {
      latencies.push(r.ms);
      if (r.body.decision === 'APPROVE') approved++;
      if (r.body.decision === 'DECLINE' && r.body.reason_codes?.[0] === 'INSUFFICIENT_FUNDS') declined++;
    }
    if (approved === 5 && declined === 5) passed += 10;
    return trackProgress({ name: 'Rush Hour (10 Concurrent Mutex)', sid, total: 11, passed, latencies });
  }

  async function runNight3OooIdempotency() {
    const sid = `J-OOO-${tag}`;
    let passed = 0;
    const latencies = [];
    const start = await postEventTimed({
      session_id: sid,
      seq: 1,
      type: 'SESSION_START',
      ts: '2026-12-10T22:00:00+06:00',
      received_at: '2026-12-10T22:00:00+06:00',
      config: {
        night_start: '2026-12-10T22:00:00+06:00',
        night_end: '2026-12-11T04:00:00+06:00',
        hold_capacity_per_hour: 5,
        gap_timeout_ms: 250,
        accounts: [{ account_id: 'A-1', customer_id: 'C-1', balance: 10000 }],
        rules: { version: 'V-1', default: { decision: 'APPROVE', reason: 'NONE' }, rules: [] },
      },
    });
    latencies.push(start.ms);
    if (start.status === 200) passed++;

    const t3 = makeTr(sid, 3, '2026-12-10T22:05:00+06:00', 1000);
    const r3 = await postEventTimed(t3);
    latencies.push(r3.ms);
    if (r3.status === 200 && r3.body.decision === 'APPROVE') passed++;

    const r2Stale = await postEventTimed(makeTr(sid, 2, '2026-12-10T22:02:00+06:00', 1000));
    latencies.push(r2Stale.ms);
    if (r2Stale.status === 409 && r2Stale.body.error === 'STALE_SEQ') passed++;

    const r3Dup = await postEventTimed(t3);
    latencies.push(r3Dup.ms);
    if (r3Dup.status === 200 && r3Dup.body.decision === 'APPROVE') passed++;

    const r3Mis = await postEventTimed(makeTr(sid, 3, '2026-12-10T22:05:00+06:00', 2000));
    latencies.push(r3Mis.ms);
    if (r3Mis.status === 409 && r3Mis.body.error === 'PAYLOAD_MISMATCH') passed++;

    return trackProgress({ name: 'OOO Timeout + STALE_SEQ + Idempotency', sid, total: 5, passed, latencies });
  }

  async function runNight4LedgerVerdictFreeze() {
    const sid = `J-LED-${tag}`;
    let passed = 0;
    const latencies = [];
    const r1 = await postEventTimed({
      session_id: sid,
      seq: 1,
      type: 'SESSION_START',
      ts: '2026-12-10T22:00:00+06:00',
      received_at: '2026-12-10T22:00:00+06:00',
      config: {
        night_start: '2026-12-10T22:00:00+06:00',
        night_end: '2026-12-11T04:00:00+06:00',
        hold_capacity_per_hour: 1,
        gap_timeout_ms: 1500,
        accounts: [
          { account_id: 'A-1', customer_id: 'C-1', balance: 10000 },
          { account_id: 'A-2', customer_id: 'C-2', balance: 2000 },
        ],
        rules: {
          version: 'V-1',
          default: { decision: 'APPROVE', reason: 'NONE' },
          rules: [
            {
              id: 'R-HOLD',
              priority: 10,
              enabled: true,
              text: "If it's a transfer to a payee they have never paid before, then hold it for the analysts as mule activity, and keep checking the rest.",
            },
          ],
        },
      },
    });
    latencies.push(r1.ms);
    if (r1.status === 200) passed++;

    const r2 = await postEventTimed(
      makeTr(sid, 2, '2026-12-10T22:05:00+06:00', 3000, {
        rail: 'INTERNAL',
        counterparty: { account_id: 'A-2', bank: 'Byte City Bank', name: 'C2', first_seen: null },
      }),
    );
    latencies.push(r2.ms);
    if (r2.body.decision === 'HOLD' && r2.body.balance_after === 7000) passed++;

    const r3 = await postEventTimed(makeTr(sid, 3, '2026-12-10T22:10:00+06:00', 1000));
    latencies.push(r3.ms);
    if (r3.body.decision === 'APPROVE' && r3.body.reason_codes?.[0] === 'HOLD_CAPACITY_EXCEEDED') passed++;

    const r4 = await postEventTimed({
      session_id: sid,
      seq: 4,
      type: 'ANALYST_VERDICT',
      ts: '2026-12-10T22:15:00+06:00',
      received_at: '2026-12-10T22:15:00+06:00',
      ref_seq: 2,
      verdict: 'LEGIT',
    });
    latencies.push(r4.ms);
    if (r4.body.decision === 'ACK') passed++;

    const r5 = await postEventTimed({
      session_id: sid,
      seq: 5,
      type: 'SALARY_CREDIT',
      ts: '2026-12-10T22:16:00+06:00',
      received_at: '2026-12-10T22:16:00+06:00',
      customer: makeCust('C-2'),
      account_id: 'A-2',
      amount: 500,
      source: 'Acme',
    });
    latencies.push(r5.ms);
    if (r5.body.balance_after === 5500) passed++;

    return trackProgress({ name: 'Ledger + Hold Capacity + Analyst Verdict', sid, total: 5, passed, latencies });
  }

  async function runNight5Validation() {
    const sid = `J-VAL-${tag}`;
    let passed = 0;
    const latencies = [];

    const uSess = await postEventTimed(makeTr(sid, 1, '2026-12-10T22:00:00+06:00', 100));
    latencies.push(uSess.ms);
    if (uSess.status === 400 && uSess.body.error === 'UNKNOWN_SESSION') passed++;

    const uType = await postEventTimed({
      session_id: sid,
      seq: 1,
      type: 'BOGUS_EVENT',
      ts: '2026-12-10T22:00:00+06:00',
      received_at: '2026-12-10T22:00:00+06:00',
    });
    latencies.push(uType.ms);
    if (uType.status === 400 && uType.body.error === 'UNKNOWN_TYPE') passed++;

    const badAmt = await postEventTimed(makeTr(sid, 1, '2026-12-10T22:00:00+06:00', -50));
    latencies.push(badAmt.ms);
    if (badAmt.status === 400 && badAmt.body.error === 'INVALID_FIELD') passed++;

    return trackProgress({ name: 'Validation (400 Errors)', sid, total: 3, passed, latencies });
  }

  const nightResults = await Promise.all([
    runNight1(),
    runNight2RushHour(),
    runNight3OooIdempotency(),
    runNight4LedgerVerdictFreeze(),
    runNight5Validation(),
  ]);

  judgeBody.innerHTML = '';
  let totalChecks = 0;
  let totalPassed = 0;
  const allLatencies = [];

  for (const nr of nightResults) {
    totalChecks += nr.total;
    totalPassed += nr.passed;
    allLatencies.push(...nr.latencies);
    const maxMs = Math.max(...nr.latencies);
    const ok = nr.passed === nr.total;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${nr.name}</td>
      <td class="mono">${nr.sid}</td>
      <td>${nr.total}</td>
      <td>${nr.passed} / ${nr.total}</td>
      <td class="mono">${maxMs} ms</td>
      <td><span class="status-pill ${ok ? 'ok' : 'err'}">${ok ? 'PASS' : 'FAIL'}</span></td>
    `;
    judgeBody.appendChild(tr);
  }

  const avgMs = Math.round(allLatencies.reduce((a, b) => a + b, 0) / allLatencies.length);
  const maxMs = Math.max(...allLatencies);
  statChecks.textContent = `${totalPassed} / ${totalChecks}`;
  statNights.textContent = String(nightResults.length);
  statLatency.textContent = `${avgMs}ms / ${maxMs}ms`;
  statSla.textContent = maxMs < 8000 ? 'PASS (< 8s)' : 'SLOW';
  statSla.className = `stat-value ${maxMs < 8000 ? 'ok-text' : 'err-text'}`;

  const dims = [
    'Facts & Features',
    'Rule Engine',
    'Concurrency',
    'OOO Handling',
    'Ledger',
    'Idempotency',
    'Validation',
    'Isolation',
  ];
  dimensionPills.innerHTML = dims
    .map((d) => `<span class="status-pill ${totalPassed === totalChecks ? 'ok' : 'warn'}">${d}</span>`)
    .join('');

  showToast(`Judge Suite: ${totalPassed}/${totalChecks} checks passed!`, totalPassed === totalChecks ? 'ok' : 'err');

  setTimeout(() => {
    judgeProgressWrap.classList.add('hidden');
    judgeProgressBar.style.width = '0%';
  }, 500);

  runJudgeSuiteBtn.disabled = false;
  runJudgeSuiteBtn.textContent = 'Run Full Judge Suite (5 Parallel Nights)';
});

sendEventBtn.addEventListener('click', async () => {
  try {
    const parsed = JSON.parse(eventPayload.value);
    const actual = await postEventTimed(parsed);
    manualHttpBadge.textContent = `HTTP ${actual.status} (${actual.ms}ms)`;
    manualHttpBadge.className = `status-pill ${actual.status === 200 ? 'ok' : 'err'}`;
    manualResponse.textContent = JSON.stringify(actual.body, null, 2);
  } catch (err) {
    manualHttpBadge.textContent = 'Error';
    manualHttpBadge.className = 'status-pill err';
    manualResponse.textContent = String(err);
  }
});

// Auto-confirm backend health on initial page load
void checkHealth(true);

