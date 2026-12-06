"use client";

import { nle } from "@/lib/currency";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

const n = (v: any) => Number(v) || 0;
const money = (v: any) => nle(v);

async function getList(url: string, headers: Record<string, string> = {}): Promise<any[]> {
  try {
    const res = await fetch(url, { headers, cache: "no-store" });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function currentAdmin(): { id: string; name: string } {
  try {
    const a = JSON.parse(localStorage.getItem("agri_admin") || "{}");
    return { id: String(a.id || a.adminId || ""), name: String(a.fullName || a.username || "") };
  } catch {
    return { id: "", name: "" };
  }
}

export default function NewPayment() {
  const router = useRouter();
  const [farmers, setFarmers] = useState<any[]>([]);
  const [receipts, setReceipts] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    farmerId: "",
    receiptId: "",
    amount: "",
    paymentMethod: "Cash",
    processedBy: "",
    notes: "",
  });

  useEffect(() => {
    const admin = currentAdmin();
    setForm((f) => ({ ...f, processedBy: admin.name }));
    (async () => {
      const [fa, pa] = await Promise.all([getList(`${API_URL}/farmers`), getList(`${API_URL}/payments`)]);
      let rc = await getList(`${API_URL}/review/receipts`, { "x-admin-id": admin.id });
      if (rc.length === 0) rc = await getList(`${API_URL}/intake-receipts`);
      setFarmers(fa);
      setPayments(pa);
      setReceipts(rc);
    })();
  }, []);

  const farmerReceipts = useMemo(
    () => receipts.filter((r) => form.farmerId && String(r.farmer_id) === form.farmerId),
    [receipts, form.farmerId]
  );

  const paidOn = (receiptId: string) =>
    payments.filter((p) => String(p.receipt_id) === String(receiptId)).reduce((s, p) => s + n(p.amount), 0);

  const selectedReceipt = receipts.find((r) => String(r.id) === form.receiptId);
  const owed = selectedReceipt ? Math.max(0, n(selectedReceipt.total_value) - paidOn(String(selectedReceipt.id))) : 0;

  const pickReceipt = (id: string) => {
    const r = receipts.find((x) => String(x.id) === id);
    const balance = r ? Math.max(0, n(r.total_value) - paidOn(String(r.id))) : 0;
    setForm((f) => ({ ...f, receiptId: id, amount: balance > 0 ? String(balance) : f.amount }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!form.farmerId) return setError("Please choose a farmer.");
    if (!(n(form.amount) > 0)) return setError("Enter an amount greater than zero.");
    if (selectedReceipt && n(form.amount) > owed + 0.5) {
      if (!confirm(`This is more than the ${money(owed)} still owed on this receipt. Continue?`)) return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          farmerId: form.farmerId,
          receiptId: form.receiptId || null,
          amount: n(form.amount),
          paymentMethod: form.paymentMethod,
          processedBy: form.processedBy,
          notes: form.notes,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Failed to record payment");
      setSuccess(`Payment recorded! ${money(form.amount)} paid.`);
      setTimeout(() => router.push("/admin/payments"), 1500);
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const farmerLabel = (f: any) => {
    const name = f.full_name || `${f.firstName || ""} ${f.lastName || ""}`.trim() || "Unnamed";
    const phone = f.phone || f.phoneNumber || "";
    return phone ? `${name} (${phone})` : name;
  };

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">💰 Record Payment</h1>

      {success && <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl mb-6">✅ {success}</div>}
      {error && <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl mb-6">⚠️ {error}</div>}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-6 space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Farmer</label>
          <select
            value={form.farmerId}
            onChange={(e) => setForm({ ...form, farmerId: e.target.value, receiptId: "" })}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl"
            required
          >
            <option value="">Select farmer...</option>
            {farmers.map((f) => (
              <option key={f.id} value={f.id}>{farmerLabel(f)}</option>
            ))}
          </select>
        </div>

        {form.farmerId && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Pay against a receipt (optional)</label>
            <select value={form.receiptId} onChange={(e) => pickReceipt(e.target.value)} className="w-full px-4 py-3 border border-gray-200 rounded-xl">
              <option value="">Not linked to a receipt</option>
              {farmerReceipts.map((r) => {
                const left = Math.max(0, n(r.total_value) - paidOn(String(r.id)));
                return (
                  <option key={r.id} value={r.id}>
                    {r.receipt_number || String(r.id).slice(0, 8)} · {r.crop_type || "Crop"} · owed {money(left)}
                  </option>
                );
              })}
            </select>
            {farmerReceipts.length === 0 && <p className="text-xs text-gray-400 mt-1">No receipts found for this farmer.</p>}
            {selectedReceipt && (
              <p className="text-xs text-gray-500 mt-1">
                Receipt value {money(selectedReceipt.total_value)} · already paid {money(paidOn(String(selectedReceipt.id)))} · still owed {money(owed)}
              </p>
            )}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Amount Paid (NLe)</label>
          <input
            type="number"
            inputMode="decimal"
            min={1}
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl"
            placeholder="e.g. 500000"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method</label>
          <select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })} className="w-full px-4 py-3 border border-gray-200 rounded-xl">
            <option>Cash</option>
            <option>Orange Money</option>
            <option>Afrimoney</option>
            <option>Bank Transfer</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Processed By</label>
          <input type="text" value={form.processedBy} onChange={(e) => setForm({ ...form, processedBy: e.target.value })} placeholder="Your name" className="w-full px-4 py-3 border border-gray-200 rounded-xl" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
          <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={3} className="w-full px-4 py-3 border border-gray-200 rounded-xl" placeholder="Optional notes..."></textarea>
        </div>

        <button type="submit" disabled={loading} className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 transition disabled:opacity-50">
          {loading ? "Recording..." : "Record Payment"}
        </button>
      </form>
    </div>
  );
      }
