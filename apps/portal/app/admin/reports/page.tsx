"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function ReportsPage() {
  const [farmers, setFarmers] = useState<any[]>([]);
  const [receipts, setReceipts] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [storageFees, setStorageFees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch(`${API_URL}/farmers`).then(r => r.json()),
      fetch(`${API_URL}/intake-receipts`).then(r => r.json()),
      fetch(`${API_URL}/payments`).then(r => r.json()),
      fetch(`${API_URL}/storage-fees`).then(r => r.json()),
    ]).then(([f, r, p, s]) => {
      setFarmers(Array.isArray(f) ? f : []);
      setReceipts(Array.isArray(r) ? r : []);
      setPayments(Array.isArray(p) ? p : []);
      setStorageFees(Array.isArray(s) ? s : []);
      setLoading(false);
    });
  }, []);

  const downloadCSV = (filename: string, headers: string[], rows: any[][]) => {
    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const today = () => new Date().toISOString().split("T")[0];
  const day = (v: any) => (v ? new Date(v).toLocaleDateString() : "");
  const farmerNameOf = (id: any) => {
    const f = farmers.find((x: any) => String(x.id) === String(id));
    return f ? f.full_name : String(id || "");
  };

  const exportFarmers = () => {
    const headers = ["ID", "Full Name", "Phone", "National ID", "Location", "Farm Size", "Status", "Date Registered"];
    const rows = farmers.map(f => [
      f.id, f.full_name, f.phone, f.id_number || "N/A", f.location || "N/A",
      f.farm_size || "N/A", f.status || "", day(f.created_at)
    ]);
    downloadCSV(`farmers_${today()}.csv`, headers, rows);
  };

  const exportReceipts = () => {
    const headers = ["Receipt #", "Farmer", "Crop", "Variety", "Grade", "Net Weight (kg)", "Price/kg (NLe)", "Total Value (NLe)", "Warehouse", "Date"];
    const rows = receipts.map(r => [
      r.receipt_number, r.farmer_name || farmerNameOf(r.farmer_id), r.crop_type, r.variety || "N/A", r.quality_grade || "",
      r.net_weight_kg, r.price_per_kg, r.total_value, r.warehouse_name || "", day(r.created_at)
    ]);
    downloadCSV(`receipts_${today()}.csv`, headers, rows);
  };

  const exportPayments = () => {
    const headers = ["ID", "Farmer", "Receipt #", "Amount (NLe)", "Method", "Status", "Date"];
    const rows = payments.map(p => [
      p.id, p.farmer_name || farmerNameOf(p.farmer_id), p.receipt_number || "", p.amount, p.payment_method || "Cash",
      p.status || "", day(p.created_at)
    ]);
    downloadCSV(`payments_${today()}.csv`, headers, rows);
  };

  const exportStorageFees = () => {
    const headers = ["ID", "Receipt #", "Farmer", "Weight (kg)", "Rate (NLe/kg/month)", "Months", "Total Fee (NLe)", "Status", "Date"];
    const rows = storageFees.map(s => [
      s.id, s.receipt_number || "", s.farmer_name || farmerNameOf(s.farmer_id), s.net_weight_kg, s.fee_per_kg_per_month,
      s.months_stored, s.total_fee, s.status, day(s.created_at)
    ]);
    downloadCSV(`storage_fees_${today()}.csv`, headers, rows);
  };

  const exportMasterReport = () => {
    const headers = ["Report Type", "Total Records", "Total Value (NLe)", "Period"];
    const totalReceiptsValue = receipts.reduce((sum, r) => sum + (Number(r.total_value) || 0), 0);
    const totalPayments = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const totalFees = storageFees.reduce((sum, s) => sum + (Number(s.total_fee) || 0), 0);
    const totalPaidFees = storageFees.filter(s => s.status === 'paid').reduce((sum, s) => sum + (Number(s.total_fee) || 0), 0);

    const rows = [
      ["Registered Farmers", farmers.length, "-", "All time"],
      ["Warehouse Receipts", receipts.length, totalReceiptsValue, "All time"],
      ["Payments Made", payments.length, totalPayments, "All time"],
      ["Storage Fees Generated", storageFees.length, totalFees, "All time"],
      ["Storage Fees Collected", storageFees.filter(s => s.status === 'paid').length, totalPaidFees, "All time"],
      ["Pending Storage Fees", storageFees.filter(s => s.status === 'pending').length, totalFees - totalPaidFees, "All time"],
    ];
    downloadCSV(`master_report_${today()}.csv`, headers, rows);
  };

  if (loading) return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div></div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-2">📊 Reports & Exports</h1>
      <p className="text-gray-500 mb-6">Download data for government, NGOs, banks, and partners</p>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-blue-50 rounded-xl p-4 text-center">
          <p className="text-xs text-blue-600 font-medium">Farmers</p>
          <p className="text-2xl font-bold text-blue-800">{farmers.length}</p>
        </div>
        <div className="bg-green-50 rounded-xl p-4 text-center">
          <p className="text-xs text-green-600 font-medium">Receipts</p>
          <p className="text-2xl font-bold text-green-800">{receipts.length}</p>
        </div>
        <div className="bg-orange-50 rounded-xl p-4 text-center">
          <p className="text-xs text-orange-600 font-medium">Payments</p>
          <p className="text-2xl font-bold text-orange-800">{payments.length}</p>
        </div>
        <div className="bg-purple-50 rounded-xl p-4 text-center">
          <p className="text-xs text-purple-600 font-medium">Storage Fees</p>
          <p className="text-2xl font-bold text-purple-800">{storageFees.length}</p>
        </div>
      </div>

      {/* Export Buttons */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow p-6">
          <div className="text-3xl mb-3">👨‍🌾</div>
          <h3 className="font-bold text-gray-800 mb-1">Farmers Report</h3>
          <p className="text-sm text-gray-500 mb-4">{farmers.length} registered farmers</p>
          <button onClick={exportFarmers} className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition">
            Download CSV
          </button>
        </div>

        <div className="bg-white rounded-xl shadow p-6">
          <div className="text-3xl mb-3">📋</div>
          <h3 className="font-bold text-gray-800 mb-1">Receipts Report</h3>
          <p className="text-sm text-gray-500 mb-4">{receipts.length} warehouse receipts</p>
          <button onClick={exportReceipts} className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition">
            Download CSV
          </button>
        </div>

        <div className="bg-white rounded-xl shadow p-6">
          <div className="text-3xl mb-3">💰</div>
          <h3 className="font-bold text-gray-800 mb-1">Payments Report</h3>
          <p className="text-sm text-gray-500 mb-4">{payments.length} payments recorded</p>
          <button onClick={exportPayments} className="w-full bg-orange-600 text-white py-2 rounded-lg hover:bg-orange-700 transition">
            Download CSV
          </button>
        </div>

        <div className="bg-white rounded-xl shadow p-6">
          <div className="text-3xl mb-3">🏭</div>
          <h3 className="font-bold text-gray-800 mb-1">Storage Fees Report</h3>
          <p className="text-sm text-gray-500 mb-4">{storageFees.length} fee records</p>
          <button onClick={exportStorageFees} className="w-full bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700 transition">
            Download CSV
          </button>
        </div>

        <div className="bg-white rounded-xl shadow p-6 md:col-span-2 lg:col-span-2">
          <div className="text-3xl mb-3">📈</div>
          <h3 className="font-bold text-gray-800 mb-1">Master Summary Report</h3>
          <p className="text-sm text-gray-500 mb-4">Complete business overview for stakeholders</p>
          <button onClick={exportMasterReport} className="w-full bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 transition">
            Download Master Report
          </button>
        </div>
      </div>

      <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-xl p-4">
        <p className="text-sm text-yellow-800">
          <strong>💡 Tip:</strong> These CSV files can be opened in Excel, Google Sheets, or any spreadsheet software. Share them with banks for collateral verification, NGOs for project reporting, or the Ministry of Agriculture for national statistics.
        </p>
      </div>
    </div>
  );
}
