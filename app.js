/* ============================================================
   PO TRACKER — APPLICATION LOGIC
   ============================================================ */

// ──────────────────────────────────────────────
// STATE
// ──────────────────────────────────────────────
const STATE_KEY = 'po_tracker_data';

function loadState() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function saveState() {
  localStorage.setItem(STATE_KEY, JSON.stringify(appState));
}

// Default demo data
const DEFAULT_STATE = {
  users: [
    { id: 'u1', name: 'Priya Sharma',    role: 'manager',  stage: null,  pin: '1234' },
    { id: 'u2', name: 'Rahul Mehta',     role: 'approver', stage: 'TSH', pin: '2222' },
    { id: 'u3', name: 'Anita Kulkarni',  role: 'approver', stage: 'RSH', pin: '3333' },
    { id: 'u4', name: 'Dev Nair',        role: 'approver', stage: 'ZSH', pin: '4444' },
  ],
  stages: [
    { code: 'TSH', label: 'Territory Sales Head' },
    { code: 'RSH', label: 'Regional Sales Head' },
    { code: 'ZSH', label: 'Zonal Sales Head' },
  ],
  pos: [
    {
      id: 'po1',
      number: 'PO-2024-00145',
      vendor: 'Apex Supplies Pvt Ltd',
      amount: 1250000,
      date: '2024-11-20',
      notes: 'Branding material for Q4 campaign',
      stages: ['TSH', 'RSH', 'ZSH'],
      currentStageIndex: 1,
      status: 'active',
      history: [
        { stage: 'TSH', action: 'hold_confirmed', by: 'Rahul Mehta', timestamp: '2024-11-21T09:30:00', remark: 'PO received, processing.' },
      ],
      stageStatus: { TSH: 'confirmed', RSH: 'pending', ZSH: 'waiting' }
    },
    {
      id: 'po2',
      number: 'PO-2024-00178',
      vendor: 'Sharma Enterprises',
      amount: 580000,
      date: '2024-11-18',
      notes: 'Store display units',
      stages: ['TSH', 'RSH'],
      currentStageIndex: 0,
      status: 'active',
      history: [],
      stageStatus: { TSH: 'pending', RSH: 'waiting' }
    },
    {
      id: 'po3',
      number: 'PO-2024-00102',
      vendor: 'National Print Co.',
      amount: 2100000,
      date: '2024-11-10',
      notes: 'Annual branding refresh — print run',
      stages: ['TSH', 'RSH', 'ZSH'],
      currentStageIndex: 3,
      status: 'completed',
      history: [
        { stage: 'TSH', action: 'hold_confirmed', by: 'Rahul Mehta',    timestamp: '2024-11-11T10:15:00', remark: '' },
        { stage: 'RSH', action: 'hold_confirmed', by: 'Anita Kulkarni', timestamp: '2024-11-13T14:00:00', remark: 'All good.' },
        { stage: 'ZSH', action: 'hold_confirmed', by: 'Dev Nair',       timestamp: '2024-11-15T11:30:00', remark: 'Approved and forwarded.' },
      ],
      stageStatus: { TSH: 'confirmed', RSH: 'confirmed', ZSH: 'confirmed' }
    },
    {
      id: 'po4',
      number: 'PO-2024-00189',
      vendor: 'Creative Hub Ltd',
      amount: 340000,
      date: '2024-11-22',
      notes: 'Promotional standees and banners',
      stages: ['TSH', 'RSH', 'ZSH'],
      currentStageIndex: 1,
      status: 'stalled',
      history: [
        { stage: 'TSH', action: 'no_hold', by: 'Rahul Mehta', timestamp: '2024-11-22T16:00:00', remark: 'Have not received this PO yet.' },
      ],
      stageStatus: { TSH: 'no_hold', RSH: 'waiting', ZSH: 'waiting' }
    },
  ]
};

