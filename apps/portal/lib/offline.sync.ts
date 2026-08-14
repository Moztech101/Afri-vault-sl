const OFFLINE_QUEUE_KEY = 'agri_offline_queue';
const OFFLINE_FARMERS_KEY = 'agri_offline_farmers';
const OFFLINE_RECEIPTS_KEY = 'agri_offline_receipts';
const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export function queueRequest(type: 'farmer' | 'receipt', data: any) {
  const queue = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]');
  queue.push({ type, data, timestamp: Date.now(), synced: false });
  localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
}

export function saveOfflineFarmer(farmer: any) {
  const farmers = JSON.parse(localStorage.getItem(OFFLINE_FARMERS_KEY) || '[]');
  farmer.localId = 'local_' + Date.now();
  farmer.createdOffline = true;
  farmers.push(farmer);
  localStorage.setItem(OFFLINE_FARMERS_KEY, JSON.stringify(farmers));
  return farmer.localId;
}

export function saveOfflineReceipt(receipt: any) {
  const receipts = JSON.parse(localStorage.getItem(OFFLINE_RECEIPTS_KEY) || '[]');
  receipt.localId = 'local_' + Date.now();
  receipt.createdOffline = true;
  receipts.push(receipt);
  localStorage.setItem(OFFLINE_RECEIPTS_KEY, JSON.stringify(receipts));
  return receipt.localId;
}

export function getOfflineCounts() {
  const queue = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]');
  const farmers = JSON.parse(localStorage.getItem(OFFLINE_FARMERS_KEY) || '[]');
  const receipts = JSON.parse(localStorage.getItem(OFFLINE_RECEIPTS_KEY) || '[]');
  return {
    pending: queue.filter((q: any) => !q.synced).length,
    farmers: farmers.length,
    receipts: receipts.length,
  };
}

export async function syncAll(): Promise<{ success: number; failed: number }> {
  const queue = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]');
  let success = 0;
  let failed = 0;

  for (const item of queue) {
    if (item.synced) continue;
    try {
      const endpoint = item.type === 'farmer' ? '/farmers' : '/intake-receipts';
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item.data),
      });
      if (res.ok) {
        item.synced = true;
        success++;
      } else {
        failed++;
      }
    } catch (e) {
      failed++;
    }
  }

  const remaining = queue.filter((q: any) => !q.synced);
  localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
  return { success, failed };
}

export function isOnline() {
  return typeof navigator !== 'undefined' && navigator.onLine;
}
