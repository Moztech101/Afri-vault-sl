"use client";

import { useState } from "react";
import { registerFarmer } from "@/lib/api";

export default function RegisterPage() {
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    national_id: "",
    phone_number: "",
    district: "Western Area",
    chiefdom: "",
    village: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await registerFarmer(form);
    if (res) {
      setSubmitted(true);
      setForm({ first_name: "", last_name: "", national_id: "", phone_number: "", district: "Western Area", chiefdom: "", village: "" });
    } else {
      setError("Registration failed. Please check your details and try again.");
    }
  }

  const districts = [
    "Western Area",
    "Bombali",
    "Koinadugu",
    "Port Loko",
    "Tonkolili",
    "Kambia",
    "Karene",
    "Bo",
    "Bonthe",
    "Moyamba",
    "Pujehun",
    "Kenema",
    "Kailahun",
    "Kono",
  ];

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto mt-10">
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-8 text-center">
          <div className="text-5xl mb-4">🎉</div>
          <h2 className="text-2xl font-bold text-emerald-800 mb-2">Registration Successful!</h2>
          <p className="text-emerald-700">You have been registered in the AgriVault system. A field agent will contact you shortly.</p>
          <button onClick={() => setSubmitted(false)} className="mt-6 bg-emerald-600 text-white px-6 py-2 rounded-lg hover:bg-emerald-700 transition">
            Register Another Farmer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-800">Farmer Registration</h2>
        <p className="text-gray-500 mt-2">Join AgriVault SL and access warehouse storage, grading, and fair pricing.</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-6 space-y-4">
        {error && <div className="bg-red-50 text-red-700 p-3 rounded-lg text-sm">{error}</div>}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">First Name *</label>
            <input required value={form.first_name} onChange={e => setForm({...form, first_name: e.target.value})} className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Last Name *</label>
            <input required value={form.last_name} onChange={e => setForm({...form, last_name: e.target.value})} className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 outline-none" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">National ID *</label>
          <input required placeholder="e.g. SL123456789" value={form.national_id} onChange={e => setForm({...form, national_id: e.target.value})} className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 outline-none" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number *</label>
          <input required placeholder="e.g. +23277123456" value={form.phone_number} onChange={e => setForm({...form, phone_number: e.target.value})} className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 outline-none" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">District *</label>
          <select value={form.district} onChange={e => setForm({...form, district: e.target.value})} className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 outline-none">
            {districts.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Chiefdom *</label>
          <input required value={form.chiefdom} onChange={e => setForm({...form, chiefdom: e.target.value})} className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 outline-none" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Village *</label>
          <input required value={form.village} onChange={e => setForm({...form, village: e.target.value})} className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 outline-none" />
        </div>

        <button type="submit" className="w-full bg-emerald-600 text-white font-semibold py-3 rounded-lg hover:bg-emerald-700 transition">
          Register as Farmer
        </button>

        <p className="text-xs text-gray-400 text-center">By registering, you agree to AgriVault SL terms and conditions.</p>
      </form>
    </div>
  );
}