let appState = loadState() || JSON.parse(JSON.stringify(DEFAULT_STATE));
let currentUser = null;
let selectedPO = null;      // for manager detail modal
let confirmPOId = null;     // for approver confirm modal
let confirmChoice = null;   // 'yes' or 'no'
let approverCurrentTab = 'pending';

// ──────────────────────────────────────────────
// UTILITIES
// ──────────────────────────────────────────────
function $(id) { return document.getElementById(id); }
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $(id).classList.add('active');
}
function formatCurrency(n) {
  if (!n && n !== 0) return '—';
  return '₹' + Number(n).toLocaleString('en-IN');
}
function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatDateTime(dt) {
  if (!dt) return '—';
  return new Date(dt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function uid() { return 'id_' + Math.random().toString(36).slice(2, 10); }

function getStageLabel(code) {
  const s = appState.stages.find(x => x.code === code);
  return s ? s.label : code;
}

// ──────────────────────────────────────────────
// LOGIN
// ──────────────────────────────────────────────
$('btn-login').addEventListener('click', handleLogin);
$('login-pin').addEventListener('keydown', e => { if (e.key === 'Enter') handleLogin(); });

function handleLogin() {
  const name = $('login-name').value.trim().toLowerCase();
  const pin  = $('login-pin').value.trim();
  const user = appState.users.find(u =>
    u.name.toLowerCase() === name && u.pin === pin
  );
  if (!user) {
    $('login-error').classList.remove('hidden');
    $('login-pin').value = '';
    return;
  }
  $('login-error').classList.add('hidden');
  currentUser = user;
  if (user.role === 'manager') {
    renderManagerDashboard();
    showScreen('screen-manager');
  } else {
    renderApproverDashboard();
    showScreen('screen-approver');
  }
}

$('btn-manager-logout').addEventListener('click', logout);
$('btn-approver-logout').addEventListener('click', logout);
function logout() {
  currentUser = null;
  $('login-name').value = '';
  $('login-pin').value = '';
  showScreen('screen-login');
}

// ──────────────────────────────────────────────
// SETUP SCREEN
// ──────────────────────────────────────────────
$('link-setup').addEventListener('click', e => { e.preventDefault(); renderSetup(); showScreen('screen-setup'); });
$('btn-setup-back').addEventListener('click', () => showScreen('screen-login'));
$('btn-setup-done').addEventListener('click', () => { saveState(); showScreen('screen-login'); });

function renderSetup() {
  renderUsersList();
  renderStagesList();
  $('form-add-user').classList.add('hidden');
  $('form-add-stage').classList.add('hidden');
}

// --- Users ---
$('btn-add-user').addEventListener('click', () => {
  $('form-add-user').classList.toggle('hidden');
});
$('new-user-role').addEventListener('change', function() {
  const si = $('new-user-stage');
  si.style.display = this.value === 'approver' ? 'block' : 'none';
  si.required = this.value === 'approver';
});
$('btn-cancel-user').addEventListener('click', () => $('form-add-user').classList.add('hidden'));

$('form-add-user').addEventListener('submit', e => {
  e.preventDefault();
  const name  = $('new-user-name').value.trim();
  const role  = $('new-user-role').value;
  const stage = $('new-user-stage').value.trim().toUpperCase();
  const pin   = $('new-user-pin').value.trim();
  if (!name || !pin) return alert('Name and PIN are required.');
  if (role === 'approver' && !stage) return alert('Stage code is required for approvers.');
  appState.users.push({ id: uid(), name, role, stage: role === 'approver' ? stage : null, pin });
  saveState();
  $('new-user-name').value = '';
  $('new-user-pin').value = '';
  $('new-user-stage').value = '';
  $('form-add-user').classList.add('hidden');
  renderUsersList();
});

function renderUsersList() {
  const el = $('users-list');
  el.innerHTML = '';
  appState.users.forEach(u => {
    const div = document.createElement('div');
    div.className = 'setup-list-item';
    div.innerHTML = `
      <div style="flex:1">
        <span class="item-label">${u.name}</span>
        <span class="item-sub"> · PIN: ${u.pin}${u.stage ? ' · ' + u.stage : ''}</span>
      </div>
      <span class="item-role ${u.role === 'manager' ? 'role-manager' : 'role-approver'}">${u.role === 'manager' ? 'Manager' : 'Approver'}</span>
      <button class="btn-delete-item" data-uid="${u.id}" title="Remove">✕</button>
    `;
    el.appendChild(div);
  });
  el.querySelectorAll('.btn-delete-item').forEach(btn => {
    btn.addEventListener('click', () => {
      appState.users = appState.users.filter(u => u.id !== btn.dataset.uid);
      saveState();
      renderUsersList();
    });
  });
}

// --- Stages ---
$('btn-add-stage').addEventListener('click', () => $('form-add-stage').classList.toggle('hidden'));
$('btn-cancel-stage').addEventListener('click', () => $('form-add-stage').classList.add('hidden'));

$('form-add-stage').addEventListener('submit', e => {
  e.preventDefault();
  const code  = $('new-stage-code').value.trim().toUpperCase();
  const label = $('new-stage-label').value.trim();
  if (!code || !label) return alert('Both code and label are required.');
  if (appState.stages.find(s => s.code === code)) return alert('Stage code already exists.');
  appState.stages.push({ code, label });
  saveState();
  $('new-stage-code').value = '';
  $('new-stage-label').value = '';
  $('form-add-stage').classList.add('hidden');
  renderStagesList();
});

function renderStagesList() {
  const el = $('stages-list');
  el.innerHTML = '';
  if (!appState.stages.length) {
    el.innerHTML = '<p style="font-size:.8rem;color:var(--color-text-muted)">No stages configured yet.</p>';
    return;
  }
  appState.stages.forEach((s, i) => {
    const div = document.createElement('div');
    div.className = 'setup-list-item';
    div.innerHTML = `
      <span style="font-size:.75rem;font-weight:700;color:var(--color-text-muted);min-width:20px">${i + 1}</span>
      <div style="flex:1">
        <span class="item-label">${s.code}</span>
        <span class="item-sub"> — ${s.label}</span>
      </div>
      <button class="btn-delete-item" data-code="${s.code}" title="Remove">✕</button>
    `;
    el.appendChild(div);
  });
  el.querySelectorAll('.btn-delete-item').forEach(btn => {
    btn.addEventListener('click', () => {
      appState.stages = appState.stages.filter(s => s.code !== btn.dataset.code);
      saveState();
      renderStagesList();
    });
  });
}

// ──────────────────────────────────────────────
// MANAGER DASHBOARD
// ──────────────────────────────────────────────
function renderManagerDashboard(filter = {}) {
  $('manager-welcome').textContent = 'Hello, ' + currentUser.name;

  // Stats
  const total     = appState.pos.length;
  const active    = appState.pos.filter(p => p.status === 'active').length;
  const completed = appState.pos.filter(p => p.status === 'completed').length;
  const stalled   = appState.pos.filter(p => p.status === 'stalled').length;
  const pending   = appState.pos.filter(p => p.history.length === 0).length;

  $('manager-stats').innerHTML = `
    <div class="stat-card"><div class="stat-label">Total POs</div><div class="stat-value primary">${total}</div></div>
    <div class="stat-card"><div class="stat-label">In Progress</div><div class="stat-value warning">${active}</div></div>
    <div class="stat-card"><div class="stat-label">Completed</div><div class="stat-value success">${completed}</div></div>
    <div class="stat-card"><div class="stat-label">Stalled</div><div class="stat-value danger">${stalled}</div></div>
    <div class="stat-card"><div class="stat-label">Not Started</div><div class="stat-value neutral">${pending}</div></div>
  `;

  // List
  let pos = [...appState.pos];
  const search = ($('search-po').value || '').toLowerCase();
  const statusF = $('filter-status').value;
  if (search) pos = pos.filter(p => p.number.toLowerCase().includes(search) || p.vendor.toLowerCase().includes(search));
  if (statusF) pos = pos.filter(p => p.status === statusF);

  const listEl = $('po-list');
  listEl.innerHTML = '';

  if (!pos.length) {
    $('po-empty').classList.remove('hidden');
    listEl.classList.add('hidden');
    return;
  }
  $('po-empty').classList.add('hidden');
  listEl.classList.remove('hidden');

  pos.forEach(po => {
    const card = document.createElement('div');
    card.className = 'po-card';
    card.innerHTML = `
      <div class="po-card-header">
        <div>
          <div class="po-number">${po.number}</div>
          <div class="po-vendor">${po.vendor}</div>
        </div>
        <div class="po-card-meta">
          <span class="po-amount">${formatCurrency(po.amount)}</span>
          <span>${formatDate(po.date)}</span>
          <span class="po-status-badge ${getBadgeClass(po.status)}">${getStatusLabel(po)}</span>
        </div>
      </div>
      <div class="po-card-tracker">
        ${renderMiniTracker(po)}
      </div>
    `;
    card.addEventListener('click', () => openPODetail(po.id));
    listEl.appendChild(card);
  });
}

function getBadgeClass(status) {
  return { active: 'badge-active', completed: 'badge-completed', stalled: 'badge-stalled', pending: 'badge-pending' }[status] || 'badge-pending';
}

function getStatusLabel(po) {
  if (po.status === 'completed') return 'Completed';
  if (po.status === 'stalled')   return 'Stalled';
  if (po.history.length === 0)   return 'Not Started';
  const cur = po.stages[po.currentStageIndex];
  return cur ? 'At ' + cur : 'In Progress';
}

function renderMiniTracker(po) {
  const stages = po.stages;
  let html = '<div class="mini-tracker">';
  stages.forEach((code, i) => {
    const ss = po.stageStatus[code];
    let cls = 'waiting';
    let icon = (i + 1).toString();
    if (ss === 'confirmed') { cls = 'done'; icon = '✓'; }
    else if (ss === 'no_hold') { cls = 'no-hold'; icon = '✗'; }
    else if (i === po.currentStageIndex && po.status === 'active') { cls = 'active'; icon = (i+1).toString(); }

    const hist = po.history.filter(h => h.stage === code);
    const ts = hist.length ? formatShortTime(hist[hist.length - 1].timestamp) : '';

    html += `
      <div class="mini-stage ${cls}">
        <div class="stage-dot">${icon}</div>
        <div class="stage-label">${code}</div>
        ${ts ? `<div class="stage-time">${ts}</div>` : ''}
      </div>
    `;
  });
  html += '</div>';
  return html;
}

function formatShortTime(dt) {
  if (!dt) return '';
  return new Date(dt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

// Search + filter live
$('search-po').addEventListener('input', () => renderManagerDashboard());
$('filter-status').addEventListener('change', () => renderManagerDashboard());

// ──────────────────────────────────────────────
// REGISTER PO MODAL
// ──────────────────────────────────────────────
function openRegisterPO() {
  // Pre-fill date
  $('rpo-date').value = new Date().toISOString().split('T')[0];
  $('rpo-number').value = '';
  $('rpo-vendor').value = '';
  $('rpo-amount').value = '';
  $('rpo-notes').value = '';
  renderStagesSelector();
  $('modal-register-po').classList.remove('hidden');
}

function renderStagesSelector() {
  const el = $('rpo-stages-selector');
  el.innerHTML = '';
  el.dataset.selected = '[]';

  appState.stages.forEach(s => {
    const chip = document.createElement('div');
    chip.className = 'stage-chip';
    chip.dataset.code = s.code;
    chip.innerHTML = `${s.code} <span style="font-size:.72rem;color:var(--color-text-muted)">— ${s.label}</span>`;
    chip.addEventListener('click', () => toggleStageChip(chip, s.code));
    el.appendChild(chip);
  });
}

let selectedStageOrder = [];
function toggleStageChip(chip, code) {
  if (chip.classList.contains('selected')) {
    chip.classList.remove('selected');
    chip.querySelector('.chip-order')?.remove();
    selectedStageOrder = selectedStageOrder.filter(c => c !== code);
  } else {
    selectedStageOrder.push(code);
    chip.classList.add('selected');
    const ord = document.createElement('span');
    ord.className = 'chip-order';
    ord.textContent = selectedStageOrder.length;
    chip.insertBefore(ord, chip.firstChild);
  }
}

$('btn-new-po').addEventListener('click', openRegisterPO);
$('btn-new-po-empty').addEventListener('click', openRegisterPO);
$('btn-close-register').addEventListener('click', () => $('modal-register-po').classList.add('hidden'));
$('btn-cancel-register').addEventListener('click', () => $('modal-register-po').classList.add('hidden'));

$('btn-save-register').addEventListener('click', () => {
  const number = $('rpo-number').value.trim();
  const vendor = $('rpo-vendor').value.trim();
  if (!number || !vendor) return alert('PO Number and Vendor are required.');
  if (!selectedStageOrder.length) return alert('Please select at least one approval stage.');

  const stageStatus = {};
  selectedStageOrder.forEach((c, i) => {
    stageStatus[c] = i === 0 ? 'pending' : 'waiting';
  });

  const newPO = {
    id: uid(),
    number,
    vendor,
    amount: parseFloat($('rpo-amount').value) || 0,
    date: $('rpo-date').value,
    notes: $('rpo-notes').value.trim(),
    stages: [...selectedStageOrder],
    currentStageIndex: 0,
    status: 'active',
    history: [],
    stageStatus
  };

  appState.pos.unshift(newPO);
  selectedStageOrder = [];
  saveState();
  $('modal-register-po').classList.add('hidden');
  renderManagerDashboard();
});

// ──────────────────────────────────────────────
// PO DETAIL MODAL
// ──────────────────────────────────────────────
function openPODetail(poId) {
  const po = appState.pos.find(p => p.id === poId);
  if (!po) return;
  selectedPO = po;

  $('detail-po-number').textContent = po.number;
  $('detail-po-vendor').textContent = po.vendor;

  // Meta
  $('detail-meta').innerHTML = `
    <div class="detail-meta-item"><div class="detail-meta-label">Vendor</div><div class="detail-meta-value">${po.vendor}</div></div>
    <div class="detail-meta-item"><div class="detail-meta-label">Amount</div><div class="detail-meta-value">${formatCurrency(po.amount)}</div></div>
    <div class="detail-meta-item"><div class="detail-meta-label">PO Date</div><div class="detail-meta-value">${formatDate(po.date)}</div></div>
    <div class="detail-meta-item"><div class="detail-meta-label">Status</div><div class="detail-meta-value">${getStatusLabel(po)}</div></div>
    ${po.notes ? `<div class="detail-meta-item" style="width:100%"><div class="detail-meta-label">Notes</div><div class="detail-meta-value" style="font-weight:400;font-size:.85rem">${po.notes}</div></div>` : ''}
  `;

  // Full tracker
  renderFullTracker(po);

  // History
  renderHistory(po);

  $('modal-po-detail').classList.remove('hidden');
}

function renderFullTracker(po) {
  const el = $('po-tracker');
  el.innerHTML = '';

  po.stages.forEach((code, i) => {
    const ss = po.stageStatus[code];
    let cls = 'waiting';
    let icon = '○';

    if (ss === 'confirmed')   { cls = 'done';    icon = '✓'; }
    else if (ss === 'no_hold') { cls = 'no-hold'; icon = '✗'; }
    else if (i === po.currentStageIndex && po.status !== 'completed') { cls = 'active'; icon = '●'; }

    const hist = po.history.filter(h => h.stage === code);
    const lastAct = hist.length ? hist[hist.length - 1] : null;

    let statusText = '';
    if (ss === 'confirmed')   statusText = 'Confirmed';
    else if (ss === 'no_hold') statusText = 'Not in possession';
    else if (cls === 'active') statusText = 'Awaiting confirmation';
    else if (cls === 'waiting') statusText = 'Waiting';

    const stage = document.createElement('div');
    stage.className = `tracker-stage ${cls}`;
    stage.innerHTML = `
      <div class="tracker-dot">${icon}</div>
      <div class="tracker-code">${code}</div>
      <div class="tracker-status-text">${statusText}</div>
      ${lastAct ? `<div class="tracker-timestamp">${formatShortTime(lastAct.timestamp)}</div>` : ''}
    `;
    el.appendChild(stage);
  });
}

function renderHistory(po) {
  const el = $('po-history');
  if (!po.history.length) {
    el.innerHTML = '<p style="font-size:.82rem;color:var(--color-text-muted)">No activity recorded yet.</p>';
    return;
  }
  el.innerHTML = '';
  [...po.history].reverse().forEach(h => {
    const isGood = h.action === 'hold_confirmed';
    const item = document.createElement('div');
    item.className = 'history-item';
    item.innerHTML = `
      <div class="history-dot ${isGood ? 'success' : 'danger'}"></div>
      <div class="history-content">
        <div class="history-main">
          <strong>${h.by}</strong> (${h.stage}) —
          ${isGood ? '✓ Confirmed possession' : '✗ Does not hold PO'}
        </div>
        ${h.remark ? `<div class="history-remark">"${h.remark}"</div>` : ''}
      </div>
      <div class="history-time">${formatDateTime(h.timestamp)}</div>
    `;
    el.appendChild(item);
  });
}

$('btn-close-detail').addEventListener('click', () => $('modal-po-detail').classList.add('hidden'));

// ──────────────────────────────────────────────
// APPROVER DASHBOARD
// ──────────────────────────────────────────────
function renderApproverDashboard(tab) {
  if (tab) approverCurrentTab = tab;
  $('approver-welcome').textContent = 'Hello, ' + currentUser.name;
  $('approver-stage-badge').textContent = currentUser.stage;
  $('approver-heading').textContent = 'Your POs — ' + currentUser.stage;
  $('approver-subheading').textContent = getStageLabel(currentUser.stage);

  // Tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === approverCurrentTab);
  });

  const myStage = currentUser.stage;
  let pos = appState.pos.filter(p => p.stages.includes(myStage));

  // Filter by tab
  if (approverCurrentTab === 'pending') {
    pos = pos.filter(p => p.stageStatus[myStage] === 'pending' && p.status !== 'completed');
  } else if (approverCurrentTab === 'confirmed') {
    pos = pos.filter(p => p.stageStatus[myStage] === 'confirmed' || p.stageStatus[myStage] === 'no_hold');
  } else if (approverCurrentTab === 'passed') {
    pos = pos.filter(p => {
      const idx = p.stages.indexOf(myStage);
      return idx < p.currentStageIndex || p.status === 'completed';
    });
  }

  const listEl = $('approver-po-list');
  listEl.innerHTML = '';

  if (!pos.length) {
    $('approver-empty').classList.remove('hidden');
    listEl.classList.add('hidden');
    return;
  }
  $('approver-empty').classList.add('hidden');
  listEl.classList.remove('hidden');

  pos.forEach(po => {
    const ss = po.stageStatus[myStage];
    const card = document.createElement('div');
    card.className = 'approver-po-card';
    card.innerHTML = `
      <div class="approver-po-info">
        <div class="approver-po-number">${po.number}</div>
        <div class="approver-po-vendor">${po.vendor}</div>
        <div class="approver-po-meta">${formatCurrency(po.amount)} · Registered ${formatDate(po.date)}</div>
        ${po.notes ? `<div class="approver-po-meta" style="margin-top:.2rem;font-style:italic">"${po.notes}"</div>` : ''}
      </div>
      <div style="display:flex;align-items:center;gap:.75rem">
        ${ss === 'confirmed' ? `<span style="color:var(--color-success);font-size:.82rem;font-weight:600">✓ You confirmed possession</span>` : ''}
        ${ss === 'no_hold'   ? `<span style="color:var(--color-danger);font-size:.82rem;font-weight:600">✗ Not in your possession</span>` : ''}
        ${(ss === 'pending' || ss === 'waiting') && po.status !== 'completed'
          ? `<button class="btn btn-primary btn-sm btn-confirm-po" data-poid="${po.id}">Confirm Status</button>`
          : ''}
      </div>
    `;
    listEl.appendChild(card);
  });

  listEl.querySelectorAll('.btn-confirm-po').forEach(btn => {
    btn.addEventListener('click', () => openConfirmModal(btn.dataset.poid));
  });
}

// Tab switching
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => renderApproverDashboard(btn.dataset.tab));
});

