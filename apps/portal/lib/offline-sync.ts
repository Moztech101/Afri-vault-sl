const OFFLINE_QUEUE_KEY = 'agri_offline_queue';        // old format, still read once
const OFFLINE_FARMERS_KEY = 'agri_offline_farmers';
const OFFLINE_RECEIPTS_KEY = 'agri_offline_receipts';
const OFFLINE_REJECTED_KEY = 'agri_offline_rejected';  // records the server refused
const OFFLINE_IDMAP_KEY = 'agri_offline_idmap';        // local farmer id -> real server id
const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

// ---------- small helpers ----------

function read(key: string): any[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function readMap(key: string): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(key) || '{}') || {};
  } catch {
    return {};
  }
}

// Returns false if the phone's storage is full instead of crashing
function write(key: string, value: any): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const newLocalId = () => 'local_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);

// ---------- saving while offline ----------

export function queueRequest(type: 'farmer' | 'receipt', data: any) {
  return type === 'farmer' ? saveOfflineFarmer(data) : saveOfflineReceipt(data);
}

// Returns the local id, or null if the phone has no storage space left
export function saveOfflineFarmer(farmer: any) {
  const farmers = read(OFFLINE_FARMERS_KEY);
  farmer.localId = newLocalId();
  farmer.createdOffline = true;
  farmers.push(farmer);
  return write(OFFLINE_FARMERS_KEY, farmers) ? farmer.localId : null;
}

export function saveOfflineReceipt(receipt: any) {
  const receipts = read(OFFLINE_RECEIPTS_KEY);
  receipt.localId = newLocalId();
  receipt.createdOffline = true;
  receipts.push(receipt);
  return write(OFFLINE_RECEIPTS_KEY, receipts) ? receipt.localId : null;
}

// ---------- counts and rejected list ----------

export function getOfflineCounts() {
  const farmers = read(OFFLINE_FARMERS_KEY);
  const receipts = read(OFFLINE_RECEIPTS_KEY);
  const oldQueue = read(OFFLINE_QUEUE_KEY).filter((q: any) => !q.synced);
  return {
    pending: farmers.length + receipts.length + oldQueue.length,
    farmers: farmers.length,
    receipts: receipts.length,
    rejected: read(OFFLINE_REJECTED_KEY).length,
  };
}

export function getRejected() {
  return read(OFFLINE_REJECTED_KEY);
}

export function clearRejected() {
  write(OFFLINE_REJECTED_KEY, []);
}

// ---------- syncing ----------

type PostResult = { ok: boolean; retry: boolean; data?: any; message?: string };

async function post(endpoint: string, body: any): Promise<PostResult> {
  try {
    const res = await fetch(`${API_URL}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    if (res.ok) return { ok: true, retry: false, data };

    const message = Array.isArray(data?.message) ? data.message.join(', ') : data?.message || `Error ${res.status}`;
    // 5xx / timeouts: the server may just be waking up, so try again later.
    // 4xx: the server refused the data itself, so retrying will never help.
    const retry = res.status >= 500 || res.status === 408 || res.status === 429;
    return { ok: false, retry, message };
  } catch {
    return { ok: false, retry: true, message: 'No connection' };
  }
}

function addRejected(type: 'farmer' | 'receipt', record: any, reason: string) {
  const list = read(OFFLINE_REJECTED_KEY);
  list.push({
    type,
    reason,
    label: record.fullName || record.cropType || 'Record',
    phone: record.phone || null,
    rejectedAt: Date.now(),
  });
  write(OFFLINE_REJECTED_KEY, list);
}

// Move anything from the old queue format into the two lists, once
function migrateOldQueue() {
  const old = read(OFFLINE_QUEUE_KEY).filter((q: any) => !q.synced);
  if (!old.length) return;
  const farmers = read(OFFLINE_FARMERS_KEY);
  const receipts = read(OFFLINE_RECEIPTS_KEY);
  for (const q of old) {
    const rec = { ...q.data, localId: newLocalId(), createdOffline: true };
    (q.type === 'farmer' ? farmers : receipts).push(rec);
  }
  write(OFFLINE_FARMERS_KEY, farmers);
  write(OFFLINE_RECEIPTS_KEY, receipts);
  write(OFFLINE_QUEUE_KEY, []);
}

export async function syncAll(): Promise<{ success: number; failed: number; rejected: number }> {
  migrateOldQueue();

  let success = 0;
  let failed = 0;
  let rejected = 0;

  const idMap = readMap(OFFLINE_IDMAP_KEY);
  const finished = new Set<string>();   // localIds that are done (uploaded or rejected)

  // 1) Farmers first, because receipts may belong to them
  const pendingFarmerIds = new Set<string>();
  for (const f of read(OFFLINE_FARMERS_KEY)) {
    const { localId, createdOffline, ...payload } = f;
    const r = await post('/farmers', payload);
    if (r.ok) {
      success++;
      finished.add(localId);
      if (r.data?.id) idMap[localId] = r.data.id;
    } else if (r.retry) {
      failed++;
      pendingFarmerIds.add(localId);
    } else {
      rejected++;
      finished.add(localId);
      addRejected('farmer', f, r.message || 'Rejected');
    }
  }
  write(OFFLINE_IDMAP_KEY, idMap);
  removeFinished(OFFLINE_FARMERS_KEY, finished);

  // 2) Receipts, swapping in the real farmer id when the farmer was saved offline
  const doneReceipts = new Set<string>();
  for (const rec of read(OFFLINE_RECEIPTS_KEY)) {
    const { localId, createdOffline, ...payload } = rec;

    if (typeof payload.farmerId === 'string' && payload.farmerId.startsWith('local_')) {
      const realId = idMap[payload.farmerId];
      if (realId) {
        payload.farmerId = realId;
      } else if (pendingFarmerIds.has(payload.farmerId)) {
        failed++;            // farmer not uploaded yet, so keep the receipt for next time
        continue;
      } else {
        rejected++;          // the farmer was refused, so this receipt can never upload
        doneReceipts.add(localId);
        addRejected('receipt', rec, 'Its farmer was not accepted by the server');
        continue;
      }
    }

    const r = await post('/intake-receipts', payload);
    if (r.ok) {
      success++;
      doneReceipts.add(localId);
    } else if (r.retry) {
      failed++;
    } else {
      rejected++;
      doneReceipts.add(localId);
      addRejected('receipt', rec, r.message || 'Rejected');
    }
  }
  removeFinished(OFFLINE_RECEIPTS_KEY, doneReceipts);

  return { success, failed, rejected };
}

// Re-read the list and drop only finished items, so records saved
// during the sync are never lost
function removeFinished(key: string, finished: Set<string>) {
  write(key, read(key).filter((x: any) => !finished.has(x.localId)));
}

export function isOnline() {
  return typeof navigator !== 'undefined' && navigator.onLine;
}
