"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function SmsLogs() {
  const [logs, setLogs] = useState<any[]>([]);
  const [farmers, setFarmers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_URL}/sms/logs`)
      .then((r) => r.json())
      .then((data) => { setLogs(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
    
    fetch(`${API_URL}/farmers`)
      .then((r) => r.json())
      .then((data) => setFarmers(Array.isArray(data) ? data : []));
  }, []);

  const getFarmerName = (farmerId: string) => {
    const f = farmers.find((farmer) => farmer.id === farmerId);
    return f ? (f.full_name || `${f.firstName || ""} ${f.lastName || ""}`.trim() || farmerId) : farmerId;
  };

  const getStatusColor = (status: string) => {
    if (status === 'simulated') return 'bg-blue-100 text-blue-700';
    if (status === 'sent') return 'bg-green-100 text-green-700';
    if (status === 'failed') return 'bg-red-100 text-red-700';
    return 'bg-gray-100 text-gray-600';
  };

  if (loading) return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div></div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-2">SMS Notifications</h1>
      <p className="text-gray-500 mb-6">Messages sent to farmers. Status shows if message was simulated (ready for real SMS API) or actually sent.</p>
      
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 font-semibold text-gray-600">Date</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Farmer</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Phone</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Message</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Status</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3 whitespace-nowrap">{new Date(log.created_at).toLocaleString()}</td>
                <td className="px-4 py-3 font-medium">{getFarmerName(log.farmer_id)}</td>
                <td className="px-4 py-3 font-mono text-xs">{log.phone_number}</td>
                <td className="px-4 py-3 max-w-md truncate" title={log.message}>{log.message}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(log.status)}`}>
                    {log.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {logs.length === 0 && (
        <div className="text-center p-12 text-gray-500">
          No SMS messages yet. Create a receipt or payment to see notifications here!
        </div>
      )}
    </div>
  );
}
