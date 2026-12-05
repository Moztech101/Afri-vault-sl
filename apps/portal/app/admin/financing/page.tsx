"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function FinancingPage() {
  const [loans, setLoans] = useState<any[]>([]);
  const [farmers, setFarmers] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    farmerId: '',
    inputType: 'seeds',
    inputName: '',
    quantity: '',
    unit: 'kg',
    costPrice: '',
    markupPercent: '15',
    notes: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [loansRes, farmersRes, statsRes] = await Promise.all([
        fetch(`${API_URL}/input-financing`),
        fetch(`${API_URL}/farmers`),
        fetch(`${API_URL}/input-financing/stats`),
      ]);
      
      const loansData = await loansRes.json();
      const farmersData = await farmersRes.json();
      const statsData = await statsRes.json();

      setLoans(Array.isArray(loansData) ? loansData : []);
      setFarmers(Array.isArray(farmersData) ? farmersData : []);
      setStats(statsData);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`${API_URL}/input-financing`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmerId: formData.farmerId,
        inputType: formData.inputType,
        inputName: formData.inputName,
        quantity: Number(formData.quantity),
        unit: formData.unit,
        costPrice: Number(formData.costPrice),
        markupPercent: Number(formData.markupPercent),
        notes: formData.notes,
      }),
    });
    if (res.ok) {
      setShowForm(false);
      setFormData({ farmerId: '', inputType: 'seeds', inputName: '', quantity: '', unit: 'kg', costPrice: '', markupPercent: '15', notes: '' });
      fetchData();
    }
  };

  const recordRepayment = async (id: string) => {
    const input = document.getElementById(`repay-${id}`) as HTMLInputElement;
    const amount = Number(input?.value);
    if (!amount || amount <= 0) return;
    
    const res = await fetch(`${API_URL}/input-financing/repay/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount }),
    });
    if (res.ok) {
      alert('Repayment recorded!');
      fetchData();
    }
  };

  if (loading) return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div></div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">🌱 Input Financing</h1>
          <p className="text-gray-500">Provide seeds, fertilizer, tools on credit — earn 15% markup!</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700">
          {showForm ? 'Cancel' : '➕ New Loan'}
        </button>
      </div>

      {stats && (
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-blue-50 rounded-xl p-4 text-center">
            <p className="text-xs text-blue-600 font-medium">Total Invested</p>
            <p className="text-lg font-bold text-blue-800">Le {Number(stats.total_invested || 0).toLocaleString()}</p>
          </div>
          <div className="bg-purple-50 rounded-xl p-4 text-center">
            <p className="text-xs text-purple-600 font-medium">Expected Return</p>
            <p className="text-lg font-bold text-purple-800">Le {Number(stats.total_expected || 0).toLocaleString()}</p>
          </div>
          <div className="bg-green-50 rounded-xl p-4 text-center">
            <p className="text-xs text-green-600 font-medium">Repaid</p>
            <p className="text-lg font-bold text-green-800">Le {Number(stats.total_repaid || 0).toLocaleString()}</p>
          </div>
          <div className="bg-orange-50 rounded-xl p-4 text-center">
            <p className="text-xs text-orange-600 font-medium">Outstanding</p>
            <p className="text-lg font-bold text-orange-800">Le {Number(stats.total_outstanding || 0).toLocaleString()}</p>
          </div>
        </div>
      )}

      {showForm && (
        <div className="bg-white rounded-xl shadow p-6 mb-6">
          <h3 className="font-bold text-gray-800 mb-4">New Input Loan</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium mb-1">Farmer</label>
              <select required value={formData.farmerId} onChange={e => setFormData({...formData, farmerId: e.target.value})}
                className="w-full px-3 py-2 border rounded-lg">
                <option value="">Select farmer</option>
                {farmers.map((f: any) => <option key={f.id} value={f.id}>{f.full_name || `${f.firstName || ""} ${f.lastName || ""}`.trim()}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Input Type</label>
              <select value={formData.inputType} onChange={e => setFormData({...formData, inputType: e.target.value})}
                className="w-full px-3 py-2 border rounded-lg">
                <option value="seeds">Seeds</option>
                <option value="fertilizer">Fertilizer</option>
                <option value="pesticide">Pesticide</option>
                <option value="tools">Tools</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Input Name</label>
              <input required value={formData.inputName} onChange={e => setFormData({...formData, inputName: e.target.value})}
                className="w-full px-3 py-2 border rounded-lg" placeholder="e.g. NERICA Rice Seeds" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Quantity</label>
              <input required type="number" value={formData.quantity} onChange={e => setFormData({...formData, quantity: e.target.value})}
                className="w-full px-3 py-2 border rounded-lg" placeholder="50" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Unit</label>
              <select value={formData.unit} onChange={e => setFormData({...formData, unit: e.target.value})}
                className="w-full px-3 py-2 border rounded-lg">
                <option value="kg">kg</option>
                <option value="bags">bags</option>
                <option value="liters">liters</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Cost Price (Le)</label>
              <input required type="number" value={formData.costPrice} onChange={e => setFormData({...formData, costPrice: e.target.value})}
                className="w-full px-3 py-2 border rounded-lg" placeholder="1500000" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Markup %</label>
              <input type="number" value={formData.markupPercent} onChange={e => setFormData({...formData, markupPercent: e.target.value})}
                className="w-full px-3 py-2 border rounded-lg" placeholder="15" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium mb-1">Notes</label>
              <input value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})}
                className="w-full px-3 py-2 border rounded-lg" placeholder="For upcoming planting season" />
            </div>
            <div className="col-span-2">
              <button type="submit" className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700">
                Issue Loan
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 font-semibold">Farmer</th>
              <th className="px-4 py-3 font-semibold">Input</th>
              <th className="px-4 py-3 font-semibold">Cost</th>
              <th className="px-4 py-3 font-semibold">Repayment</th>
              <th className="px-4 py-3 font-semibold">Balance</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {loans.map((loan) => (
              <tr key={loan.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{loan.farmer_name || loan.farmer_id?.slice(0,8)}</td>
                <td className="px-4 py-3">{loan.input_name} ({loan.quantity} {loan.unit})</td>
                <td className="px-4 py-3">Le {Number(loan.cost_price).toLocaleString()}</td>
                <td className="px-4 py-3 font-semibold">Le {Number(loan.total_repayment).toLocaleString()}</td>
                <td className="px-4 py-3 text-orange-600 font-bold">Le {Number(loan.balance_remaining).toLocaleString()}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs ${loan.status === 'active' ? 'bg-orange-100 text-orange-700' : loan.status === 'repaid' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {loan.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {loan.status === 'active' && (
                    <div className="flex gap-2">
                      <input type="number" placeholder="Amount" id={`repay-${loan.id}`}
                        className="w-24 px-2 py-1 border rounded text-xs" />
                      <button onClick={() => recordRepayment(loan.id)}
                        className="bg-green-600 text-white text-xs px-2 py-1 rounded hover:bg-green-700">
                        Repay
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {loans.length === 0 && <div className="text-center p-12 text-gray-500">No loans issued yet. Click "New Loan" to start!</div>}
      </div>
    </div>
  );
}
