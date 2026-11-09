"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

async function fetchList(url: string): Promise<any[]> {
  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export default function AdminFarmers() {
  const [farmers, setFarmers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchList(`${API_URL}/farmers`).then((data) => {
      setFarmers(data);
      setLoading(false);
    });
  }, []);

  const filtered = farmers.filter((f) =>
    `${f.full_name || ""} ${f.phone || ""} ${f.id_number || ""} ${f.location || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  if (loading)
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
           <h1 className="text-2xl font-bold text-gray-800">Registered Farmers</h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">{farmers.length} total</span>
          <a href="/admin/farmers/new" className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-700">
            + Register Farmer
          </a>
        </div>
      </div>
      <input
        type="text"
        placeholder="Search by name, phone, ID or location..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full max-w-md px-4 py-3 border border-gray-200 rounded-xl mb-6 focus:outline-none focus:ring-2 focus:ring-green-500"
      />
      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Name</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Phone</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">National ID</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Location</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Farm Size</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((farmer) => (
              <tr key={farmer.id} className="border-t hover:bg-gray-50">
                <td className="px-6 py-4 font-medium">{farmer.full_name || "-"}</td>
                <td className="px-6 py-4">{farmer.phone ? `+${farmer.phone}` : "-"}</td>
                <td className="px-6 py-4">{farmer.id_number || "-"}</td>
                <td className="px-6 py-4">{farmer.location || "-"}</td>
                <td className="px-6 py-4">{farmer.farm_size || "-"}</td>
                <td className="px-6 py-4">
                  <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                    {farmer.status || "active"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filtered.length === 0 && (
        <div className="text-center p-12 text-gray-500">No farmers found.</div>
      )}
    </div>
  );
}