// ──────────────────────────────────────────────
// CONFIRM MODAL
// ──────────────────────────────────────────────
function openConfirmModal(poId) {
  confirmPOId = poId;
  confirmChoice = null;
  const po = appState.pos.find(p => p.id === poId);
  if (!po) return;

  $('confirm-po-title').textContent = 'Confirm PO Status';
  $('confirm-po-info').innerHTML = `
    <strong>${po.number}</strong>
    <span>Vendor: ${po.vendor}</span><br>
    <span>Amount: ${formatCurrency(po.amount)} · Date: ${formatDate(po.date)}</span>
    ${po.notes ? `<br><span style="font-style:italic;font-size:.8rem">"${po.notes}"</span>` : ''}
  `;

  // Reset UI
  $('btn-yes-hold').classList.remove('selected');
  $('btn-no-hold').classList.remove('selected');
  $('confirm-remark').value = '';
  $('confirm-action-btns').classList.add('hidden');

  $('modal-confirm-po').classList.remove('hidden');
}

$('btn-yes-hold').addEventListener('click', () => selectConfirmChoice('yes'));
$('btn-no-hold').addEventListener('click', () => selectConfirmChoice('no'));

function selectConfirmChoice(choice) {
  confirmChoice = choice;
  $('btn-yes-hold').classList.toggle('selected', choice === 'yes');
  $('btn-no-hold').classList.toggle('selected', choice === 'no');
  $('confirm-action-btns').classList.remove('hidden');
}

