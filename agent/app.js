const API_URL = 'https://agrivault-api-486y.onrender.com';
let farmers = [];
let warehouses = [];
let currentIntake = {};
let deferredPrompt = null;

// ========== OFFLINE DETECTION ==========
function updateOnlineStatus() {
  const badge = document.getElementById('offlineBadge');
  if (navigator.onLine) {
    badge.classList.remove('show');
  } else {
    badge.classList.add('show');
  }
}
window.addEventListener('online', updateOnlineStatus);
window.addEventListener('offline', updateOnlineStatus);
updateOnlineStatus();

// ========== PWA INSTALL ==========
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredPrompt = e;
  document.getElementById('installBanner').classList.remove('hidden');
});

async function installPWA() {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  document.getElementById('installBanner').classList.add('hidden');
}

// Register service worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(console.error);
}

// ========== STORAGE ==========
function getPending() {
  return JSON.parse(localStorage.getItem('agrivault_pending') || '[]');
}
function addPending(record) {
  const pending = getPending();
  pending.push({ ...record, id: Date.now().toString(), createdAt: new Date().toISOString() });
  localStorage.setItem('agrivault_pending', JSON.stringify(pending));
}
function removePending(id) {
  const pending = getPending().filter(r => r.id !== id);
  localStorage.setItem('agrivault_pending', JSON.stringify(pending));
}
function clearPending() {
  localStorage.setItem('agrivault_pending', '[]');
}

// ========== API ==========
async function apiFetch(path, options = {}) {
  const url = `${API_URL}${path}`;
  try {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...options.headers },
      ...options,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error('API Error:', err.message);
    throw err;
  }
}

// ========== NAVIGATION ==========
function navigate(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`page-${page}`).classList.add('active');
  event.currentTarget.classList.add('active');

  if (page === 'home') loadHome();
  if (page === 'farmers') loadFarmers();
  if (page === 'sync') loadSync();
  if (page === 'intake') loadIntakeStep1();
}

// ========== HOME ==========
async function loadHome() {
  try {
    const [f, w, r] = await Promise.all([
      apiFetch('/farmers').catch(() => []),
      apiFetch('/warehouses').catch(() => []),
      apiFetch('/intake').catch(() => []),
    ]);
    farmers = f; warehouses = w;
    localStorage.setItem('agrivault_farmers', JSON.stringify(f));
    localStorage.setItem('agrivault_warehouses', JSON.stringify(w));
    document.getElementById('stat-farmers').textContent = f.length || 0;
    document.getElementById('stat-warehouses').textContent = w.length || 0;
    document.getElementById('stat-receipts').textContent = r.length || 0;
  } catch (e) {
    const cachedF = JSON.parse(localStorage.getItem('agrivault_farmers') || '[]');
    const cachedW = JSON.parse(localStorage.getItem('agrivault_warehouses') || '[]');
    farmers = cachedF; warehouses = cachedW;
    document.getElementById('stat-farmers').textContent = cachedF.length;
    document.getElementById('stat-warehouses').textContent = cachedW.length;
  }
  const pending = getPending();
  document.getElementById('stat-pending').textContent = pending.length;
  document.getElementById('sync-desc').textContent = `${pending.length} records waiting`;
}

// ========== INTAKE ==========
function loadIntakeStep1() {
  currentIntake = {};
  intakeNext(1);
  const farmerList = document.getElementById('farmer-list');
  farmerList.innerHTML = farmers.map(f => `
    <div class="select-row" data-farmer="${f.id}" onclick="selectFarmer('${f.id}', this)">
      <div class="select-text">${f.firstName} ${f.lastName}</div>
      <div class="select-sub">${f.village || ''}, ${f.district || ''}</div>
    </div>
  `).join('');

  const whList = document.getElementById('warehouse-list');
  whList.innerHTML = warehouses.map(w => `
    <div class="select-row" data-wh="${w.id}" onclick="selectWarehouse('${w.id}', this)">
      <div class="select-text">${w.warehouseName}</div>
      <div class="select-sub">Capacity: ${w.capacityKg}kg</div>
    </div>
  `).join('');
}

