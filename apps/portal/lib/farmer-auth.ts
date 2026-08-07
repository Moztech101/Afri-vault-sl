const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export interface FarmerUser {
  id: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  nationalId: string;
  district: string;
  village: string;
}

export async function farmerRegister(data: any) {
  const res = await fetch(`${API_URL}/farmers/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function farmerLogin(phoneNumber: string, pin: string) {
  const res = await fetch(`${API_URL}/farmers/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phoneNumber, pin }),
  });
  if (!res.ok) throw new Error('Invalid phone or PIN');
  return res.json();
}

export async function getFarmerMe(token: string) {
  const res = await fetch(`${API_URL}/farmers/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error();
  return res.json();
}

export async function getFarmerReceipts(token: string) {
  const res = await fetch(`${API_URL}/farmers/me/receipts`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error();
  return res.json();
}

export async function getFarmerBalance(token: string) {
  const res = await fetch(`${API_URL}/farmers/me/balance`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error();
  return res.json();
}

export function setFarmerToken(token: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('farmer_token', token);
  }
}

export function getFarmerToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('farmer_token');
}

export function removeFarmerToken() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('farmer_token');
  }
}
