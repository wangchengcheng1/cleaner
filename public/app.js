/* ──────────────────────────────────────────
   C Drive Cleaner – app.js (ESM)
────────────────────────────────────────── */

// ── State ──
let ws = null;
let currentFiles   = [];   // displayed in table
let selectedPaths  = new Set();
let accumulatedFiles = [];

// Which scan-type checkboxes are checked
const checkedTypes = new Set();

// ── Scan type definitions ──
const SCAN_TYPES = [
  { key: 'wintemp',    label: 'Windows Temp',       icon: '🗃️', desc: 'C:\\Windows\\Temp' },
  { key: 'usertemp',   label: 'User Temp',           icon: '📁', desc: '%TEMP% folder' },
  { key: 'chrome',     label: 'Chrome Cache',        icon: '🌐', desc: 'Chrome browser cache' },
  { key: 'edge',       label: 'Edge Cache',          icon: '🔷', desc: 'Edge browser cache' },
  { key: 'firefox',    label: 'Firefox Cache',       icon: '🦊', desc: 'Firefox browser cache' },
  { key: 'wupdate',    label: 'Windows Update',      icon: '🔄', desc: 'Update download cache' },
  { key: 'logs',       label: 'System Logs',         icon: '📋', desc: 'Windows log files' },
  { key: 'prefetch',   label: 'Prefetch Files',      icon: '⚡', desc: 'Prefetch folder' },
  { key: 'thumbcache', label: 'Thumbnail Cache',     icon: '🖼️', desc: 'Explorer thumbnails' },
  { key: 'largefile',  label: 'Large Files (>50MB)', icon: '📦', desc: 'Common user directories' },
];

// ── DOM refs ──
const $ = id => document.getElementById(id);
const progressWrap   = $('progress-wrap');
const progressMsg    = $('progress-msg');
const progressFill   = $('progress-fill');
const resultsSection = $('results-section');
const fileListTBody  = $('file-list');
const btnDelete      = $('btn-delete');
const btnSelectAll   = $('btn-select-all');
const btnDeselectAll = $('btn-deselect-all');
const chkAll         = $('chk-all');
const selectedCount  = $('selected-count');
const selectedSummary= $('selected-summary');
const modalOverlay   = $('modal-overlay');
const btnScan        = $('btn-scan');

// ── Init ──
document.addEventListener('DOMContentLoaded', () => {
  buildScanGrid();
  fetchDisk();
  connectWS();

  $('btn-check-all').addEventListener('click',   () => setAllTypeChecks(true));
  $('btn-uncheck-all').addEventListener('click', () => setAllTypeChecks(false));
  btnScan.addEventListener('click', runSelectedScans);

  btnSelectAll.addEventListener('click', () => setAllChecked(true));
  btnDeselectAll.addEventListener('click', () => setAllChecked(false));
  chkAll.addEventListener('change', e => setAllChecked(e.target.checked));
  btnDelete.addEventListener('click', openDeleteModal);
  $('btn-cancel').addEventListener('click', closeModal);
  $('btn-confirm').addEventListener('click', confirmDelete);
  modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeModal(); });
});

// ── WebSocket ──
function connectWS() {
  const wsStatus = $('ws-status');
  ws = new WebSocket(`ws://${location.host}`);
  ws.onopen  = () => { wsStatus.textContent = '● Connected'; wsStatus.className = 'ws-badge connected'; };
  ws.onclose = () => {
    wsStatus.textContent = '● Disconnected';
    wsStatus.className = 'ws-badge disconnected';
    setTimeout(connectWS, 3000);
  };
  ws.onmessage = event => {
    const data = JSON.parse(event.data);
    if (data.type === 'progress') {
      progressMsg.textContent = data.message;
      progressFill.style.width = `${data.percent ?? 50}%`;
    }
  };
}

// ── Disk Info ──
async function fetchDisk() {
  try {
    const res = await fetch('/api/disk');
    const d   = await res.json();
    $('disk-used').textContent    = d.usedGB + ' GB';
    $('disk-free').textContent    = d.freeGB + ' GB';
    $('disk-total').textContent   = d.totalGB + ' GB';
    $('disk-percent').textContent = d.usedPercent + '%';
    $('disk-bar-fill').style.width = d.usedPercent + '%';
    $('donut-label-used').textContent = d.usedGB + 'GB';
    drawDonut(parseFloat(d.usedPercent));
  } catch (e) {
    console.error('Failed to load disk info:', e);
  }
}

