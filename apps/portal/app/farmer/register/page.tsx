'use client';

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { farmerRegister, setFarmerToken } from '@/lib/farmer-auth';

export default function FarmerRegisterPage() {
  const [form, setForm] = useState({
    firstName: '', lastName: '', nationalId: '', phoneNumber: '',
    email: '', district: '', chiefdom: '', village: '', pin: '',
  });
  const [idPreview, setIdPreview] = useState<string | null>(null);
  const [idBase64, setIdBase64] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Image must be under 2MB');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      setIdPreview(base64);
      setIdBase64(base64);
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await farmerRegister({
        ...form,
        idCardBase64: idBase64,
      });
      setFarmerToken(result.token);
      router.push('/farmer/dashboard');
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    }
    setLoading(false);
  }

  const districts = ['Western Area', 'Northern', 'Southern', 'Eastern', 'North West'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 py-8 px-4">
      <div className="max-w-lg mx-auto bg-white rounded-2xl shadow-xl p-8">
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">🌾</div>
          <h1 className="text-2xl font-bold text-gray-900">Farmer Registration</h1>
          <p className="text-gray-500 text-sm mt-1">Join AgriVault SL and track your stock</p>
        </div>

        {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
              <input required className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-green-500" value={form.firstName} onChange={e => setForm({...form, firstName: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
              <input required className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-green-500" value={form.lastName} onChange={e => setForm({...form, lastName: e.target.value})} />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">National ID Number</label>
            <input required className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-green-500" placeholder="e.g. SL123456789" value={form.nationalId} onChange={e => setForm({...form, nationalId: e.target.value})} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
            <input required type="tel" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-green-500" placeholder="+23277123456" value={form.phoneNumber} onChange={e => setForm({...form, phoneNumber: e.target.value})} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email (optional)</label>
            <input type="email" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-green-500" placeholder="farmer@email.com" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">District</label>
              <select required className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-green-500" value={form.district} onChange={e => setForm({...form, district: e.target.value})}>
                <option value="">Select...</option>
                {districts.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Chiefdom</label>
              <input required className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-green-500" value={form.chiefdom} onChange={e => setForm({...form, chiefdom: e.target.value})} />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Village</label>
            <input required className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-green-500" value={form.village} onChange={e => setForm({...form, village: e.target.value})} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Create PIN (4-6 digits)</label>
            <input required type="password" maxLength={6} minLength={4} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-green-500" placeholder="****" value={form.pin} onChange={e => setForm({...form, pin: e.target.value.replace(/\D/g, '').slice(0,6)})} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">National ID Card Photo</label>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
            <button type="button" onClick={() => fileInputRef.current?.click()} className="w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-green-500 hover:text-green-600 transition-colors">
              {idPreview ? '📷 Change Photo' : '📷 Upload ID Card Photo'}
            </button>
            {idPreview && (
              <div className="mt-3 relative">
                <img src={idPreview} alt="ID Preview" className="w-full h-48 object-cover rounded-lg" />
                <button type="button" onClick={() => { setIdPreview(null); setIdBase64(null); }} className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-8 h-8 text-sm">✕</button>
              </div>
            )}
          </div>

          <button type="submit" disabled={loading} className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition-colors disabled:opacity-50">
            {loading ? 'Registering...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-4">
          Already registered? <a href="/farmer/login" className="text-green-600 font-medium">Sign in</a>
        </p>
      </div>
    </div>
  );
}
