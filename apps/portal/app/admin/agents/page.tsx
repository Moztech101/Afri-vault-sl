"use client";

import { useEffect, useState } from "react";
import { REGIONS } from "@/lib/locations";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

function authHeaders(): Record<string, string> {
  let id = "";
  try {
    id = JSON.parse(localStorage.getItem("agri_admin") || "{}").id || "";
  } catch {}
  return { "Content-Type": "application/json", "x-admin-id": id };
}

const emptyForm = { fullName: "", phone: "", email: "", district: "", showPublic: true };

export default function AgentsPage() {
  const [agents, setAgents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<any>(null);

  const load = async () => {
    try {
      const res = await fetch(`${API_URL}/agents`, { headers: authHeaders() });
      if (!res.ok) {
        setError("Could not load agents. This page is for the owner only.");
        setAgents([]);
      } else {
        const data = await res.json();
        setAgents(Array.isArray(data) ? data : []);
        setError("");
      }
    } catch {
      setError("Network error. Please try again.");
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const createAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/agents`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError((Array.isArray(data?.message) ? data.message.join(", ") : data?.message) || "Could not create agent");
      } else {
        setNotice({ title: "Agent created", name: data.full_name, phone: data.phone, pin: data.pin });
        setForm(emptyForm);
        setShowForm(false);
        load();
      }
    } catch {
      setError("Network error. Please try again.");
    }
    setSaving(false);
  };

  const resetPin = async (agent: any) => {
    if (!confirm(`Reset the PIN for ${agent.full_name}? The old PIN will stop working.`)) return;
    const res = await fetch(`${API_URL}/agents/${agent.id}/reset-pin`, { method: "POST", headers: authHeaders() });
    const data = await res.json().catch(() => null);
    if (res.ok) setNotice({ title: "New PIN", name: data.full_name, phone: data.phone, pin: data.pin });
    else setError(data?.message || "Could not reset PIN");
  };

  const toggleStatus = async (agent: any) => {
    const next = agent.status === "active" ? "inactive" : "active";
    if (next === "inactive" && !confirm(`Deactivate ${agent.full_name}? They will not be able to sign in.`)) return;
    try {
      const res = await fetch(`${API_URL}/agents/${agent.id}/status`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.message || "Could not change the agent's status");
        return;
      }
      setError("");
    } catch {
      setError("Network error. Please try again.");
      return;
    }
    load();
  };

  const input = "w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500";

  if (loading)
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );

  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <h1 className="text-2xl font-bold text-gray-800">Field Agents</h1>
        <button onClick={() => setShowForm(!showForm)} className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-700">
          {showForm ? "Cancel" : "+ Add Agent"}
        </button>
      </div>
      <p className="text-gray-500 mb-4">Agents register farmers and create receipts in the field.</p>

      {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}

      {notice && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-5 mb-4">
          <div className="flex justify-between">
            <p className="font-semibold text-green-800">{notice.title}</p>
            <button onClick={() => setNotice(null)} className="text-gray-400">✕</button>
          </div>
          <p className="text-gray-700 text-sm mt-1">{notice.name} · +{notice.phone}</p>
          <p className="text-xs text-gray-500 mt-3">Give this PIN to the agent now. It is shown only once.</p>
          <p className="text-3xl font-bold tracking-widest text-gray-800">{notice.pin}</p>
        </div>
      )}

      {showForm && (
        <form onSubmit={createAgent} className="bg-white rounded-xl shadow p-5 mb-6 space-y-4 max-w-lg">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Full name *</label>
            <input required className={input} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone number *</label>
            <input required type="tel" className={input} placeholder="+23277123456" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input type="email" className={input} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">District *</label>
            <select required className={input} value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>
              <option value="">Select a district</option>
              {Object.entries(REGIONS).map(([region, districts]) => (
                <optgroup key={region} label={region}>
                  {districts.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={form.showPublic} onChange={(e) => setForm({ ...form, showPublic: e.target.checked })} />
            Show this agent on the public "find an agent" page
          </label>
          <button type="submit" disabled={saving} className="w-full bg-green-600 text-white font-semibold py-3 rounded-lg disabled:opacity-50">
            {saving ? "Creating..." : "Create Agent"}
          </button>
        </form>
      )}

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 font-semibold text-gray-600">Name</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Phone</th>
              <th className="px-4 py-3 font-semibold text-gray-600">District</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Farmers</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Status</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody>
            {agents.map((a) => (
              <tr key={a.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{a.full_name}</td>
                <td className="px-4 py-3">+{a.phone}</td>
                <td className="px-4 py-3">{a.district || "-"}</td>
                <td className="px-4 py-3">{a.farmers_registered ?? 0}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${a.status === "active" ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-600"}`}>
                    {a.status}
                  </span>
                </td>
                <td className="px-4 py-3 space-x-2 whitespace-nowrap">
                  <button onClick={() => resetPin(a)} className="text-xs bg-blue-50 text-blue-700 px-3 py-1 rounded-lg">Reset PIN</button>
                  <button onClick={() => toggleStatus(a)} className="text-xs bg-gray-100 text-gray-700 px-3 py-1 rounded-lg">
                    {a.status === "active" ? "Deactivate" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {agents.length === 0 && !error && <div className="text-center p-12 text-gray-500">No agents yet. Add your first agent.</div>}
    </div>
  );
}
