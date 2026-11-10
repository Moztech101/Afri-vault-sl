"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

function authHeaders(): Record<string, string> {
  let id = "";
  try {
    id = JSON.parse(localStorage.getItem("agri_admin") || "{}").id || "";
  } catch {}
  return { "x-admin-id": id };
}

export default function AdminFarmers() {
  const [farmers, setFarmers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_URL}/review/farmers`, { headers: authHeaders() });
        if (!res.ok) setError("Could not load farmers. Please sign in again.");
        else {
          const data = await res.json();
          setFarmers(Array.isArray(data) ? data : []);
        }
      } catch {
        setError("Network error. Please try again.");
      }
      setLoading(false);
    })();
  }, []);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return farmers;
    return farmers.filter((f) =>
      [f.full_name, f.phone, f.id_number, f.location, f.agent_name].some((v) => String(v ?? "").toLowerCase().includes(q)),
    );
  }, [farmers, search]);

  if (loading)
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );

  const flag = (ok: boolean) =>
    ok ? <span className="text-green-600">✓</span> : <span className="text-red-500">Missing</span>;

  return (
    <div>
      <div className="flex justify-between items-center mb-4 gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Farmers</h1>
          <p className="text-sm text-gray-500">{farmers.length} registered</p>
        </div>
        <Link href="/admin/farmers/new" className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-700">
          + Register Farmer
        </Link>
      </div>

      {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}

      <input
        placeholder="Search by name, phone, ID number, location or agent"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full max-w-md px-3 py-2.5 border border-gray-200 rounded-lg mb-4"
      />

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 font-semibold text-gray-600">Name</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Phone</th>
              <th className="px-4 py-3 font-semibold text-gray-600">National ID</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Location</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Agent</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Photo</th>
              <th className="px-4 py-3 font-semibold text-gray-600">ID card</th>
              <th className="px-4 py-3 font-semibold text-gray-600"></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((f) => (
              <tr key={f.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{f.full_name ?? "-"}</td>
                <td className="px-4 py-3">{f.phone ?? "-"}</td>
                <td className="px-4 py-3">{f.id_number ?? "-"}</td>
                <td className="px-4 py-3 max-w-[220px] truncate" title={f.location ?? ""}>{f.location ?? "-"}</td>
                <td className="px-4 py-3">{f.agent_name ?? "Office"}</td>
                <td className="px-4 py-3">{flag(!!f.has_photo)}</td>
                <td className="px-4 py-3">{flag(!!f.has_id_photo)}</td>
                <td className="px-4 py-3">
                  <Link href={`/admin/farmers/${f.id}`} className="text-xs bg-green-50 text-green-700 px-3 py-1 rounded-lg whitespace-nowrap">
                    Review →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {shown.length === 0 && !error && <div className="text-center p-12 text-gray-500">No farmers found.</div>}
    </div>
  );
}
