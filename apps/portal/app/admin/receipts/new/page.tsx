"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { nle } from "@/lib/currency";
import { presetsFor, plural } from "@/lib/units";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

const emptyList: any[] = [];
const nothing: any = null;
const n = (v: any) => Number(v) || 0;
const CROPS = ["Rice", "Cassava", "Groundnut", "Maize", "Cocoa", "Coffee", "Pepper", "Palm Oil", "Beans", "Ginger", "Sweet Potato"];

const emptyForm = {
  farmerId: "",
  warehouseId: "",
  cropType: "Rice",
  variety: "",
  qualityGrade: "A",
  mode: "bag",
  bagSize: "50",
  bagLabel: "big bag",
  bagsCount: "",
  pricePerBag: "",
  grossWeightKg: "",
  tareWeightKg: "",
  moistureLevel: "",
  pricePerKg: "",
  notes: "",
};

export default function NewReceipt() {
  const [farmers, setFarmers] = useState(emptyList);
  const [warehouses, setWarehouses] = useState(emptyList);
  const [loadingLists, setLoadingLists] = useState(true);
  const [listError, setListError] = useState("");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(nothing);

  useEffect(() => {
    (async () => {
      try {
        const [f, w] = await Promise.all([
          fetch(`${API_URL}/farmers`, { cache: "no-store" }),
          fetch(`${API_URL}/warehouses`, { cache: "no-store" }),
        ]);
        const fd = await f.json().catch(() => []);
        const wd = await w.json().catch(() => []);
        setFarmers(Array.isArray(fd) ? fd : []);
        setWarehouses(Array.isArray(wd) ? wd : []);
        if (!f.ok) setListError("Could not load farmers. The server may be waking up. Refresh in a moment.");
      } catch {
        setListError("Could not reach the server. Refresh in a moment.");
      }
      setLoadingLists(false);
    })();
  }, []);

  const farmerName = (f: any) => f.full_name || f.fullName || `${f.firstName || ""} ${f.lastName || ""}`.trim() || "Unnamed farmer";
  const whName = (w: any) => `${w.warehouseName || w.warehouse_name || "Warehouse"}${w.location ? ` - ${w.location}` : ""}`;

  const shownFarmers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return farmers;
    return farmers.filter((f: any) => `${farmerName(f)} ${f.phone || ""}`.toLowerCase().includes(q));
  }, [farmers, search]);

  const byBag = form.mode === "bag";
  const netWeight = byBag ? n(form.bagsCount) * n(form.bagSize) : Math.max(0, n(form.grossWeightKg) - n(form.tareWeightKg));
  const total = byBag ? n(form.bagsCount) * n(form.pricePerBag) : netWeight * n(form.pricePerKg);
  const presets = presetsFor(form.cropType);

  const pickCrop = (crop: string) => {
    const p = presetsFor(crop)[0];
    const label = p ? String(p.label).split(" · ")[0].toLowerCase() : "bag";
    setForm({ ...form, cropType: crop, bagSize: p ? String(p.size) : "50", bagLabel: label });
  };
  const pickPreset = (p: any) => setForm({ ...form, bagSize: String(p.size), bagLabel: String(p.label).split(" · ")[0].toLowerCase() });

  const set = (key: string, value: any) => setForm({ ...form, [key]: value });

  const submit = async (e: any) => {
    e.preventDefault();
    setError("");
    if (!form.farmerId) return setError("Choose a farmer.");
    if (byBag) {
      if (!(n(form.bagsCount) > 0)) return setError("Enter the number of bags.");
      if (!(n(form.bagSize) > 0)) return setError("Enter how many kg are in one bag.");
      if (!(n(form.pricePerBag) > 0)) return setError("Enter the price of one bag.");
    } else {
      if (!(netWeight > 0)) return setError("Enter the weight. Net weight must be more than zero.");
      if (!(n(form.pricePerKg) > 0)) return setError("Enter the price per kg.");
    }

    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/intake-receipts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          farmerId: form.farmerId,
          warehouseId: form.warehouseId || null,
          cropType: form.cropType,
          variety: form.variety,
          qualityGrade: form.qualityGrade,
          moistureLevel: form.moistureLevel,
          ...(byBag
            ? { units: n(form.bagsCount), unitSize: n(form.bagSize), unitLabel: form.bagLabel, pricePerUnit: n(form.pricePerBag) }
            : { netWeightKg: netWeight, pricePerKg: n(form.pricePerKg) }),
          notes: form.notes,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError((Array.isArray(data?.message) ? data.message.join(", ") : data?.message) || "Could not create the receipt.");
      } else {
        setCreated(data);
      }
    } catch {
      setError("Network error. Please try again.");
    }
    setSaving(false);
  };

  if (created) {
    return (
      <div className="max-w-lg">
        <div className="bg-green-50 border border-green-200 rounded-2xl p-6">
          <p className="text-3xl mb-2">✅</p>
          <h1 className="text-xl font-bold text-green-800">Receipt created</h1>
          <p className="font-mono text-sm text-gray-700 mt-1">{created.receipt_number}</p>
          <p className="text-sm text-gray-600 mt-3">
            {created.crop_type} · {n(created.units) > 0 ? `${n(created.units)} ${created.unit_label || "bag"}${n(created.units) === 1 ? "" : "s"} × ${n(created.unit_size)} kg = ` : ""}{n(created.net_weight_kg).toLocaleString()} kg · {nle(created.total_value)}
          </p>
          <ul className="text-sm text-gray-700 mt-4 space-y-1">
            <li>✓ The farmer can see it in their portal.</li>
            <li>✓ A storage fee was added under Storage Fees.</li>
            <li>✓ It is waiting in Trading, ready to be bought into stock.</li>
          </ul>
          <div className="flex gap-3 mt-5 flex-wrap">
            <Link href="/admin/trading" className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm">Go to Trading</Link>
            <button onClick={() => { setCreated(null); setForm(emptyForm); }} className="bg-white border px-4 py-2 rounded-lg text-sm text-gray-700">
              Create another
            </button>
            <Link href="/admin/receipts" className="bg-white border px-4 py-2 rounded-lg text-sm text-gray-700">All receipts</Link>
          </div>
        </div>
      </div>
    );
  }

  const input = "w-full px-4 py-3 border border-gray-200 rounded-xl";
  const label = "block text-sm font-medium text-gray-700 mb-2";

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Create Warehouse Receipt</h1>

      {listError && <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl mb-4 text-sm">{listError}</div>}
      {error && <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl mb-4">⚠️ {error}</div>}

      <form onSubmit={submit} className="bg-white rounded-xl shadow p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className={label}>Farmer</label>
            {farmers.length > 8 && (
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or phone" className={`${input} mb-2`} />
            )}
            <select value={form.farmerId} onChange={(e) => set("farmerId", e.target.value)} className={input} required>
              <option value="">{loadingLists ? "Loading farmers..." : farmers.length === 0 ? "No farmers yet" : "Select farmer..."}</option>
              {shownFarmers.map((f: any) => (
                <option key={f.id} value={f.id}>{farmerName(f)} {f.phone ? `(${f.phone})` : ""}</option>
              ))}
            </select>
            {!loadingLists && farmers.length === 0 && (
              <p className="text-xs text-gray-500 mt-1"><Link href="/admin/farmers/new" className="text-green-700 underline">Register a farmer</Link> first.</p>
            )}
          </div>

          <div>
            <label className={label}>Warehouse</label>
            <select value={form.warehouseId} onChange={(e) => set("warehouseId", e.target.value)} className={input} required>
              <option value="">Select warehouse...</option>
              {warehouses.map((w: any) => (
                <option key={w.id} value={w.id}>{whName(w)}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={label}>Crop</label>
            <select value={form.cropType} onChange={(e) => pickCrop(e.target.value)} className={input}>
              {CROPS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={label}>Variety (optional)</label>
            <input value={form.variety} onChange={(e) => set("variety", e.target.value)} placeholder="e.g. NERICA" className={input} />
          </div>

          <div>
            <label className={label}>Grade</label>
            <select value={form.qualityGrade} onChange={(e) => set("qualityGrade", e.target.value)} className={input}>
              <option value="A">A</option>
              <option value="B">B</option>
              <option value="C">C</option>
            </select>
          </div>

          <div>
            <label className={label}>Moisture % (optional)</label>
            <input type="number" min="0" max="100" step="any" value={form.moistureLevel} onChange={(e) => set("moistureLevel", e.target.value)} className={input} />
          </div>

          <div className="md:col-span-2">
            <label className={label}>How was it delivered?</label>
            <div className="flex gap-2">
              <button type="button" onClick={() => set("mode", "bag")} className={`px-4 py-2 rounded-lg text-sm ${byBag ? "bg-green-600 text-white" : "bg-white border text-gray-600"}`}>In bags</button>
              <button type="button" onClick={() => set("mode", "kg")} className={`px-4 py-2 rounded-lg text-sm ${!byBag ? "bg-green-600 text-white" : "bg-white border text-gray-600"}`}>Loose, by kg</button>
            </div>
          </div>

          {byBag ? (
            <>
              <div className="md:col-span-2">
                <label className={label}>Bag size</label>
                <div className="flex gap-2 flex-wrap mb-2">
                  {presets.map((p: any) => (
                    <button key={p.label} type="button" onClick={() => pickPreset(p)} className={`px-3 py-1.5 rounded-full text-sm ${n(form.bagSize) === p.size ? "bg-green-600 text-white" : "bg-white border text-gray-600"}`}>
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  Or type the kg in one bag:
                  <input type="number" min="0" step="any" value={form.bagSize} onChange={(e) => set("bagSize", e.target.value)} className="w-24 px-3 py-2 border border-gray-200 rounded-lg" />
                  kg
                </div>
              </div>

              <div>
                <label className={label}>Number of {plural(form.bagLabel, 2)}</label>
                <input type="number" min="0" step="1" value={form.bagsCount} onChange={(e) => set("bagsCount", e.target.value)} className={input} required />
              </div>

              <div>
                <label className={label}>Price per {form.bagLabel} (NLe)</label>
                <input type="number" min="0" step="any" value={form.pricePerBag} onChange={(e) => set("pricePerBag", e.target.value)} className={input} required />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className={label}>Gross weight (kg)</label>
                <input type="number" min="0" step="any" value={form.grossWeightKg} onChange={(e) => set("grossWeightKg", e.target.value)} className={input} required />
              </div>
              <div>
                <label className={label}>Tare / container weight (kg)</label>
                <input type="number" min="0" step="any" value={form.tareWeightKg} onChange={(e) => set("tareWeightKg", e.target.value)} className={input} />
              </div>
              <div>
                <label className={label}>Price per kg (NLe)</label>
                <input type="number" min="0" step="any" value={form.pricePerKg} onChange={(e) => set("pricePerKg", e.target.value)} className={input} required />
              </div>
            </>
          )}
        </div>

        <div>
          <label className={label}>Notes (optional)</label>
          <input value={form.notes} onChange={(e) => set("notes", e.target.value)} className={input} />
        </div>

        <div className="bg-green-50 rounded-xl p-4 text-sm grid grid-cols-2 gap-2">
          <span className="text-gray-600">{byBag && n(form.bagsCount) > 0 ? `${n(form.bagsCount)} ${plural(form.bagLabel, n(form.bagsCount))} × ${n(form.bagSize)} kg = total weight` : "Net weight"}</span>
          <span className="font-bold text-right">{netWeight.toLocaleString()} kg</span>
          <span className="text-gray-600">Value to the farmer</span>
          <span className="font-bold text-right text-green-800">{nle(total)}</span>
        </div>

        <button disabled={saving} className="w-full bg-green-600 text-white font-semibold py-3 rounded-xl disabled:opacity-50">
          {saving ? "Creating..." : "Create receipt"}
        </button>
      </form>
    </div>
  );
}
