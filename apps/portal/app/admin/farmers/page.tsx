"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function AdminFarmers() {
  const [farmers, setFarmers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/farmers`)
      .then((r) => r.json())
      .then((data) => {
        setFarmers(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filtered = farmers.filter((f) =>
    `${f.firstName} ${f.lastName} ${f.phoneNumber} ${f.nationalId}`.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div></div>;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Registered Farmers</h1>
      <input
        type="text"
        placeholder="Search farmers..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full max-w-md px-4 py-3 border border-gray-200 rounded-xl mb-6 focus:outline-none focus:ring-2 focus:ring-green-500"
      />
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Name</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Phone</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">National ID</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">District</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Village</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Registered</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((farmer) => (
              <tr key={farmer.id} className="border-t hover:bg-gray-50">
                <td className="px-6 py-4 font-medium">{farmer.firstName} {farmer.lastName}</td>
                <td className="px-6 py-4">{farmer.phoneNumber}</td>
                <td className="px-6 py-4">{farmer.nationalId}</td>
                <td className="px-6 py-4">{farmer.district}</td>
                <td className="px-6 py-4">{farmer.village}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{new Date(farmer.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
