"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { saveOfflineFarmer, isOnline } from "@/lib/offline-sync";
import { compressImage } from "@/lib/image";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

// Region -> its districts
const REGIONS: Record<string, string[]> = {
  "Northern Region": ["Bombali", "Falaba", "Koinadugu", "Tonkolili"],
  "North West Region": ["Kambia", "Karene", "Port Loko"],
  "Southern Region": ["Bo", "Bonthe", "Moyamba", "Pujehun"],
  "Eastern Region": ["Kailahun", "Kenema", "Kono"],
  "Western Area": ["Western Area Rural", "Western Area Urban"],
};

const genPin = () => {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return String(1000 + (a[0] % 9000));
};

const firstRegion = Object.keys(REGIONS)[0];

const emptyForm = {
  fullName: "",
  phone: "",
  idNumber: "",
  region: firstRegion,
  district: REGIONS[firstRegion][0],
  chiefdom: "",
  village: "",
  address: "",
  farmSize: "",
  pin: "",
};

export default function RegisterFarmer() {
  const router = useRouter();
  const photoRef = useRef<HTMLInputElement>(null);
  const idRef = useRef<HTMLInputElement>(null);
  const [agent, setAgent] = useState<any>(null);
  const [form, setForm] = useState(emptyForm);
  const [photo, setPhoto] = useState<string | null>(null);
  const [idPhoto, setIdPhoto] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<any>(null);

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
  }, [router]);

  const pick = async (e: React.ChangeEvent<HTMLInputElement>, which: "photo" | "id") => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      if (which === "id") setIdPhoto(await compressImage(file, 1200, 0.75));
      else setPhoto(await compressImage(file, 800, 0.7));
    } catch {
      setError("Could not read that photo. Please try again.");
    }
    e.target.value = "";
  };

  const changeRegion = (region: string) => {
    // When the region changes, reset the district to that region's first one
    setForm({ ...form, region, district: REGIONS[region][0] });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!form.idNumber.trim()) return setError("National ID number is required.");
    if (!idPhoto) return setError("Please take a photo of the National ID card.");

    setSaving(true);
    const pin = /^\d{4,6}$/.test(form.pin) ? form.pin : genPin();

    // One readable line: address, village, chiefdom, district, region
    const location = [form.address, form.village, form.chiefdom, form.district, form.region]
      .map((s) => s.trim())
      .filter(Boolean)
      .join(", ");

    const farmerData = {
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      idNumber: form.idNumber.trim(),
      location,
      farmSize: form.farmSize.trim(),
      pin,
      photoUrl: photo,
      idPhotoUrl: idPhoto,
      registeredBy: agent?.id,
    };

    if (isOnline()) {
      try {
        const res = await fetch(`${API_URL}/farmers`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(farmerData),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          // The server refused it (for example a duplicate phone or ID). Do not pretend it saved.
          setError((Array.isArray(data?.message) ? data.message.join(", ") : data?.message) || "Registration failed.");
        } else {
          setResult({ name: data.full_name, phone: data.phone, pin: data.pin, offline: false });
        }
      } catch {
        const ok = saveOfflineFarmer(farmerData);
        if (ok) setResult({ name: farmerData.fullName, phone: farmerData.phone, pin, offline: true });
        else setError("No connection and this phone's storage is full. Free some space and try again.");
      }
    } else {
      const ok = saveOfflineFarmer(farmerData);
      if (ok) setResult({ name: farmerData.fullName, phone: farmerData.phone, pin, offline: true });
      else setError("This phone's storage is full. Free some space and try again.");
    }
    setSaving(false);
  };

  const reset = () => {
    setForm(emptyForm);
    setPhoto(null);
    setIdPhoto(null);
    setResult(null);
    setError("");
  };

  if (result) {
    return (
      <div className="min-h-screen bg-green-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-6 text-center max-w-sm w-full">
          <div className="text-5xl mb-3">✅</div>
          <h2 className="text-xl font-bold text-green-700">Farmer Saved!</h2>
          <p className="text-gray-700 font-medium mt-1">{result.name}</p>
          <p className="text-gray-500 text-sm">{result.phone}</p>

          <div className="bg-gray-50 border rounded-xl p-4 my-4">
            <p className="text-xs text-gray-500">Farmer login PIN. Tell the farmer now.</p>
            <p className="text-3xl font-bold tracking-widest text-gray-800">{result.pin}</p>
          </div>

          <p className="text-gray-500 text-xs mb-4">
            {result.offline ? "Saved offline. It will upload when you sync. The PIN works after syncing." : "Uploaded to server."}
          </p>

          <div className="flex gap-3">
            <button onClick={reset} className="flex-1 bg-orange-600 text-white py-3 rounded-xl font-bold">Register another</button>
            <Link href="/agent/dashboard" className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-bold flex items-center justify-center">Done</Link>
          </div>
        </div>
      </div>
    );
  }

  const input = "w-full px-4 py-3 border border-gray-200 rounded-xl bg-white";
  const label = "block text-xs font-medium text-gray-600 mb-1";

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-orange-600 text-white p-4 sticky top-0 z-10">
        <div className="max-w-md mx-auto flex items-center gap-3">
          <Link href="/agent/dashboard" className="text-lg">←</Link>
          <h1 className="font-bold">Register Farmer</h1>
        </div>
      </div>

      <div className="max-w-md mx-auto p-4">
        {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-xl text-sm mb-4">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* National ID card photo: required, wide because ID cards are landscape */}
          <div className="bg-white rounded-xl shadow p-4">
            <p className="text-sm font-bold text-gray-800 mb-1">National ID card photo <span className="text-red-500">*</span></p>
            <p className="text-xs text-gray-500 mb-3">Lay the card flat in good light. All the writing must be readable.</p>
            {idPhoto ? (
              <div className="relative">
                <img src={idPhoto} alt="ID card" className="w-full h-44 object-cover rounded-xl" />
                <button type="button" onClick={() => setIdPhoto(null)} className="absolute top-2 right-2 bg-red-500 text-white w-7 h-7 rounded-full text-sm">✕</button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => idRef.current?.click()}
                className="w-full h-32 border-2 border-dashed border-orange-300 rounded-xl flex flex-col items-center justify-center text-orange-500"
              >
                <span className="text-3xl">🪪</span>
                <span className="text-sm font-medium">Tap to photograph the ID card</span>
              </button>
            )}
            <input ref={idRef} type="file" accept="image/*" capture="environment" onChange={(e) => pick(e, "id")} className="hidden" />
          </div>

          {/* Farmer photo */}
          <div className="bg-white rounded-xl shadow p-4 flex items-center gap-4">
            {photo ? (
              <div className="relative shrink-0">
                <img src={photo} alt="Farmer" className="w-20 h-20 object-cover rounded-xl" />
                <button type="button" onClick={() => setPhoto(null)} className="absolute -top-2 -right-2 bg-red-500 text-white w-6 h-6 rounded-full text-xs">✕</button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => photoRef.current?.click()}
                className="w-20 h-20 shrink-0 border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center text-gray-400"
              >
                <span className="text-2xl">📷</span>
                <span className="text-[10px]">Take photo</span>
              </button>
            )}
            <div>
              <p className="text-sm font-bold text-gray-800">Farmer photo</p>
              <p className="text-xs text-gray-500">A clear photo of the farmer&apos;s face.</p>
            </div>
            <input ref={photoRef} type="file" accept="image/*" capture="user" onChange={(e) => pick(e, "photo")} className="hidden" />
          </div>

          {/* Personal details */}
          <div className="bg-white rounded-xl shadow p-4 space-y-3">
            <div>
              <label className={label}>Full name *</label>
              <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={input} />
            </div>
            <div>
              <label className={label}>Phone number *</label>
              <input required type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={input} />
            </div>
            <div>
              <label className={label}>National ID number *</label>
              <input required value={form.idNumber} onChange={(e) => setForm({ ...form, idNumber: e.target.value })} className={input} />
            </div>
          </div>

          {/* Where the farmer lives */}
          <div className="bg-white rounded-xl shadow p-4 space-y-3">
            <p className="text-sm font-bold text-gray-800">Where the farmer lives</p>
            <div>
              <label className={label}>Region *</label>
              <select value={form.region} onChange={(e) => changeRegion(e.target.value)} className={input}>
                {Object.keys(REGIONS).map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className={label}>District *</label>
              <select value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className={input}>
                {REGIONS[form.region].map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={label}>Chiefdom</label>
                <input value={form.chiefdom} onChange={(e) => setForm({ ...form, chiefdom: e.target.value })} className={input} />
              </div>
              <div>
                <label className={label}>Village / Town *</label>
                <input required value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className={input} />
              </div>
            </div>
            <div>
              <label className={label}>Residential address *</label>
              <textarea
                required
                rows={2}
                placeholder="Street, house description, nearest landmark"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className={input}
              />
            </div>
          </div>

          {/* Farm and login */}
          <div className="bg-white rounded-xl shadow p-4 space-y-3">
            <div>
              <label className={label}>Farm size (acres)</label>
              <input value={form.farmSize} onChange={(e) => setForm({ ...form, farmSize: e.target.value })} className={input} />
            </div>
            <div>
              <label className={label}>Farmer login PIN (4-6 digits, leave blank for automatic)</label>
              <input
                inputMode="numeric"
                value={form.pin}
                onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, "").slice(0, 6) })}
                className={input}
              />
            </div>
          </div>

          <button type="submit" disabled={saving} className="w-full bg-orange-600 text-white py-3 rounded-xl font-bold hover:bg-orange-700 disabled:opacity-50">
            {saving ? "Saving..." : isOnline() ? "Save Farmer" : "💾 Save Offline"}
          </button>
        </form>
      </div>
    </div>
  );
}
