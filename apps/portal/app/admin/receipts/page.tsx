"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function AdminReceipts() {
  const [receipts, setReceipts] = useState<any[]>([]);
  const [farmers, setFarmers] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [storageFees, setStorageFees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_URL}/intake-receipts`)
      .then((r) => r.json())
      .then((data) => { setReceipts(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));

    fetch(`${API_URL}/farmers`)
      .then((r) => r.json())
      .then((data) => setFarmers(Array.isArray(data) ? data : []));

    fetch(`${API_URL}/warehouses`)
      .then((r) => r.json())
      .then((data) => setWarehouses(Array.isArray(data) ? data : []));

    fetch(`${API_URL}/storage-fees`)
      .then((r) => r.json())
      .then((data) => setStorageFees(Array.isArray(data) ? data : []));
  }, []);

  const getFarmerName = (farmerId: string) => {
    const f = farmers.find((farmer) => farmer.id === farmerId);
    return f ? `${f.firstName} ${f.lastName}` : farmerId;
  };

  const getWarehouseName = (warehouseId: string) => {
    const w = warehouses.find((wh) => wh.id === warehouseId);
    return w ? w.warehouseName : warehouseId;
  };

  const getStorageFee = (receiptId: string) => {
    const fee = storageFees.find((sf) => sf.receipt_id === receiptId);
    return fee ? Number(fee.total_fee) : 0;
  };

  if (loading) return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div></div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Warehouse Receipts</h1>
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 font-semibold text-gray-600">Receipt #</th>
              <th className="px-4 py-3 font-semibold text-gray-600">QR</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Farmer</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Warehouse</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Crop</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Net (kg)</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Value (Le)</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Storage Fee</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Balance (Le)</th>
              <th className="px-4 py-3 font-semibold text-gray-600">Date</th>
            </tr>
          </thead>
          <tbody>
            {receipts.map((r) => (
              <tr key={r.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-xs">{r.receiptNumber}</td>
                <td className="px-4 py-3">
                  {r.qrCodeUrl && <img src={r.qrCodeUrl} alt="QR" className="w-12 h-12" />}
                </td>
                <td className="px-4 py-3 font-medium">{getFarmerName(r.farmerId)}</td>
                <td className="px-4 py-3">{getWarehouseName(r.warehouseId)}</td>
                <td className="px-4 py-3">{r.cropType} {r.variety || ''}</td>
                <td className="px-4 py-3">{Number(r.netWeightKg).toFixed(1)}</td>
                <td className="px-4 py-3 font-semibold">Le {Number(r.grossValue).toLocaleString()}</td>
                <td className="px-4 py-3 text-orange-600 font-semibold">Le {getStorageFee(r.id).toLocaleString()}</td>
                <td className="px-4 py-3 text-green-600 font-semibold">Le {Number(r.balanceAmount).toLocaleString()}</td>
                <td className="px-4 py-3 text-gray-500">{new Date(r.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
