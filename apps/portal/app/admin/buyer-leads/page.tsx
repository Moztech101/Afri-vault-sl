"use client";

import { useEffect, useMemo, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

const STATUSES = ["new", "contacted", "negotiating", "won", "lost"];
const COLOR: Record<string, string> = {
  new: "bg-blue-100 text-blue-700",
  contacted: "bg-yellow-100 text-yellow-800",
  negotiating: "bg-purple-100 text-purple-700",
  won: "bg-green-100 text-green-700",
  lost: "bg-gray-200 text-gray-600",
};

function authHeaders(json = false): Record<string, string> {
  let id = "";
  try {
    id = JSON.parse(localStorage.getItem("agri_admin") || "{}").id || "";
  } catch {}
  return json ? { "Content-Type": "application/json", "x-admin-id": id } : { "x-admin-id": id };
}

const digits = (p: any) => String(p ?? "").replace(/\D/g, "");
const fmtNum = (n: any) => (n == null || n === "" ? "-" : Number(n).toLocaleString());
const fmtDate = (d: any) => (d ? new Date(d).toLocaleDateString() : "-");

export default function BuyerLeads() {
  const [tab, setTab] = useState<"inquiries" | "warm">("inquiries");
  const [leads, setLeads] = useState<any[]>([]);
  const [warm, setWarm] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const load = async () => {
    try {
      const [lr, br] = await Promise.all([
        fetch(`${API_URL}/leads`, { headers: authHeaders() }),
        fetch(`${API_URL}/review/buyer-accounts`, { headers: authHeaders() }),
      ]);
      if (!lr.ok) setError("Could not load leads. Please sign in again.");
      else {
        const data = await lr.json();
        setLeads(Array.isArray(data) ? data : []);
        setError("");
      }
      if (br.ok) {
        const accounts = await br.json();
        // Registered buyers who have not bought anything yet
        setWarm((Array.isArray(accounts) ? accounts : []).filter((b: any) => Number(b.purchase_count || 0) === 0));
      }
    } catch {
      setError("Network error. Please try again.");
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const update = async (lead: any, body: any) => {
    try {
      const res = await fetch(`${API_URL}/leads/${lead.id}`, {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.message || "Could not save the change");
        return;
      }
      setError("");
      setLeads((prev) => prev.map((l) => (l.id === lead.id ? { ...l, ...data } : l)));
      if (body.notes !== undefined) setDrafts((d) => { const n = { ...d }; delete n[lead.id]; return n; });
    } catch {
      setError("Network error. Please try again.");
    }
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: leads.length };
    STATUSES.forEach((s) => (c[s] = leads.filter((l) => l.status === s).length));
    return c;
  }, [leads]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (filter !== "all" && l.status !== filter) return false;
      if (!q) return true;
      return [l.name, l.company, l.phone, l.email, l.crop_type, l.location, l.message].some((v) =>
        String(v ?? "").toLowerCase().includes(q),
      );
    });
  }, [leads, filter, search]);

  const Contact = ({ phone, email }: { phone?: any; email?: any }) => {
    const d = digits(phone);
    return (
      <div className="flex gap-2 flex-wrap">
        {d && <a href={`tel:+${d}`} className="text-xs bg-green-600 text-white px-3 py-1.5 rounded-lg">📞 Call</a>}
        {d && <a href={`https://wa.me/${d}`} target="_blank" rel="noreferrer" className="text-xs bg-emerald-100 text-emerald-800 px-3 py-1.5 rounded-lg">WhatsApp</a>}
        {email && <a href={`mailto:${email}`} className="text-xs bg-gray-100 text-gray-700 px-3 py-1.5 rounded-lg">✉️ Email</a>}
      </div>
    );
  };

  if (loading)
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800">Buyer Leads</h1>
      <p className="text-sm text-gray-500 mb-4">
        People interested in buying. Share <span className="font-mono">/inquiry</span> so visitors can send requests.
      </p>

      {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}

      <div className="flex gap-2 mb-4">
        <button onClick={() => setTab("inquiries")} className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === "inquiries" ? "bg-green-600 text-white" : "bg-white text-gray-700 shadow"}`}>
          Inquiries ({leads.length})
        </button>
        <button onClick={() => setTab("warm")} className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === "warm" ? "bg-green-600 text-white" : "bg-white text-gray-700 shadow"}`}>
          Registered, not bought yet ({warm.length})
        </button>
      </div>

      {tab === "inquiries" && (
        <>
          <div className="flex gap-2 flex-wrap mb-3">
            {["all", ...STATUSES].map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${filter === s ? "bg-gray-800 text-white" : "bg-white text-gray-600 shadow"}`}
              >
                {s} ({counts[s] ?? 0})
              </button>
            ))}
          </div>

          <input
            placeholder="Search by name, phone, crop or location"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-md px-3 py-2.5 border border-gray-200 rounded-lg mb-4"
          />

          <div className="space-y-3">
            {shown.map((l) => {
              const draft = drafts[l.id];
              const noteValue = draft !== undefined ? draft : l.notes ?? "";
              return (
                <div key={l.id} className="bg-white rounded-xl shadow p-4">
                  <div className="flex justify-between items-start gap-3 flex-wrap">
                    <div>
                      <p className="font-bold text-gray-800">{l.name}{l.company ? ` · ${l.company}` : ""}</p>
                      <p className="text-sm text-gray-600">{l.phone}{l.email ? ` · ${l.email}` : ""}</p>
                      <p className="text-xs text-gray-400">{l.location ? `${l.location} · ` : ""}Received {fmtDate(l.created_at)}</p>
                    </div>
                    <select
                      value={l.status}
                      onChange={(e) => update(l, { status: e.target.value })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize border-0 ${COLOR[l.status] || "bg-gray-100"}`}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  <p className="text-sm text-gray-700 mt-3">
                    Wants: <span className="font-medium">{l.crop_type || "not specified"}</span>
                    {l.quantity_kg ? ` · ${fmtNum(l.quantity_kg)} kg` : ""}
                  </p>
                  {l.message && <p className="text-sm text-gray-600 mt-1 italic">&ldquo;{l.message}&rdquo;</p>}

                  <div className="mt-3"><Contact phone={l.phone} email={l.email} /></div>

                  <div className="mt-3">
                    <textarea
                      rows={2}
                      placeholder="Your notes (who called, what was agreed)"
                      value={noteValue}
                      onChange={(e) => setDrafts({ ...drafts, [l.id]: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                    />
                    {draft !== undefined && draft !== (l.notes ?? "") && (
                      <button onClick={() => update(l, { notes: draft })} className="mt-1 text-xs bg-green-600 text-white px-3 py-1.5 rounded-lg">
                        Save note
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {shown.length === 0 && (
            <div className="text-center p-12 text-gray-500 text-sm">
              {leads.length === 0 ? "No inquiries yet. Share the /inquiry page to start receiving them." : "No leads match."}
            </div>
          )}
        </>
      )}

      {tab === "warm" && (
        <div className="space-y-3">
          {warm.map((b) => (
            <div key={b.id} className="bg-white rounded-xl shadow p-4">
              <p className="font-bold text-gray-800">{b.company_name || b.contact_person}</p>
              <p className="text-sm text-gray-600">{b.contact_person ? `${b.contact_person} · ` : ""}{b.phone}{b.email ? ` · ${b.email}` : ""}</p>
              <p className="text-xs text-gray-400">
                {b.buyer_type ?? "-"} · {b.location ?? "-"} · Registered {fmtDate(b.created_at)}
              </p>
              <div className="mt-3"><Contact phone={b.phone} email={b.email} /></div>
            </div>
          ))}
          {warm.length === 0 && <div className="text-center p-12 text-gray-500 text-sm">Every registered buyer has made a purchase.</div>}
        </div>
      )}
    </div>
  );
                }