function selectFarmer(id, el) {
  currentIntake.farmerId = id;
  document.querySelectorAll('[data-farmer]').forEach(e => e.classList.remove('selected'));
  el.classList.add('selected');
}
function selectWarehouse(id, el) {
  currentIntake.warehouseId = id;
  document.querySelectorAll('[data-wh]').forEach(e => e.classList.remove('selected'));
  el.classList.add('selected');
}

function intakeNext(step) {
  document.getElementById('intake-step-1').classList.add('hidden');
  document.getElementById('intake-step-2').classList.add('hidden');
  document.getElementById('intake-step-3').classList.add('hidden');
  document.getElementById(`intake-step-${step}`).classList.remove('hidden');
  document.getElementById('intake-step-text').textContent = `Step ${step} of 3`;
  document.querySelectorAll('.step-dot').forEach((d, i) => d.classList.toggle('active', i < step));
}

function calculateGrade() {
  const moisture = parseFloat(document.getElementById('moisture').value) || 0;
  const broken = parseFloat(document.getElementById('broken').value) || 0;
  const foreign = parseFloat(document.getElementById('foreign').value) || 0;
  const chalky = parseFloat(document.getElementById('chalky').value) || 0;
  const immature = parseFloat(document.getElementById('immature').value) || 0;

  if (!moisture || !broken || !foreign || !chalky || !immature) {
    showToast('Fill all quality fields');
    return;
  }

  const grades = [];
  if (moisture <= 14) grades.push('A'); else if (moisture <= 16) grades.push('B'); else if (moisture <= 18) grades.push('C'); else grades.push('REJECT');
  if (broken <= 5) grades.push('A'); else if (broken <= 15) grades.push('B'); else if (broken <= 25) grades.push('C'); else grades.push('REJECT');
  if (foreign <= 0.5) grades.push('A'); else if (foreign <= 1) grades.push('B'); else if (foreign <= 2) grades.push('C'); else grades.push('REJECT');
  if (chalky <= 10) grades.push('A'); else if (chalky <= 20) grades.push('B'); else if (chalky <= 30) grades.push('C'); else grades.push('REJECT');
  if (immature <= 2) grades.push('A'); else if (immature <= 5) grades.push('B'); else if (immature <= 10) grades.push('C'); else grades.push('REJECT');

  const finalGrade = grades.includes('REJECT') ? 'REJECT' : grades.includes('C') ? 'C' : grades.includes('B') ? 'B' : 'A';
  const prices = { A: 2500, B: 2200, C: 1800, REJECT: 0 };
  const descriptions = {
    A: 'Premium quality — suitable for export',
    B: 'Standard quality — local market grade',
    C: 'Fair quality — processing grade',
    REJECT: 'Below standard — cannot be accepted'
  };

  currentIntake.grade = finalGrade;
  currentIntake.pricePerKg = prices[finalGrade];
  currentIntake.moisture = moisture;
  currentIntake.broken = broken;
  currentIntake.foreign = foreign;
  currentIntake.chalky = chalky;
  currentIntake.immature = immature;

  const boxClass = finalGrade === 'A' ? 'grade-a' : finalGrade === 'B' ? 'grade-b' : finalGrade === 'C' ? 'grade-c' : 'grade-reject';
  document.getElementById('grade-result').innerHTML = `
    <div class="grade-box ${boxClass}">
      <div class="grade-title">Grade ${finalGrade}</div>
      <div class="grade-price">Price: Le ${prices[finalGrade].toLocaleString()}/kg</div>
      <div class="grade-desc">${descriptions[finalGrade]}</div>
    </div>
  `;
  document.getElementById('btn-step2-next').disabled = false;
}