$('btn-close-confirm').addEventListener('click', () => $('modal-confirm-po').classList.add('hidden'));
$('btn-cancel-confirm-action').addEventListener('click', () => $('modal-confirm-po').classList.add('hidden'));

$('btn-submit-confirm').addEventListener('click', () => {
  if (!confirmChoice) return;
  const po = appState.pos.find(p => p.id === confirmPOId);
  if (!po) return;

  const myStage = currentUser.stage;
  const remark  = $('confirm-remark').value.trim();
  const action  = confirmChoice === 'yes' ? 'hold_confirmed' : 'no_hold';

  // Record in history
  po.history.push({
    stage: myStage,
    action,
    by: currentUser.name,
    timestamp: new Date().toISOString(),
    remark
  });

  // Update stage status
  po.stageStatus[myStage] = confirmChoice === 'yes' ? 'confirmed' : 'no_hold';

  // If confirmed, advance to next stage
  if (confirmChoice === 'yes') {
    const idx = po.stages.indexOf(myStage);
    const nextIdx = idx + 1;
    if (nextIdx < po.stages.length) {
      po.currentStageIndex = nextIdx;
      po.stageStatus[po.stages[nextIdx]] = 'pending';
    } else {
      // All stages confirmed
      po.currentStageIndex = po.stages.length;
      po.status = 'completed';
    }
  } else {
    // Not holding — mark stalled
    po.status = 'stalled';
  }

  saveState();
  $('modal-confirm-po').classList.add('hidden');
  renderApproverDashboard();
});

// ──────────────────────────────────────────────
// INIT
// ──────────────────────────────────────────────
showScreen('screen-login');