// ── Donut Chart ──
function drawDonut(usedPercent) {
  const canvas = $('donut-chart');
  const ctx    = canvas.getContext('2d');
  const cx = 80, cy = 80, r = 60, lw = 18;
  const startAngle = -Math.PI / 2;
  const usedAngle  = (usedPercent / 100) * Math.PI * 2;

  ctx.clearRect(0, 0, 160, 160);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  ctx.lineWidth = lw;
  ctx.stroke();

  const grad = ctx.createLinearGradient(0, 0, 160, 160);
  grad.addColorStop(0, '#7c5af0');
  grad.addColorStop(1, '#3b82f6');
  ctx.beginPath();
  ctx.arc(cx, cy, r, startAngle, startAngle + usedAngle);
  ctx.strokeStyle = grad;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// ── Scan Grid (checkbox-based) ──
function buildScanGrid() {
  const grid = $('scan-grid');
  SCAN_TYPES.forEach(t => {
    const card = document.createElement('div');
    card.className = 'scan-card';
    card.id = `card-${t.key}`;

    // Checkbox in top-right; clicking card toggles it
    card.innerHTML = `
      <input type="checkbox" class="scan-card-check" id="chk-type-${t.key}" data-key="${t.key}" />
      <div class="scan-card-icon">${t.icon}</div>
      <div class="scan-card-label">${t.label}</div>
      <div class="scan-card-meta">${t.desc}</div>
      <div class="scan-card-result" id="result-${t.key}"></div>
    `;

    // Clicking the card body (not the checkbox itself) toggles the checkbox
    card.addEventListener('click', e => {
      const chk = card.querySelector('.scan-card-check');
      if (e.target !== chk) {
        chk.checked = !chk.checked;
        chk.dispatchEvent(new Event('change'));
      }
    });

    const chk = card.querySelector('.scan-card-check');
    chk.addEventListener('change', () => {
      if (chk.checked) {
        checkedTypes.add(t.key);
        card.classList.add('checked');
      } else {
        checkedTypes.delete(t.key);
        card.classList.remove('checked');
      }
      updateScanButton();
    });

    grid.appendChild(card);
  });
}

function setAllTypeChecks(checked) {
  document.querySelectorAll('.scan-card-check').forEach(chk => {
    chk.checked = checked;
    const key = chk.dataset.key;
    const card = $(`card-${key}`);
    if (checked) { checkedTypes.add(key); card.classList.add('checked'); }
    else         { checkedTypes.delete(key); card.classList.remove('checked'); }
  });
  updateScanButton();
}

function updateScanButton() {
  btnScan.disabled = checkedTypes.size === 0;
  btnScan.textContent = checkedTypes.size > 0
    ? `🔍 Scan Selected (${checkedTypes.size})`
    : '🔍 Scan Selected';
}

// ── Trigger scans for all checked types ──
let isScanning = false;

async function runSelectedScans() {
  if (isScanning || checkedTypes.size === 0) return;
  isScanning = true;
  btnScan.disabled = true;

  // Clear previous results
  accumulatedFiles = [];
  selectedPaths.clear();

  const typesToScan = SCAN_TYPES.filter(t => checkedTypes.has(t.key));

  for (const t of typesToScan) {
    await runScan(t.key);
  }

  isScanning = false;
  updateScanButton();
  fetchDisk();
}

async function runScan(type) {
  const card     = $(`card-${type}`);
  const resultEl = $(`result-${type}`);
  card.classList.add('scanning');
  card.classList.remove('done');
  resultEl.textContent = 'Scanning...';

  progressWrap.classList.remove('hidden');
  progressFill.style.width = '5%';

  try {
    const res  = await fetch('/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type }),
    });
    const data = await res.json();

    // Merge, avoid duplicates
    const existing = new Set(accumulatedFiles.map(f => f.path));
    accumulatedFiles = [...accumulatedFiles, ...data.files.filter(f => !existing.has(f.path))];

    renderFileList(accumulatedFiles);
    progressFill.style.width = '100%';
    setTimeout(() => progressWrap.classList.add('hidden'), 600);

    card.classList.remove('scanning');
    card.classList.add('done');
    resultEl.textContent = data.files.length > 0
      ? `${data.count} files · ${data.totalSizeFormatted}`
      : 'Nothing found';

  } catch (err) {
    card.classList.remove('scanning');
    resultEl.textContent = 'Scan failed';
    showToast('Scan failed: ' + err.message, 'error');
    progressWrap.classList.add('hidden');
  }
}

