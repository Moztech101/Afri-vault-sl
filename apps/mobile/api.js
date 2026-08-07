const API_URL = 'https://agrivault-api-486y.onrender.com';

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

export const getFarmers = () => apiFetch('/farmers');
export const getWarehouses = () => apiFetch('/warehouses');
export const getIntakeReceipts = () => apiFetch('/intake');
export const createIntake = (data) => apiFetch('/intake', { method: 'POST', body: JSON.stringify(data) });
export const calculateGrade = (data) => apiFetch('/intake/grade', { method: 'POST', body: JSON.stringify(data) });
export const getMarketplaceListings = () => apiFetch('/marketplace/listings');
