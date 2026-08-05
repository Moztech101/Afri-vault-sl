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

export async function fetchMarketplaceListings() {
  const res = await fetch(`${API_URL}/marketplace/listings`, { cache: 'no-store' });
  if (!res.ok) return [];
  return res.json();
}

export async function fetchAdminStats() {
  const res = await fetch(`${API_URL}/admin/dashboard`, { cache: 'no-store' });
  if (!res.ok) return null;
  return res.json();
}

export async function calculateGrade(data: any) {
  const res = await fetch(`${API_URL}/intake/grade`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) return null;
  return res.json();
}

export async function registerFarmer(data: any) {
  const res = await fetch(`${API_URL}/farmers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) return null;
  return res.json();
}

export async function submitInquiry(data: any) {
  const res = await fetch(`${API_URL}/marketplace/inquiry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) return null;
  return res.json();
}