function intakeNext(step) {
  if (step === 2) {
    const gross = document.getElementById('gross-weight').value;
    const net = document.getElementById('net-weight').value;
    if (!currentIntake.farmerId || !currentIntake.warehouseId || !gross || !net) {
      showToast('Select farmer, warehouse, and enter weights');
      return;
    }
    currentIntake.grossWeight = parseFloat(gross);
    currentIntake.netWeight = parseFloat(net);
  }
  if (step === 3) {
    const farmer = farmers.find(f => f.id === currentIntake.farmerId);
    const wh = warehouses.find(w => w.id === currentIntake.warehouseId);
    document.getElementById('summary-content').innerHTML = `
      <div class="detail-row"><span class="detail-icon">👤</span><div><div class="detail-label">Farmer</div><div class="detail-value">${farmer?.firstName} ${farmer?.lastName}</div></div></div>
      <div class="detail-row"><span class="detail-icon">🏭</span><div><div class="detail-label">Warehouse</div><div class="detail-value">${wh?.warehouseName}</div></div></div>
      <div class="detail-row"><span class="detail-icon">⚖️</span><div><div class="detail-label">Gross Weight</div><div class="detail-value">${currentIntake.grossWeight} kg</div></div></div>
      <div class="detail-row"><span class="detail-icon">⚖️</span><div><div class="detail-label">Net Weight</div><div class="detail-value">${currentIntake.netWeight} kg</div></div></div>
      <div class="detail-row"><span class="detail-icon">🏆</span><div><div class="detail-label">Grade</div><div class="detail-value" style="color:#16a34a;font-weight:700">Grade ${currentIntake.grade}</div></div></div>
      <div class="detail-row"><span class="detail-icon">💰</span><div><div class="detail-label">Price/kg</div><div class="detail-value">Le ${currentIntake.pricePerKg?.toLocaleString()}</div></div></div>
    `;
  }
  document.getElementById('intake-step-1').classList.add('hidden');
  document.getElementById('intake-step-2').classList.add('hidden');
  document.getElementById('intake-step-3').classList.add('hidden');
  document.getElementById(`intake-step-${step}`).classList.remove('hidden');
  document.getElementById('intake-step-text').textContent = `Step ${step} of 3`;
  document.querySelectorAll('.step-dot').forEach((d, i) => d.classList.toggle('active', i < step));
}

async function saveReceipt() {
  const payload = {
    farmerId: currentIntake.farmerId,
    warehouseId: currentIntake.warehouseId,
    cropTypeCode: 'RICE',
    grossWeightKg: currentIntake.grossWeight,
    netWeightKg: currentIntake.netWeight,
    gradeName: currentIntake.grade,
    moisturePct: currentIntake.moisture,
    brokenGrainsPct: currentIntake.broken,
    foreignMatterPct: currentIntake.foreign,
    chalkyGrainsPct: currentIntake.chalky,
    immatureGrainsPct: currentIntake.immature,
    status: 'PENDING',
  };

  const btn = document.getElementById('btn-save');
  btn.disabled = true;
  btn.textContent = 'Saving...';

  try {
    await apiFetch('/intake', { method: 'POST', body: JSON.stringify(payload) });
    showToast('✅ Receipt saved to cloud!');
    setTimeout(() => navigate('home'), 1500);
  } catch (e) {
    addPending(payload);
    showToast('📴 Saved offline — will sync later');
    setTimeout(() => navigate('home'), 1500);
  }
  btn.disabled = false;
  btn.textContent = '💾 Save Receipt';
}

// ========== FARMERS ==========
function loadFarmers() {
  const cached = JSON.parse(localStorage.getItem('agrivault_farmers') || '[]');
  if (cached.length) farmers = cached;
  renderFarmers(farmers);
  document.getElementById('farmers-count').textContent = `${farmers.length} registered`;
  // Try fetch fresh
  apiFetch('/farmers').then(f => {
    farmers = f;
    localStorage.setItem('agrivault_farmers', JSON.stringify(f));
    renderFarmers(f);
    document.getElementById('farmers-count').textContent = `${f.length} registered`;
  }).catch(() => {});
}

function renderFarmers(list) {
  const container = document.getElementById('farmers-list');
  if (!list.length) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">🔍</div><div class="empty-title">No farmers found</div></div>`;
    return;
  }
  container.innerHTML = list.map(f => `
    <div class="list-item" onclick="showFarmerDetail('${f.id}')">
      <div class="avatar">${(f.firstName?.[0]||'')}${(f.lastName?.[0]||'')}</div>
      <div style="flex:1"><div class="list-name">${f.firstName} ${f.lastName}</div><div class="list-sub">${f.village||''}, ${f.district||''} • ${f.phoneNumber||''}</div></div>
      <span class="list-arrow">›</span>
    </div>
  `).join('');
}

