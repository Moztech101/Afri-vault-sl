"use client";

import { useRef, useState } from "react";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

const DISTRICTS = [
  "Western Area", "Bombali", "Koinadugu", "Port Loko", "Tonkolili", "Kambia", "Karene",
  "Bo", "Bonthe", "Moyamba", "Pujehun", "Kenema", "Kailahun", "Kono",
];

// Shrinks a photo in the browser so uploads stay small
async function compressImage(file: File, maxSize: number, quality: number): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = dataUrl;
  });
  const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

const emptyForm = {
  fullName: "", phone: "", nationalId: "", district: "Western Area",
  chiefdom: "", village: "", farmSize: "", pin: "",
};

export default function RegisterFarmerPage() {
  const [form, setForm] = useState(emptyForm);
  const [photo, setPhoto] = useState<string | null>(null);
  const [idPhoto, setIdPhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<any>(null);
  const photoRef = useRef<HTMLInputElement>(null);
  const idRef = useRef<HTMLInputElement>(null);

  const pickPhoto = async (e: React.ChangeEvent<HTMLInputElement>, which: "photo" | "id") => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = which === "id" ? await compressImage(file, 1200, 0.75) : await compressImage(file, 800, 0.7);
      which === "id" ? setIdPhoto(data) : setPhoto(data);
    } catch {
      setError("Could not read that image. Please try another one.");
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!form.nationalId.trim()) return setError("National ID number is required.");
    if (!idPhoto) return setError("Please add a photo of the National ID card.");

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/farmers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: form.fullName,
          phone: form.phone,
          nationalId: form.nationalId,
          district: form.district,
          chiefdom: form.chiefdom,
          village: form.village,
          farmSize: form.farmSize,
          pin: form.pin || undefined,
          photoBase64: photo,
          idCardBase64: idPhoto,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(
          (Array.isArray(data?.message) ? data.message.join(", ") : data?.message) ||
            "Registration failed. Please check the details."
        );
      } else {
        setCreated(data);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setForm(emptyForm);
    setPhoto(null);
    setIdPhoto(null);
    setCreated(null);
    setError("");
  };

  if (created) {
    return (
      <div className="max-w-lg mx-auto">
        <div className="bg-green-50 border border-green-200 rounded-2xl p-6 text-center">
          <div className="text-5xl mb-3">✅</div>
          <h1 className="text-xl font-bold text-green-800 mb-1">Farmer registered</h1>
          <p className="text-gray-700 font-medium">{created.full_name}</p>
          <p className="text-gray-500 text-sm mb-4">+{created.phone}</p>

          <div className="bg-white border rounded-xl p-4 mb-4">
            <p className="text-xs text-gray-500 mb-1">Login PIN. Give this to the farmer now.</p>
            <p className="text-3xl font-bold tracking-widest text-gray-800">{created.pin}</p>
            <p className="text-xs text-gray-400 mt-1">It is shown only once.</p>
          </div>

          <div className="flex gap-3 justify-center">
            <button onClick={reset} className="bg-green-600 text-white px-5 py-2 rounded-lg text-sm">
              Register another
            </button>
            <Link href="/admin/farmers" className="bg-white border px-5 py-2 rounded-lg text-sm text-gray-700">
              View farmers
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const input = "w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500";
  const label = "block text-sm font-medium text-gray-700 mb-1";

  return (
    <div className="max-w-lg mx-auto">
      <h1 className="text-2xl font-bold text-gray-800 mb-1">Register Farmer</h1>
      <p className="text-gray-500 text-sm mb-6">A National ID number and ID card photo are required.</p>

      {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}

      <form onSubmit={submit} className="bg-white rounded-xl shadow p-5 space-y-4">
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
            <input ref={photoRef} type="file" accept="image/*" capture="user" className="hidden" onChange={(e) => pickPhoto(e, "photo")} />
            <button type="button" onClick={() => photoRef.current?.click()} className="w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 text-sm hover:border-green-500">
              {photo ? "📷 Change" : "📷 Take photo"}
            </button>
            {photo && <img src={photo} alt="Farmer" className="mt-2 w-full h-32 object-cover rounded-lg" />}
          </div>
          <div>
            <label className={label}>National ID card photo *</label>
            <input ref={idRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => pickPhoto(e, "id")} />
            <button type="button" onClick={() => idRef.current?.click()} className="w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 text-sm hover:border-green-500">
              {idPhoto ? "🪪 Change" : "🪪 Photo of ID"}
            </button>
            {idPhoto && <img src={idPhoto} alt="ID card" className="mt-2 w-full h-32 object-cover rounded-lg" />}
          </div>
        </div>

        <button type="submit" disabled={loading} className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg disabled:opacity-50">
          {loading ? "Registering..." : "Register Farmer"}
        </button>
      </form>
    </div>
  );
}
