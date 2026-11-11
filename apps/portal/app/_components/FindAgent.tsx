"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { REGIONS } from "@/lib/locations";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

// Shown only if no agents are listed yet. Change these to your real office contacts.
const OFFICE_PHONE = "+232 77 000 000";
const OFFICE_EMAIL = "agent@agrivault.sl";

const digits = (p: any) => String(p ?? "").replace(/\D/g, "");

export default function FindAgent() {
  const [agents, setAgents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [district, setDistrict] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_URL}/agents/public`);
        if (!res.ok) throw new Error("failed");
        const data = await res.json();
        setAgents(Array.isArray(data) ? data : []);
      } catch {
        setFailed(true);
      }
      setLoading(false);
    })();
  }, []);

  // Group agents under their region, in the same order as the admin form
  const groups = useMemo(() => {
    const shown = district ? agents.filter((a) => a.district === district) : agents;
    const used = new Set<any>();
    const out: { region: string; list: any[] }[] = [];
    for (const [region, districts] of Object.entries(REGIONS)) {
      const list = shown.filter((a) => districts.includes(a.district) || a.district === region);
      list.forEach((a) => used.add(a));
      if (list.length) out.push({ region, list });
    }
    const rest = shown.filter((a) => !used.has(a));
    if (rest.length) out.push({ region: "Other areas", list: rest });
    return out;
  }, [agents, district]);

  const nameOf = (a: any) => a.full_name ?? a.fullName ?? a.name ?? "Agent";

  return (
    <div className="min-h-screen bg-green-50 p-4">
      <div className="max-w-lg mx-auto">
        <div className="text-center my-6">
          <p className="text-2xl font-bold text-green-700">AgriVault-SL</p>
          <h1 className="text-xl font-bold text-gray-800 mt-3">Register as a farmer</h1>
          <p className="text-sm text-gray-600 mt-2">
            Visit your nearest AgriVault agent. They will register you and give you your PIN to sign in.
          </p>
        </div>

        <div className="bg-white rounded-xl shadow p-4 mb-4 text-sm text-gray-700">
          <p className="font-semibold mb-1">Please bring:</p>
          <ul className="list-disc list-inside space-y-0.5 text-gray-600">
            <li>Your National ID card</li>
            <li>Your phone number</li>
            <li>Details of your farm and village</li>
          </ul>
        </div>

        <label className="block text-xs font-medium text-gray-600 mb-1">Find an agent in your district</label>
        <select
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-white mb-5"
        >
          <option value="">All districts</option>
          {Object.entries(REGIONS).map(([region, districts]) => (
            <optgroup key={region} label={region}>
              {districts.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </optgroup>
          ))}
        </select>

        {loading && <p className="text-center text-gray-500 text-sm py-6">Loading agents...</p>}

        {!loading &&
          groups.map((g) => (
            <div key={g.region} className="mb-5">
              <p className="text-xs font-bold uppercase tracking-wide text-green-700 mb-2">{g.region}</p>
              <div className="space-y-3">
                {g.list.map((a) => {
                  const d = digits(a.phone);
                  return (
                    <div key={a.id ?? d} className="bg-white rounded-xl shadow p-4">
                      <p className="font-bold text-gray-800">{nameOf(a)}</p>
                      <p className="text-xs text-gray-500">{a.district || "-"}</p>
                      {d && <p className="text-sm text-gray-700 mt-1">+{d}</p>}
                      <div className="flex gap-2 flex-wrap mt-3">
                        {d && (
                          <a href={`tel:+${d}`} className="text-xs bg-green-600 text-white px-4 py-2 rounded-lg">📞 Call</a>
                        )}
                        {d && (
                          <a href={`https://wa.me/${d}`} target="_blank" rel="noreferrer" className="text-xs bg-emerald-100 text-emerald-800 px-4 py-2 rounded-lg">
                            WhatsApp
                          </a>
                        )}
                        {a.email && (
                          <a href={`mailto:${a.email}`} className="text-xs bg-gray-100 text-gray-700 px-4 py-2 rounded-lg">✉️ Email</a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

        {!loading && groups.length === 0 && (
          <div className="bg-white rounded-xl shadow p-5 text-center text-sm text-gray-700">
            <p className="font-semibold">
              {district ? `No agent is listed in ${district} yet.` : failed ? "Could not load the agent list." : "No agents are listed yet."}
            </p>
            <p className="text-gray-500 mt-2">Please contact the AgriVault office:</p>
            <p className="mt-2 font-medium">{OFFICE_PHONE}</p>
            <p className="font-medium">{OFFICE_EMAIL}</p>
          </div>
        )}

        <p className="text-center text-sm text-gray-600 mt-6">
          Already registered?{" "}
          <Link href="/farmer/login" className="text-green-700 font-semibold underline">Farmer login</Link>
        </p>
      </div>
    </div>
  );
}
