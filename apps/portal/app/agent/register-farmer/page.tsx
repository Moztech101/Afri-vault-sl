"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { saveOfflineFarmer, isOnline } from "../../../lib/offline-sync";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function RegisterFarmer() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    location: "",
    farmSize: "",
    idNumber: "",
  });
  const [photo, setPhoto] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onloadend = () => setPhoto(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const farmerData = { ...form, photoUrl: photo };

    if (isOnline()) {
      // Try online first
      try {
        await fetch(`${API_URL}/farmers`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(farmerData),
        });
      } catch (err) {
        // Fall back to offline
        saveOfflineFarmer(farmerData);
      }
    } else {
      // Offline mode
      saveOfflineFarmer(farmerData);
    }

    setSaving(false);
    setSaved(true);
    setTimeout(() => router.push("/agent/dashboard"), 1500);
  };

  if (saved) {
    return (
      <div className="min-h-screen bg-green-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-sm">
          <div className="text-5xl mb-4">✅</div>
          <h2 className="text-xl font-bold text-green-700">Farmer Saved!</h2>
          <p className="text-gray-500 text-sm mt-2">
            {isOnline() ? "Uploaded to server." : "Saved offline. Will sync when online."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-orange-600 text-white p-4 sticky top-0 z-10">
        <div className="max-w-md mx-auto flex items-center gap-3">
          <Link href="/agent/dashboard" className="text-lg">←</Link>
          <h1 className="font-bold">Register Farmer</h1>
        </div>
      </div>

      <div className="max-w-md mx-auto p-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Photo Capture */}
          <div className="bg-white rounded-xl shadow p-4 text-center">
            <p className="text-sm font-medium text-gray-700 mb-3">Farmer Photo / ID</p>
            {photo ? (
              <div className="relative inline-block">
                <img src={photo} alt="Preview" className="w-32 h-32 object-cover rounded-xl mx-auto" />
                <button type="button" onClick={() => setPhoto(null)}
                  className="absolute -top-2 -right-2 bg-red-500 text-white w-6 h-6 rounded-full text-xs">✕</button>
              </div>
            ) : (
              <button type="button" onClick={() => fileInputRef.current?.click()}
                className="w-32 h-32 border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center text-gray-400 hover:border-orange-400 hover:text-orange-500 mx-auto">
                <span className="text-2xl">📷</span>
                <span className="text-xs mt-1">Tap to capture</span>
              </button>
            )}
            <input ref={fileInputRef} type="file" accept="image/*" capture="environment" 
              onChange={handlePhoto} className="hidden" />
          </div>

          <input required placeholder="Full Name" value={form.fullName}
            onChange={e => setForm({...form, fullName: e.target.value})}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-white" />
          
          <input required type="tel" placeholder="Phone Number" value={form.phone}
            onChange={e => setForm({...form, phone: e.target.value})}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-white" />
          
          <input placeholder="Location / Village" value={form.location}
            onChange={e => setForm({...form, location: e.target.value})}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-white" />
          
          <input placeholder="Farm Size (acres)" value={form.farmSize}
            onChange={e => setForm({...form, farmSize: e.target.value})}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-white" />
          
          <input placeholder="ID Number (optional)" value={form.idNumber}
            onChange={e => setForm({...form, idNumber: e.target.value})}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-white" />

          <button type="submit" disabled={saving}
            className="w-full bg-orange-600 text-white py-3 rounded-xl font-bold hover:bg-orange-700 disabled:opacity-50">
            {saving ? "Saving..." : isOnline() ? "Save Farmer" : "💾 Save Offline"}
          </button>
        </form>
      </div>
    </div>
  );
}
