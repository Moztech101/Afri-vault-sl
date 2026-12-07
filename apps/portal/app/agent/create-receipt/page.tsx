"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { saveOfflineReceipt, isOnline } from "@/lib/offline-sync";
import { compressImage } from "@/lib/image";
import ReceiptQR from "@/app/_components/ReceiptQR";
import { presetsFor } from "@/lib/units";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";
const TIMEOUT_MS = 40000; // stop waiting after 40 seconds

// A unique reference for this receipt. If the same receipt is sent twice, the server keeps only one.
const newRef = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : "ref_" + Date.now() + "_" + Math.random().toString(36).slice(2, 10);

async function postWithTimeout(url: string, body: any, ms: number) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export default function CreateReceipt() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const clientRef = useRef<string>(newRef());
  const [agent, setAgent] = useState<any>(null);
  const [step, setStep] = useState(1);
  const [farmers, setFarmers] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [selectedFarmer, setSelectedFarmer] = useState<any>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<any>(null);

  const [form, setForm] = useState({
    cropType: "", variety: "", netWeightKg: "", pricePerKg: "",
    mode: "bag", bagSize: "50", bagLabel: "bag", bagsCount: "", pricePerBag: "",
    warehouseId: "", moistureLevel: "", qualityGrade: "A", notes: "",
  });

  useEffect(() => {
    try {
      const a = JSON.parse(localStorage.getItem("agri_agent") || "null");
      if (!a || !a.id) {
        router.push("/agent/login");
        return;
      }
      setAgent(a);
    } catch {
      router.push("/agent/login");
    }
    fetch(`${API_URL}/warehouses`)
      .then((r) => r.json())
      .then((d) => setWarehouses(Array.isArray(d) ? d : []))
      .catch(() => {});
  }, [router]);

  const searchFarmer = async () => {
    const q = search.trim().toLowerCase();
    const digits = q.replace(/\D/g, "").replace(/^0+/, "");
    const matches = (f: any) =>
      (digits.length >= 3 && String(f.phone || "").replace(/\D/g, "").includes(digits)) ||
      (q.length >= 2 && String(f.full_name || f.fullName || "").toLowerCase().includes(q));
    try {
      const res = await fetch(`${API_URL}/farmers`);
      const all = await res.json();
      setFarmers(Array.isArray(all) ? all.filter(matches) : []);
    } catch {
      const local = JSON.parse(localStorage.getItem("agri_offline_farmers") || "[]");
      setFarmers(local.filter(matches));
    }
  };

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || photos.length >= 5) return;
    try {
      const data = await compressImage(file, 800, 0.6);
      setPhotos((p) => [...p, data]);
    } catch {
      setError("Could not read that photo.");
    }
    e.target.value = "";
  };

  const saveOnPhone = (receiptData: any, slow: boolean) => {
    const ok = saveOfflineReceipt(receiptData);
    if (ok) setDone({ offline: true, slow });
    else setError("Could not save: this phone's storage is full. Free some space and try again.");
  };

  const handleSubmit = async () => {
    setError("");
    setSaving(true);
    const byBag = form.mode === "bag";
    const bags = Number(form.bagsCount);
    const bagSize = Number(form.bagSize);
    const bagPrice = Number(form.pricePerBag);
    const netWeight = byBag ? bags * bagSize : Number(form.netWeightKg);
    const price = byBag ? (bagSize > 0 ? bagPrice / bagSize : 0) : Number(form.pricePerKg);

    const receiptData = {
      clientRef: clientRef.current,
      farmerId: selectedFarmer.id || selectedFarmer.localId, // offline farmers only have a localId
      cropType: form.cropType,
      variety: form.variety,
      netWeightKg: netWeight,
      pricePerKg: price,
      totalValue: byBag ? bags * bagPrice : netWeight * price,
      ...(byBag ? { units: bags, unitSize: bagSize, unitLabel: form.bagLabel, pricePerUnit: bagPrice } : {}),
      warehouseId: form.warehouseId || null,
      cropImages: photos,
      moistureLevel: form.moistureLevel,
      qualityGrade: form.qualityGrade,
      notes: form.notes,
      createdBy: agent?.id,
    };

    if (isOnline()) {
      try {
        const res = await postWithTimeout(`${API_URL}/intake-receipts`, receiptData, TIMEOUT_MS);
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          setError((Array.isArray(data?.message) ? data.message.join(", ") : data?.message) || `Could not save the receipt (error ${res.status}).`);
        } else {
             setDone({ offline: false, number: data?.receipt_number, code: data?.verify_code });
        }
      } catch {
        // No answer in 40 seconds, or the connection dropped. Keep it on the phone.
        // The same reference is sent later, so it can never create a duplicate.
        saveOnPhone(receiptData, true);
      }
    } else {
      saveOnPhone(receiptData, false);
    }
    setSaving(false);
  };

  if (done) {
    return (
      <div className="min-h-screen bg-green-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-sm w-full">
          <div className="text-5xl mb-4">✅</div>
          <h2 className="text-xl font-bold text-green-700">{done.offline ? "Receipt saved on phone" : "Receipt Created!"}</h2>
          {done.number && <p className="font-mono text-sm text-gray-700 mt-2">{done.number}</p>}
          {done.code && (
            <div className="mt-4 flex flex-col items-center gap-2">
              <ReceiptQR code={done.code} size={150} />
              <a href={`/r/${done.code}`} target="_blank" rel="noreferrer" className="text-xs text-orange-600 underline">Open printable receipt</a>
            </div>
          )}
          <p className="text-gray-500 text-sm mt-2">
            {done.offline
              ? done.slow
                ? "The connection was too slow. It is safe on your phone and will upload when the signal is better. Tap Sync Now on the dashboard."
                : "Saved offline. It will upload when you sync."
              : "Uploaded to server."}
          </p>
          <Link href="/agent/dashboard" className="block mt-5 bg-orange-600 text-white py-3 rounded-xl font-bold">Back to dashboard</Link>
        </div>
      </div>
    );
  }

  const input = "w-full px-4 py-3 border border-gray-200 rounded-xl";

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-orange-600 text-white p-4 sticky top-0 z-10">
        <div className="max-w-md mx-auto flex items-center gap-3">
          <Link href="/agent/dashboard" className="text-lg">←</Link>
          <h1 className="font-bold">Create Receipt</h1>
        </div>
      </div>

      <div className="max-w-md mx-auto p-4">
        {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-xl text-sm mb-4">{error}</div>}

        {step === 1 && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow p-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Find farmer by phone or name</label>
              <div className="flex gap-2">
                <input placeholder="Phone or name" value={search} onChange={(e) => setSearch(e.target.value)} className="flex-1 px-4 py-3 border border-gray-200 rounded-xl" />
                <button onClick={searchFarmer} className="bg-orange-600 text-white px-4 py-3 rounded-xl font-medium">Search</button>
              </div>
            </div>

            {farmers.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm text-gray-500 font-medium">Select farmer:</p>
                {farmers.map((f) => (
                  <button
                    key={f.id || f.localId}
                    onClick={() => { setSelectedFarmer(f); setStep(2); }}
                    className="w-full bg-white rounded-xl shadow p-3 text-left hover:bg-orange-50 transition"
                  >
                    <p className="font-bold text-gray-800 text-sm">{f.full_name || f.fullName}</p>
                    <p className="text-xs text-gray-500">{f.phone} • {f.location || "—"}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="bg-orange-50 rounded-xl p-3 text-sm">
              <span className="font-medium">Farmer:</span> {selectedFarmer?.full_name || selectedFarmer?.fullName}
            </div>

            <div className="bg-white rounded-xl shadow p-4 space-y-3">
              <input required placeholder="Crop Type (e.g. Rice)" value={form.cropType} onChange={(e) => setForm({ ...form, cropType: e.target.value })} className={input} />
              <input placeholder="Variety (e.g. Nerica)" value={form.variety} onChange={(e) => setForm({ ...form, variety: e.target.value })} className={input} />

              <div className="flex gap-2">
                <button type="button" onClick={() => setForm({ ...form, mode: "bag" })} className={`flex-1 py-2 rounded-lg text-sm ${form.mode === "bag" ? "bg-orange-600 text-white" : "bg-white border text-gray-600"}`}>In bags</button>
                <button type="button" onClick={() => setForm({ ...form, mode: "kg" })} className={`flex-1 py-2 rounded-lg text-sm ${form.mode === "kg" ? "bg-orange-600 text-white" : "bg-white border text-gray-600"}`}>Loose, by kg</button>
              </div>

              {form.mode === "bag" ? (
                <>
                  <div className="flex gap-2 flex-wrap">
                    {presetsFor(form.cropType).map((p: any) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => setForm({ ...form, bagSize: String(p.size), bagLabel: String(p.label).split(" · ")[0].toLowerCase() })}
                        className={`px-3 py-1.5 rounded-full text-xs ${Number(form.bagSize) === p.size ? "bg-orange-600 text-white" : "bg-white border text-gray-600"}`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <input required type="number" inputMode="numeric" placeholder="No. of bags" value={form.bagsCount} onChange={(e) => setForm({ ...form, bagsCount: e.target.value })} className={input} />
                    <input required type="number" inputMode="decimal" placeholder="kg per bag" value={form.bagSize} onChange={(e) => setForm({ ...form, bagSize: e.target.value })} className={input} />
                    <input required type="number" inputMode="decimal" placeholder="Price per bag" value={form.pricePerBag} onChange={(e) => setForm({ ...form, pricePerBag: e.target.value })} className={input} />
                  </div>
                  {Number(form.bagsCount) > 0 && Number(form.bagSize) > 0 && (
                    <p className="text-xs text-gray-600 bg-orange-50 rounded-lg p-2">
                      {Number(form.bagsCount)} × {Number(form.bagSize)} kg = {(Number(form.bagsCount) * Number(form.bagSize)).toLocaleString()} kg
                      {Number(form.pricePerBag) > 0 ? ` · NLe ${(Number(form.bagsCount) * Number(form.pricePerBag)).toLocaleString()}` : ""}
                    </p>
                  )}
                </>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <input required type="number" inputMode="decimal" placeholder="Weight (kg)" value={form.netWeightKg} onChange={(e) => setForm({ ...form, netWeightKg: e.target.value })} className={input} />
                  <input required type="number" inputMode="decimal" placeholder="Price per kg (NLe)" value={form.pricePerKg} onChange={(e) => setForm({ ...form, pricePerKg: e.target.value })} className={input} />
                </div>
              )}

              <select value={form.warehouseId} onChange={(e) => setForm({ ...form, warehouseId: e.target.value })} className={input}>
                <option value="">Warehouse (optional)</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>{w.warehouseName || w.warehouse_name}{w.location ? ` — ${w.location}` : ""}</option>
                ))}
              </select>

              <select value={form.qualityGrade} onChange={(e) => setForm({ ...form, qualityGrade: e.target.value })} className={input}>
                <option value="A">Grade A (Premium)</option>
                <option value="B">Grade B (Standard)</option>
                <option value="C">Grade C (Fair)</option>
                <option value="R">Rejected</option>
              </select>

              <input placeholder="Moisture Level % (optional)" value={form.moistureLevel} onChange={(e) => setForm({ ...form, moistureLevel: e.target.value })} className={input} />
              <textarea placeholder="Notes (optional)" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={input} />
            </div>

            <div className="bg-white rounded-xl shadow p-4">
              <p className="text-sm font-medium text-gray-700 mb-3">Crop Photos ({photos.length}/5)</p>
              <div className="grid grid-cols-3 gap-2">
                {photos.map((p, i) => (
                  <div key={i} className="relative aspect-square">
                    <img src={p} alt="" className="w-full h-full object-cover rounded-lg" />
                    <button onClick={() => setPhotos(photos.filter((_, x) => x !== i))} className="absolute -top-1 -right-1 bg-red-500 text-white w-5 h-5 rounded-full text-xs">✕</button>
                  </div>
                ))}
                {photos.length < 5 && (
                  <button onClick={() => fileInputRef.current?.click()} className="aspect-square border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center text-gray-400">
                    <span className="text-xl">📷</span>
                    <span className="text-[10px]">Add</span>
                  </button>
                )}
              </div>
              <input ref={fileInputRef} type="file" accept="image/*" capture="environment" onChange={handlePhoto} className="hidden" />
            </div>

            {saving && (
              <p className="text-xs text-gray-500 text-center">
                Uploading. On a weak signal this can take up to 40 seconds. If it is too slow, the receipt is kept safely on your phone.
              </p>
            )}

            <div className="flex gap-3">
              <button onClick={() => setStep(1)} disabled={saving} className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-xl font-bold disabled:opacity-50">← Back</button>
              <button
                onClick={handleSubmit}
                disabled={saving || !form.cropType || (form.mode === "bag" ? !(Number(form.bagsCount) > 0 && Number(form.bagSize) > 0 && Number(form.pricePerBag) > 0) : !form.netWeightKg || !form.pricePerKg)}
                className="flex-1 bg-orange-600 text-white py-3 rounded-xl font-bold disabled:opacity-50"
              >
                {saving ? "Saving..." : isOnline() ? "Save Receipt" : "💾 Save Offline"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
