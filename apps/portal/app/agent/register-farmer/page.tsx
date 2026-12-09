"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { saveOfflineFarmer, isOnline } from "@/lib/offline-sync";
import { compressImage } from "@/lib/image";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

// Same districts as the admin Register Farmer form
const DISTRICTS = [
  "Western Area", "Bombali", "Koinadugu", "Port Loko", "Tonkolili", "Kambia", "Karene",
  "Bo", "Bonthe", "Moyamba", "Pujehun", "Kenema", "Kailahun", "Kono",
];

const genPin = () => {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return String(1000 + (a[0] % 9000));
};

const emptyForm = {
  fullName: "", phone: "", nationalId: "", district: "Western Area",
  chiefdom: "", village: "", farmSize: "", pin: "",
};
const nothing: any = null;

// The signed-in field agent's id travels with every request so the server knows who is asking
function agentHeader(): any {
  try {
    const a = JSON.parse(localStorage.getItem("agri_agent") || "null");
    return a && a.id ? { "x-agent-id": String(a.id) } : {};
  } catch {
    return {};
  }
}

export default function RegisterFarmer() {
  const router = useRouter();
  const photoRef = useRef(null as any);
  const idRef = useRef(null as any);
  const [agent, setAgent] = useState(nothing);
  const [form, setForm] = useState(emptyForm);
  const [photo, setPhoto] = useState(nothing);
  const [idPhoto, setIdPhoto] = useState(nothing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(nothing);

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

  const pick = async (e: any, which: string) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      if (which === "id") setIdPhoto(await compressImage(file, 1200, 0.75));
      else setPhoto(await compressImage(file, 800, 0.7));
    } catch {
      setError("Could not read that image. Please try another one.");
    }
    e.target.value = "";
  };

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    setError("");

    if (!form.nationalId.trim()) return setError("National ID number is required.");
    if (!idPhoto) return setError("Please add a photo of the National ID card.");

    setSaving(true);
    const pin = /^\d{4,6}$/.test(form.pin) ? form.pin : genPin();
    const location = [form.village, form.chiefdom, form.district].map((x) => x.trim()).filter(Boolean).join(", ");

    // The same fields the admin form sends
    const farmerData = {
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      nationalId: form.nationalId.trim(),
      district: form.district,
      chiefdom: form.chiefdom.trim(),
      village: form.village.trim(),
      location,
      farmSize: form.farmSize.trim(),
      pin,
      photoBase64: photo,
      idCardBase64: idPhoto,
      registeredBy: agent ? agent.id : undefined,
    };

    if (isOnline()) {
      try {
        const res = await fetch(`${API_URL}/farmers`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...agentHeader() },
          body: JSON.stringify(farmerData),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          // The server refused it (for example a duplicate phone or ID). Do not pretend it saved.
          setError((Array.isArray(data?.message) ? data.message.join(", ") : data?.message) || "Registration failed. Please check the details.");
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
          <h2 className="text-xl font-bold text-green-700">Farmer registered</h2>
          <p className="text-gray-700 font-medium mt-1">{result.name}</p>
          <p className="text-gray-500 text-sm">+{String(result.phone || "").replace(/^\+/, "")}</p>

          <div className="bg-white border rounded-xl p-4 my-4">
            <p className="text-xs text-gray-500 mb-1">Login PIN. Give this to the farmer now.</p>
            <p className="text-3xl font-bold tracking-widest text-gray-800">{result.pin}</p>
            <p className="text-xs text-gray-400 mt-1">It is shown only once.</p>
          </div>

          <p className="text-gray-500 text-xs mb-4">
            {result.offline ? "Saved offline. It will upload when you sync. The PIN works after syncing." : "Uploaded to the server. You can now create receipts for this farmer."}
          </p>

          <div className="flex gap-3">
            <button onClick={reset} className="flex-1 bg-orange-600 text-white py-3 rounded-xl font-bold">Register another</button>
            <Link href="/agent/dashboard" className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-bold flex items-center justify-center">Done</Link>
          </div>
        </div>
      </div>
    );
  }

  const input = "w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500";
  const label = "block text-sm font-medium text-gray-700 mb-1";

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-orange-600 text-white p-4 sticky top-0 z-10">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <Link href="/agent/dashboard" className="text-lg">←</Link>
          <h1 className="font-bold">Register Farmer</h1>
        </div>
      </div>

      <div className="max-w-lg mx-auto p-4">
        <p className="text-gray-500 text-sm mb-4">A National ID number and ID card photo are required.</p>

        {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}

        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-5 space-y-4">
          <div>
            <label className={label}>Full name *</label>
            <input required className={input} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </div>

          <div>
            <label className={label}>Phone number *</label>
            <input required type="tel" className={input} placeholder="+23277123456" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>

          <div>
            <label className={label}>National ID number *</label>
            <input required className={input} placeholder="e.g. SL123456789" value={form.nationalId} onChange={(e) => setForm({ ...form, nationalId: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label}>District *</label>
              <select required className={input} value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>
                {DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className={label}>Chiefdom</label>
              <input className={input} value={form.chiefdom} onChange={(e) => setForm({ ...form, chiefdom: e.target.value })} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label}>Village / Town *</label>
              <input required className={input} value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} />
            </div>
            <div>
              <label className={label}>Farm size</label>
              <input className={input} placeholder="e.g. 2 acres" value={form.farmSize} onChange={(e) => setForm({ ...form, farmSize: e.target.value })} />
            </div>
          </div>

          <div>
            <label className={label}>PIN (4 to 6 digits, leave blank to generate one)</label>
            <input
              className={input}
              inputMode="numeric"
              maxLength={6}
              placeholder="Auto-generate"
              value={form.pin}
              onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, "").slice(0, 6) })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label}>Farmer photo</label>
              <input ref={photoRef} type="file" accept="image/*" capture="user" className="hidden" onChange={(e) => pick(e, "photo")} />
              <button type="button" onClick={() => photoRef.current && photoRef.current.click()} className="w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 text-sm hover:border-green-500">
                {photo ? "📷 Change" : "📷 Take photo"}
              </button>
              {photo && <img src={photo} alt="Farmer" className="mt-2 w-full h-32 object-cover rounded-lg" />}
            </div>
            <div>
              <label className={label}>National ID card photo *</label>
              <input ref={idRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => pick(e, "id")} />
              <button type="button" onClick={() => idRef.current && idRef.current.click()} className="w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 text-sm hover:border-green-500">
                {idPhoto ? "🪪 Change" : "🪪 Photo of ID"}
              </button>
              {idPhoto && <img src={idPhoto} alt="ID card" className="mt-2 w-full h-32 object-cover rounded-lg" />}
            </div>
          </div>

          <button type="submit" disabled={saving} className="w-full bg-orange-600 hover:bg-orange-700 text-white font-semibold py-3 rounded-lg disabled:opacity-50">
            {saving ? "Registering..." : isOnline() ? "Register Farmer" : "💾 Save Offline"}
          </button>
        </form>
      </div>
    </div>
  );
}