// ── Render File List ──
function renderFileList(files) {
  currentFiles = files;
  fileListTBody.innerHTML = '';

  if (files.length === 0) {
    fileListTBody.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:40px;color:var(--text-muted)">No files found</td></tr>';
    resultsSection.classList.remove('hidden');
    return;
  }

  files.forEach((f, i) => {
    const tr = document.createElement('tr');
    tr.id = `row-${i}`;
    const rawName  = f.path.split(/[\\/]/).pop();
    const filename = (() => { try { return decodeURIComponent(rawName); } catch { return rawName; } })();
    const dirPath  = f.path.substring(0, f.path.length - rawName.length);
    const mtime    = new Date(f.mtime).toLocaleString('en-US', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });

    tr.innerHTML = `
      <td class="col-check"><input type="checkbox" data-path="${escHtml(f.path)}" data-size="${f.size}" data-idx="${i}" /></td>
      <td class="file-path">
        ${escHtml(filename)}
        <small>${escHtml(dirPath)}</small>
      </td>
      <td class="col-size">${f.sizeFormatted}</td>
      <td class="col-date">${mtime}</td>
    `;

    const chk = tr.querySelector('input[type="checkbox"]');
    if (selectedPaths.has(f.path)) { chk.checked = true; tr.classList.add('selected'); }
    chk.addEventListener('change', e => toggleFile(e, f, tr));
    fileListTBody.appendChild(tr);
  });

  $('results-title').textContent  = 'Scan Results';
  $('results-count').textContent  = `${files.length} files`;
  $('results-size').textContent   = formatSize(files.reduce((s, f) => s + f.size, 0));
  resultsSection.classList.remove('hidden');
  updateSelectionUI();
}

// ── File Selection ──
function toggleFile(e, f, tr) {
  if (e.target.checked) { selectedPaths.add(f.path); tr.classList.add('selected'); }
  else                  { selectedPaths.delete(f.path); tr.classList.remove('selected'); }
  updateSelectionUI();
}

function setAllChecked(checked) {
  document.querySelectorAll('#file-list input[type="checkbox"]').forEach(chk => {
    const path = chk.dataset.path;
    chk.checked = checked;
    const tr = chk.closest('tr');
    if (checked) { selectedPaths.add(path); tr.classList.add('selected'); }
    else         { selectedPaths.delete(path); tr.classList.remove('selected'); }
  });
  chkAll.checked = checked;
  updateSelectionUI();
}

function updateSelectionUI() {
  const count   = selectedPaths.size;
  selectedCount.textContent = count;
  btnDelete.disabled = count === 0;

  const selFiles = currentFiles.filter(f => selectedPaths.has(f.path));
  const selSize  = selFiles.reduce((s, f) => s + f.size, 0);

  if (count > 0) {
    selectedSummary.classList.remove('hidden');
    $('sel-count').textContent = count;
    $('sel-size').textContent  = formatSize(selSize);
  } else {
    selectedSummary.classList.add('hidden');
  }
}

// ── Delete Modal ──
function openDeleteModal() {
  if (selectedPaths.size === 0) return;
  const selFiles = currentFiles.filter(f => selectedPaths.has(f.path));
  const selSize  = selFiles.reduce((s, f) => s + f.size, 0);
  $('modal-desc').innerHTML =
    `<strong>${selectedPaths.size}</strong> file(s) (total <strong>${formatSize(selSize)}</strong>) will be moved to the Recycle Bin. You can restore them at any time.`;
  modalOverlay.classList.remove('hidden');
}
function closeModal() { modalOverlay.classList.add('hidden'); }

async function confirmDelete() {
  closeModal();
  const paths = [...selectedPaths];

  // Show progress bar for deletion
  progressWrap.classList.remove('hidden');
  progressFill.style.width = '5%';
  progressMsg.textContent = `Moving ${paths.length} file(s) to Recycle Bin...`;
  btnDelete.disabled = true;

  try {
    const res  = await fetch('/api/clean', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paths }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Server error ${res.status}`);
    }

    const data = await res.json();

    progressFill.style.width = '100%';
    progressMsg.textContent = `Done. ${data.successCount} moved, ${data.failedCount} skipped.`;
    setTimeout(() => progressWrap.classList.add('hidden'), 1500);

    // Remove successfully moved files from UI
    const successSet = new Set(data.success);
    accumulatedFiles = accumulatedFiles.filter(f => !successSet.has(f.path));
    selectedPaths.clear();
    renderFileList(accumulatedFiles);
    fetchDisk();

    if (data.failedCount > 0) {
      const sample = (data.failedSample || []).map(f => f.name).join(', ');
      const hint = sample ? ` (e.g. ${sample})` : '';
      showToast(
        `⚠️ ${data.successCount} moved · ${data.failedCount} skipped${hint} — files may be in use`,
        'error'
      );
    } else {
      showToast(`✅ ${data.successCount} file(s) moved to Recycle Bin`, 'success');
    }
  } catch (err) {
    progressWrap.classList.add('hidden');
    showToast('❌ Delete failed: ' + err.message, 'error');
    console.error('Delete error:', err);
  }
}

// ── Toast ──

let toastTimer = null;
function showToast(msg, type = '') {
  const t = $('toast');
  t.textContent = msg;
  t.className = `toast show${type ? ' ' + type : ''}`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.classList.remove('show'); t.classList.add('hidden'); }, 3500);
}

// ── Helpers ──
function formatSize(bytes) {
  if (bytes < 1024)       return `${bytes} B`;
  if (bytes < 1024 ** 2)  return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3)  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
