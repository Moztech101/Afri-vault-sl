"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

function authHeaders(): Record<string, string> {
  let id = "";
  try {
    id = JSON.parse(localStorage.getItem("agri_admin") || "{}").id || "";
  } catch {}
  return { "x-admin-id": id };
}

const fmtDate = (d: any) => (d ? new Date(d).toLocaleString() : "-");
const fmtNum = (n: any) => (n == null || n === "" ? "-" : Number(n).toLocaleString());

export default function FarmerProfile() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [farmer, setFarmer] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [zoom, setZoom] = useState<{ src: string; title: string } | null>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const res = await fetch(`${API_URL}/review/farmers/${id}`, { headers: authHeaders() });
        const data = await res.json().catch(() => null);
        if (!res.ok) setError(data?.message || "Could not load this farmer.");
        else setFarmer(data);
      } catch {
        setError("Network error. Please try again.");
      }
      setLoading(false);
    })();
  }, [id]);

  if (loading)
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );

  if (error || !farmer)
    return (
      <div>
        <Link href="/admin/farmers" className="text-sm text-green-700">← Back to farmers</Link>
        <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg mt-4 text-sm">{error || "Farmer not found."}</div>
      </div>
    );

  const safeName = String(farmer.full_name || "farmer").replace(/[^a-z0-9]+/gi, "-");

  const PhotoCard = ({ title, src, file }: { title: string; src?: string | null; file: string }) => (
    <div className="bg-white rounded-xl shadow p-4">
      <p className="font-semibold text-gray-800 mb-3">{title}</p>
      {src ? (
        <>
          <img
            src={src}
            alt={title}
            onClick={() => setZoom({ src, title })}
            className="w-full max-h-96 object-contain rounded-lg border cursor-zoom-in bg-gray-50"
          />
          <div className="flex gap-3 mt-3 print:hidden">
            <button onClick={() => setZoom({ src, title })} className="text-xs bg-gray-100 text-gray-700 px-3 py-1.5 rounded-lg">Enlarge</button>
            <a href={src} download={file} className="text-xs bg-green-50 text-green-700 px-3 py-1.5 rounded-lg">Download</a>
          </div>
        </>
      ) : (
        <div className="h-40 flex items-center justify-center bg-red-50 text-red-600 rounded-lg text-sm">No photo on file</div>
      )}
    </div>
  );

  const Row = ({ label, value }: { label: string; value: any }) => (
    <div className="flex justify-between gap-4 py-2 border-b last:border-0 text-sm">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-800 text-right">{value ?? "-"}</span>
    </div>
  );

  return (
    <div>
      <div className="flex justify-between items-center mb-4 print:hidden">
        <Link href="/admin/farmers" className="text-sm text-green-700">← Back to farmers</Link>
        <button onClick={() => window.print()} className="bg-gray-800 text-white px-4 py-2 rounded-lg text-sm">
          Print / Save as PDF
        </button>
      </div>

      <h1 className="text-2xl font-bold text-gray-800 mb-1">{farmer.full_name}</h1>
      <p className="text-sm text-gray-500 mb-5">Farmer review record · printed {new Date().toLocaleDateString()}</p>

      <div className="grid md:grid-cols-2 gap-4 mb-4">
        <PhotoCard title="Farmer photo" src={farmer.photo_url} file={`${safeName}-photo.jpg`} />
        <PhotoCard title="National ID card" src={farmer.id_photo_url} file={`${safeName}-id-card.jpg`} />
      </div>

      <div className="grid md:grid-cols-2 gap-4 mb-4">
        <div className="bg-white rounded-xl shadow p-4">
          <p className="font-semibold text-gray-800 mb-2">Details</p>
          <Row label="Full name" value={farmer.full_name} />
          <Row label="Phone" value={farmer.phone} />
          <Row label="National ID number" value={farmer.id_number} />
          <Row label="Location" value={farmer.location} />
          <Row label="Farm size" value={farmer.farm_size} />
          <Row label="Status" value={farmer.status} />
          <Row label="Registered" value={fmtDate(farmer.created_at)} />
        </div>

        <div className="bg-white rounded-xl shadow p-4">
          <p className="font-semibold text-gray-800 mb-2">Registered by</p>
          {farmer.agent_name ? (
            <>
              <Row label="Agent" value={farmer.agent_name} />
              <Row label="Agent phone" value={farmer.agent_phone ? `+${farmer.agent_phone}` : "-"} />
              <Row label="Agent district" value={farmer.agent_district} />
            </>
          ) : (
            <p className="text-sm text-gray-500">Registered from the office (no field agent).</p>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <p className="font-semibold text-gray-800 p-4 pb-2">Receipts ({farmer.receipts?.length ?? 0})</p>
        {farmer.receipts?.length ? (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-gray-600">Receipt</th>
                <th className="px-4 py-2 text-gray-600">Crop</th>
                <th className="px-4 py-2 text-gray-600">Weight (kg)</th>
                <th className="px-4 py-2 text-gray-600">Value (NLe)</th>
                <th className="px-4 py-2 text-gray-600">Date</th>
              </tr>
            </thead>
            <tbody>
              {farmer.receipts.map((r: any) => (
                <tr key={r.id} className="border-t">
                  <td className="px-4 py-2 font-mono text-xs">{r.receipt_number}</td>
                  <td className="px-4 py-2">{r.crop_type ?? "-"}</td>
                  <td className="px-4 py-2">{fmtNum(r.net_weight_kg)}</td>
                  <td className="px-4 py-2">{fmtNum(r.total_value)}</td>
                  <td className="px-4 py-2">{fmtDate(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-gray-500 p-4 pt-0">No receipts yet.</p>
        )}
      </div>

      {zoom && (
        <div className="fixed inset-0 bg-black/80 z-50 flex flex-col items-center justify-center p-4 print:hidden" onClick={() => setZoom(null)}>
          <p className="text-white mb-3 text-sm">{zoom.title} (tap anywhere to close)</p>
          <img src={zoom.src} alt={zoom.title} className="max-w-full max-h-[85vh] object-contain rounded-lg" />
        </div>
      )}
    </div>
  );
}
