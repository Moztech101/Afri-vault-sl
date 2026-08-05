const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://agrivault-api-486y.onrender.com';

export async function fetchFarmers() {
  const res = await fetch(`${API_URL}/farmers`, { cache: 'no-store' });
  if (!res.ok) return [];
  return res.json();
}

export async function fetchWarehouses() {
  const res = await fetch(`${API_URL}/warehouses`, { cache: 'no-store' });
  if (!res.ok) return [];
  return res.json();
}

export async function fetchIntake() {
  const res = await fetch(`${API_URL}/intake`, { cache: 'no-store' });
  if (!res.ok) return [];
  return res.json();
}
