"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { saveOfflineReceipt, isOnline } from "@/lib/offline-sync";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function CreateReceipt() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState(1);
  const [farmers, setFarmers] = useState<any[]>([]);
  const [searchPhone, setSearchPhone] = useState("");
  const [selectedFarmer, setSelectedFarmer] = useState<any>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [form, setForm] = useState({
    cropType: "",
    variety: "",
    netWeightKg: "",
    pricePerKg: "",
    warehouseId: "",
    moistureLevel: "",
    qualityGrade: "A",
    notes: "",
  });

  useEffect(() => {
    const agent = localStorage.getItem("agri_agent");
    if (!agent) router.push("/agent/login");
  }, [router]);

  const searchFarmer = async () => {
    try {
      const res = await fetch(`${API_URL}/farmers`);
      const all = await res.json();
      const found = all.filter((f: any) => f.phone?.includes(searchPhone));
      setFarmers(found);
    } catch (e) {
      // Offline: search local farmers
      const local = JSON.parse(localStorage.getItem("agri_offline_farmers") || "[]");
      const found = local.filter((f: any) => f.phone?.includes(searchPhone));
      setFarmers(found);
    }
  };

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (photos.length < 5) setPhotos([...photos, reader.result as string]);
    };
    reader.readAsDataURL(file);
  };

  const removePhoto = (idx: number) => {
    setPhotos(photos.filter((_, i) => i !== idx));
  };

  const handleSubmit = async () => {
    setSaving(true);
    const netWeight = Number(form.netWeightKg);
    const price = Number(form.pricePerKg);
    const totalValue = netWeight * price;

    const receiptData = {
      farmerId: selectedFarmer.id || selectedFarmer.localId,
      cropType: form.cropType,
      variety: form.variety,
      netWeightKg: netWeight,
      pricePerKg: price,
      totalValue,
      warehouseId: form.warehouseId,
      cropImages: photos,
      moistureLevel: form.moistureLevel,
      qualityGrade: form.qualityGrade,
      notes: form.notes,
    };

    if (isOnline()) {
      try {
        await fetch(`${API_URL}/intake-receipts`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(receiptData),
        });
      } catch (e) {
        saveOfflineReceipt(receiptData);
      }
    } else {
      saveOfflineReceipt(receiptData);
    }

    setSaving(false);
    setSaved(true);
    setTimeout(() => router.push("/agent/dashboard"), 2000);
  };

  if (saved) {
    return (
      <div className="min-h-screen bg-green-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-sm">
          <div className="text-5xl mb-4">✅</div>
          <h2 className="text-xl font-bold text-green-700">Receipt Created!</h2>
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
          <h1 className="font-bold">Create Receipt</h1>
        </div>
      </div>

      <div className="max-w-md mx-auto p-4">
        {/* Step 1: Select Farmer */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow p-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Search Farmer by Phone</label>
              <div className="flex gap-2">
                <input type="tel" placeholder="232..." value={searchPhone}
                  onChange={e => setSearchPhone(e.target.value)}
                  className="flex-1 px-4 py-3 border border-gray-200 rounded-xl" />
                <button onClick={searchFarmer} className="bg-orange-600 text-white px-4 py-3 rounded-xl font-medium">
                  Search
                </button>
              </div>
            </div>

            {farmers.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm text-gray-500 font-medium">Select Farmer:</p>
                {farmers.map(f => (
                  <button key={f.id || f.localId} onClick={() => { setSelectedFarmer(f); setStep(2); }}
                    className="w-full bg-white rounded-xl shadow p-3 flex items-center gap-3 text-left hover:bg-orange-50 transition">
                    {f.photo_url && <img src={f.photo_url} alt="" className="w-12 h-12 rounded-full object-cover" />}
                    <div>
                      <p className="font-bold text-gray-800 text-sm">{f.full_name || f.fullName}</p>
                      <p className="text-xs text-gray-500">{f.phone} • {f.location || "—"}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {selectedFarmer && (
              <button onClick={() => setStep(2)} className="w-full bg-green-600 text-white py-3 rounded-xl font-bold">
                Continue with {selectedFarmer.full_name || selectedFarmer.fullName} →
              </button>
            )}
          </div>
        )}

        {/* Step 2: Crop Details + Photos */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="bg-orange-50 rounded-xl p-3 text-sm">
              <span className="font-medium">Farmer:</span> {selectedFarmer?.full_name || selectedFarmer?.fullName}
            </div>

            <div className="bg-white rounded-xl shadow p-4 space-y-3">
              <input required placeholder="Crop Type (e.g. Rice)" value={form.cropType}
                onChange={e => setForm({...form, cropType: e.target.value})}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl" />
              
              <input placeholder="Variety (e.g. Nerica)" value={form.variety}
                onChange={e => setForm({...form, variety: e.target.value})}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl" />

              <div className="grid grid-cols-2 gap-3">
                <input required type="number" placeholder="Weight (kg)" value={form.netWeightKg}
                  onChange={e => setForm({...form, netWeightKg: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl" />
                
                <input required type="number" placeholder="Price/kg" value={form.pricePerKg}
                  onChange={e => setForm({...form, pricePerKg: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl" />
              </div>

              <select value={form.qualityGrade} onChange={e => setForm({...form, qualityGrade: e.target.value})}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl">
                <option value="A">Grade A (Premium)</option>
                <option value="B">Grade B (Standard)</option>
                <option value="C">Grade C (Fair)</option>
                <option value="R">Rejected</option>
              </select>

              <input placeholder="Moisture Level % (optional)" value={form.moistureLevel}
                onChange={e => setForm({...form, moistureLevel: e.target.value})}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl" />

              <textarea placeholder="Notes (optional)" rows={2} value={form.notes}
                onChange={e => setForm({...form, notes: e.target.value})}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl" />
            </div>

            {/* Photos */}
            <div className="bg-white rounded-xl shadow p-4">
              <p className="text-sm font-medium text-gray-700 mb-3">Crop Photos ({photos.length}/5)</p>
              <div className="grid grid-cols-3 gap-2 mb-3">
                {photos.map((p, i) => (
                  <div key={i} className="relative aspect-square">
                    <img src={p} alt="" className="w-full h-full object-cover rounded-lg" />
                    <button onClick={() => removePhoto(i)} className="absolute -top-1 -right-1 bg-red-500 text-white w-5 h-5 rounded-full text-xs">✕</button>
                  </div>
                ))}
                {photos.length < 5 && (
                  <button onClick={() => fileInputRef.current?.click()}
                    className="aspect-square border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center text-gray-400 hover:border-orange-400">
                    <span className="text-xl">📷</span>
                    <span className="text-[10px]">Add</span>
                  </button>
                )}
              </div>
              <input ref={fileInputRef} type="file" accept="image/*" capture="environment"
                onChange={handlePhoto} className="hidden" />
            </div>

            <div className="flex gap-3">
              <button onClick={() => setStep(1)} className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-xl font-bold">← Back</button>
              <button onClick={handleSubmit} disabled={saving || !form.cropType || !form.netWeightKg || !form.pricePerKg}
                className="flex-1 bg-orange-600 text-white py-3 rounded-xl font-bold disabled:opacity-50">
                {saving ? "Saving..." : isOnline() ? "Save Receipt" : "💾 Save Offline"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