function searchFarmers() {
  const term = document.getElementById('farmer-search').value.toLowerCase();
  const filtered = farmers.filter(f =>
    `${f.firstName} ${f.lastName}`.toLowerCase().includes(term) ||
    (f.phoneNumber||'').toLowerCase().includes(term) ||
    (f.village||'').toLowerCase().includes(term)
  );
  renderFarmers(filtered);
}

function showFarmerDetail(id) {
  const f = farmers.find(x => x.id === id);
  if (!f) return;
  document.getElementById('farmers-list').classList.add('hidden');
  document.getElementById('farmer-search').classList.add('hidden');
  document.getElementById('farmer-detail').classList.remove('hidden');
  document.getElementById('farmer-detail-card').innerHTML = `
    <div style="font-size:22px; font-weight:700; margin-bottom:16px;">${f.firstName} ${f.lastName}</div>
    <div class="detail-row"><span class="detail-icon">🆔</span><div><div class="detail-label">National ID</div><div class="detail-value">${f.nationalId || 'N/A'}</div></div></div>
    <div class="detail-row"><span class="detail-icon">📞</span><div><div class="detail-label">Phone</div><div class="detail-value">${f.phoneNumber || 'N/A'}</div></div></div>
    <div class="detail-row"><span class="detail-icon">📍</span><div><div class="detail-label">District</div><div class="detail-value">${f.district || 'N/A'}</div></div></div>
    <div class="detail-row"><span class="detail-icon">🏘️</span><div><div class="detail-label">Chiefdom</div><div class="detail-value">${f.chiefdom || 'N/A'}</div></div></div>
    <div class="detail-row"><span class="detail-icon">🏠</span><div><div class="detail-label">Village</div><div class="detail-value">${f.village || 'N/A'}</div></div></div>
  `;
}

function showFarmerList() {
  document.getElementById('farmers-list').classList.remove('hidden');
  document.getElementById('farmer-search').classList.remove('hidden');
  document.getElementById('farmer-detail').classList.add('hidden');
}

// ========== SYNC ==========
function loadSync() {
  const pending = getPending();
  document.getElementById('sync-count').textContent = `${pending.length} records pending`;
  const container = document.getElementById('sync-content');

  if (!pending.length) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">✅</div><div class="empty-title">All Caught Up!</div><div class="empty-sub">No pending records to sync.</div></div>`;
    return;
  }

  container.innerHTML = `<button class="sync-btn" onclick="syncAll()">📡 Upload ${pending.length} Record${pending.length>1?'s':''}</button>` +
    pending.map(r => `
      <div class="record-card">
        <div class="record-info">
          <div class="record-title">Receipt #${r.id.slice(-6)}</div>
          <div class="record-sub">${r.cropTypeCode} • ${r.netWeightKg}kg • Grade ${r.gradeName}</div>
          <div class="record-date">${new Date(r.createdAt).toLocaleString()}</div>
        </div>
        <button class="delete-btn" onclick="deletePending('${r.id}')">🗑️</button>
      </div>
    `).join('');
}

async function syncAll() {
  const pending = getPending();
  if (!pending.length) return;

  const btn = document.querySelector('.sync-btn');
  btn.textContent = 'Syncing...';
  btn.disabled = true;

  let success = 0;
  for (const record of pending) {
    try {
      await apiFetch('/intake', { method: 'POST', body: JSON.stringify(record) });
      removePending(record.id);
      success++;
    } catch (e) {
      console.error('Sync failed for', record.id);
    }
  }

  showToast(`${success} of ${pending.length} uploaded`);
  loadSync();
  loadHome();
}

function deletePending(id) {
  removePending(id);
  loadSync();
  loadHome();
}

// ========== UTILS ==========
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

// ========== INIT ==========
loadHome();
