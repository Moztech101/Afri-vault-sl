"use client";

import { useState, useEffect } from "react";
import { fetchMarketplaceListings, submitInquiry } from "@/lib/api";

export default function MarketplacePage() {
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [inquiryForm, setInquiryForm] = useState<any>(null);
  const [inquiryData, setInquiryData] = useState({ buyer_name: "", buyer_phone: "", buyer_email: "", message: "" });
  const [inquirySent, setInquirySent] = useState(false);

  useEffect(() => {
    fetchMarketplaceListings().then((data) => {
      setListings(data);
      setLoading(false);
    });
  }, []);

  async function handleInquiry(e: React.FormEvent) {
    e.preventDefault();
    await submitInquiry({ ...inquiryData, receipt_id: inquiryForm });
    setInquirySent(true);
    setTimeout(() => { setInquiryForm(null); setInquirySent(false); }, 3000);
  }

  if (loading) return <div className="text-center py-20 text-gray-500">Loading marketplace...</div>;

  return (
    <div>
      <h2 className="text-3xl font-bold text-gray-800 mb-2">Buyer Marketplace</h2>
      <p className="text-gray-500 mb-6">Browse available warehouse inventory. Contact sellers to place bids or arrange export.</p>

      {listings.length === 0 ? (
        <div className="bg-white rounded-xl shadow p-12 text-center">
          <p className="text-gray-500 text-lg">No listings available yet.</p>
          <p className="text-gray-400 text-sm mt-2">Inventory will appear here when intake receipts are marked as STORED.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {listings.map((item: any) => (
            <div key={item.receipt_id} className="bg-white rounded-xl shadow p-5 hover:shadow-lg transition">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="font-bold text-lg">{item.crop_type}</h3>
                  <p className="text-xs text-gray-500 font-mono">{item.receipt_number}</p>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  item.grade?.includes('A') ? 'bg-emerald-100 text-emerald-800' :
                  item.grade?.includes('B') ? 'bg-blue-100 text-blue-800' :
                  item.grade?.includes('C') ? 'bg-amber-100 text-amber-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {item.grade}
                </span>
              </div>

              <div className="space-y-2 text-sm mb-4">
                <div className="flex justify-between"><span className="text-gray-500">Net Weight</span><span className="font-semibold">{Number(item.net_weight_kg).toLocaleString()} kg</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Price/kg</span><span className="font-semibold text-emerald-700">SLL {Number(item.price_per_kg).toFixed(2)}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Total Value</span><span className="font-semibold">SLL {Number(item.gross_value).toLocaleString()}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Warehouse</span><span className="font-medium">{item.warehouse}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">District</span><span className="font-medium">{item.district}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Farmer</span><span className="font-medium">{item.farmer_name}</span></div>
              </div>

              <button
                onClick={() => setInquiryForm(item.receipt_id)}
                className="w-full bg-emerald-600 text-white font-semibold py-2 rounded-lg hover:bg-emerald-700 transition"
              >
                Contact to Buy
              </button>
            </div>
          ))}
        </div>
      )}

      {inquiryForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold mb-4">Send Inquiry</h3>
            {inquirySent ? (
              <div className="text-center py-8">
                <p className="text-emerald-600 text-lg font-semibold">✅ Inquiry Sent!</p>
                <p className="text-gray-500 text-sm mt-2">A warehouse manager will contact you shortly.</p>
              </div>
            ) : (
              <form onSubmit={handleInquiry} className="space-y-3">
                <input required placeholder="Your Name" className="w-full border rounded-lg px-3 py-2" value={inquiryData.buyer_name} onChange={e => setInquiryData({...inquiryData, buyer_name: e.target.value})} />
                <input required placeholder="Phone Number" className="w-full border rounded-lg px-3 py-2" value={inquiryData.buyer_phone} onChange={e => setInquiryData({...inquiryData, buyer_phone: e.target.value})} />
                <input placeholder="Email (optional)" className="w-full border rounded-lg px-3 py-2" value={inquiryData.buyer_email} onChange={e => setInquiryData({...inquiryData, buyer_email: e.target.value})} />
                <textarea placeholder="Message (optional)" rows={3} className="w-full border rounded-lg px-3 py-2" value={inquiryData.message} onChange={e => setInquiryData({...inquiryData, message: e.target.value})} />
                <div className="flex gap-2">
                  <button type="button" onClick={() => setInquiryForm(null)} className="flex-1 bg-gray-200 text-gray-700 font-semibold py-2 rounded-lg">Cancel</button>
                  <button type="submit" className="flex-1 bg-emerald-600 text-white font-semibold py-2 rounded-lg hover:bg-emerald-700">Send</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
