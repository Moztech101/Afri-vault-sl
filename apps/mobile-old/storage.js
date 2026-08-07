import AsyncStorage from '@react-native-async-storage/async-storage';

const PENDING_KEY = '@agrivault_pending';

export async function getPendingRecords() {
  const raw = await AsyncStorage.getItem(PENDING_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function addPendingRecord(record) {
  const pending = await getPendingRecords();
  pending.push({ ...record, id: Date.now().toString(), createdAt: new Date().toISOString() });
  await AsyncStorage.setItem(PENDING_KEY, JSON.stringify(pending));
}

export async function clearPendingRecords() {
  await AsyncStorage.removeItem(PENDING_KEY);
}

export async function removePendingRecord(id) {
  const pending = await getPendingRecords();
  const filtered = pending.filter(r => r.id !== id);
  await AsyncStorage.setItem(PENDING_KEY, JSON.stringify(filtered));
}
