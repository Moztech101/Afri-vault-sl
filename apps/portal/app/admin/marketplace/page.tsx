"use client";

import { useCallback, useEffect, useState } from "react";
import { nle } from "@/lib/currency";
import { baseUnit, defaultPreset, gradesFor, plural, presetsFor, unitLabel, waLink } from "@/lib/units";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

const n = (v: any) => Number(v) || 0;
const nothing: any = null;
const emptyList: any[] = [];
const ALL_CURRENCIES = ["SLE", "USD", "NGN", "GHS", "XOF", "GMD", "LRD", "GNF", "EUR", "GBP"];
const SYMBOL: any = { SLE: "NLe", USD: "$", NGN: "₦", GHS: "GH₵", XOF: "CFA", GMD: "D", LRD: "L$", GNF: "FG", EUR: "€", GBP: "£" };
const money = (code: string, v: any) => (code === "SLE" || !code ? nle(v) : `${SYMBOL[code] || code} ${n(v).toLocaleString(undefined, { maximumFractionDigits: 2 })}`);
// Shrink a chosen photo to about 800px wide so it is small enough to store and fast to load
function shrinkPhoto(file: any): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read that photo"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("That file is not a photo"));
      img.onload = () => {
        const max = 800;
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * k);
        canvas.height = Math.round(img.height * k);
        const ctx: any = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
const num = (v: any) => n(v).toLocaleString(undefined, { maximumFractionDigits: 1 });

function adminId(): string {
  try {
    const a = JSON.parse(localStorage.getItem("agri_admin") || "{}");
    return String(a.id || a.adminId || "");
  } catch {
    return "";
  }
}

async function api(path: string, method = "GET", body?: any) {
  const res = await fetch(`${API_URL}/marketplace/${path}`, {
    method,
    cache: "no-store",
    headers: { "Content-Type": "application/json", "x-admin-id": adminId() },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.message || "Something went wrong");
  return data;
}

function ItemRow({ item, onSaved }: { item: any; onSaved: () => void }) {
  const first = defaultPreset(item.crop_type);
  const [sellUnit, setSellUnit] = useState(item.sell_unit && item.unit_size ? item.sell_unit : first.unit);
  const [size, setSize] = useState(String(n(item.unit_size) || first.size));
  const [price, setPrice] = useState(item.list_price_per_unit ? String(n(item.list_price_per_unit)) : "");
  const [minUnits, setMinUnits] = useState(String(n(item.min_order_units) || 1));
  const [grade, setGrade] = useState(item.grade || "");
  const [desc, setDesc] = useState(item.description || "");
  const [listed, setListed] = useState(!!item.listed);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(nothing);
  const [newPhoto, setNewPhoto] = useState("");
  const [dropPhoto, setDropPhoto] = useState(false);

  const sz = n(size);
  const available = sz > 0 ? Math.floor(n(item.net_weight_kg) / sz) : 0;
  const label = unitLabel(item.crop_type, sellUnit, sz);
  const perBase = sz > 0 && n(price) > 0 ? n(price) / sz : 0;
  const costPerBase = n(item.purchase_price_per_kg) || (n(item.net_weight_kg) > 0 ? n(item.total_purchase_cost) / n(item.net_weight_kg) : 0);
  const ratio = costPerBase > 0 && perBase > 0 ? perBase / costPerBase : 0;
  const currencyMismatch = ratio > 0 && (ratio < 0.2 || ratio > 20);
  const margin = ratio > 0 && !currencyMismatch ? (ratio - 1) * 100 : null;
  const grades = gradesFor(item.crop_type);

  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      await api(`admin/items/${item.id}`, "POST", {
        listed,
        sellUnit,
        unitSize: sz,
        listPricePerUnit: price,
        minOrderUnits: minUnits,
        grade,
        description: desc,
        productImage: newPhoto || undefined,
        removeImage: dropPhoto && !newPhoto,
      });
      setNewPhoto("");
      setDropPhoto(false);
      setMsg({ ok: true, text: "Saved" });
      onSaved();
    } catch (e: any) {
      setMsg({ ok: false, text: e.message });
    }
    setSaving(false);
  };

  const pickPhoto = async (e: any) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      setNewPhoto(await shrinkPhoto(file));
      setDropPhoto(false);
      setMsg(null);
    } catch (err: any) {
      setMsg({ ok: false, text: err.message });
    }
  };
  const shownPhoto = newPhoto || (!dropPhoto && item.has_own_photo && item.listed ? `${API_URL}/marketplace/photo/${item.id}?v=${item.photo_v || ""}` : "");

  return (
    <div className="bg-white rounded-xl shadow p-4">
      <div className="flex justify-between items-start gap-2 flex-wrap">
        <div>
          <p className="font-bold text-gray-800">{item.crop_type || "Crop not recorded"} {item.variety || ""}</p>
          <p className="text-xs text-gray-500">
            {sz > 0 ? `${available.toLocaleString()} ${plural(label, available)} in stock (${num(item.net_weight_kg)} ${baseUnit(sellUnit)} in total)` : `${num(item.net_weight_kg)} ${baseUnit(sellUnit)} in stock`} · {item.warehouse_name || "No warehouse"}
            {item.moisture_level ? ` · moisture ${item.moisture_level}%` : ""}
          </p>
        </div>
        <span className={`text-xs px-2 py-1 rounded-full ${listed ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
          {listed ? "Listed" : "Not listed"}
        </span>
      </div>

      <div className="flex items-center gap-3 mt-3">
        {shownPhoto ? (
          <img src={shownPhoto} alt="Product" className="w-20 h-20 object-cover rounded-lg border" />
        ) : (
          <div className="w-20 h-20 rounded-lg border border-dashed flex items-center justify-center text-xs text-gray-400 text-center p-1">
            {item.has_own_photo && !dropPhoto ? "Photo saved (shows once listed)" : "No photo"}
          </div>
        )}
        <div className="text-xs space-y-1">
          <label className="inline-block bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1.5 rounded-lg cursor-pointer">
            {shownPhoto || item.has_own_photo ? "Change photo" : "Add photo"}
            <input type="file" accept="image/*" onChange={pickPhoto} className="hidden" />
          </label>
          {(shownPhoto || (item.has_own_photo && !dropPhoto)) && (
            <button type="button" onClick={() => { setNewPhoto(""); setDropPhoto(true); }} className="ml-2 text-red-600 hover:underline">Remove</button>
          )}
          <p className="text-gray-400">Tap Save after choosing. Photos are shrunk automatically.</p>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap mt-3">
        {presetsFor(item.crop_type).map((p: any) => (
          <button
            key={p.label}
            type="button"
            onClick={() => { setSellUnit(p.unit); setSize(String(p.size)); }}
            className={`text-xs px-3 py-1.5 rounded-full border ${sellUnit === p.unit && sz === p.size ? "bg-green-600 text-white border-green-600" : "bg-white text-gray-600"}`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
        <div>
          <label className="block text-xs text-gray-600 mb-1">{sellUnit === "batta" ? "Litres per batta" : "kg printed on the bag"}</label>
          <input type="number" min="1" value={size} onChange={(e) => setSize(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-xs text-gray-600 mb-1">Price per {label} (NLe)</label>
          <input type="number" min="0" step="any" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-xs text-gray-600 mb-1">Minimum order ({plural(label, 2)})</label>
          <input type="number" min="1" value={minUnits} onChange={(e) => setMinUnits(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-xs text-gray-600 mb-1">Grade</label>
          <select value={grade} onChange={(e) => setGrade(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm">
            <option value="">Not graded</option>
            {grades.map((g: any) => (
              <option key={g} value={g}>{g}</option>
            ))}
            {grade && !grades.indexOf(grade) !== -1 && <option value={grade}>{grade}</option>}
          </select>
        </div>
      </div>

      <div className="mt-3">
        <label className="block text-xs text-gray-600 mb-1">Note for buyers (optional)</label>
        <input value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={500} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="e.g. Freshly harvested, dried to 12%" />
      </div>

      <div className="text-xs text-gray-500 mt-3 space-y-0.5">
        <p>
          Buyers will see <b>{available.toLocaleString()} {plural(label, available)}</b> of {sz} {baseUnit(sellUnit)}
          {n(price) > 0 ? ` · ${nle(price)} per ${label}` : ""}
          {item.market_price && sz > 0 ? ` · market price about ${nle(n(item.market_price) * sz)} per ${label}` : ""}
        </p>
        {costPerBase > 0 && sz > 0 && <p>Your cost: {nle(costPerBase * sz)} per {label} as recorded.</p>}
        {margin !== null && <p className={margin >= 0 ? "text-green-700" : "text-red-600"}>Margin {margin.toFixed(1)}%</p>}
        {currencyMismatch && (
          <p className="text-amber-700">
            The recorded cost and this price look like different leone units (old leones vs NLe). Check before listing.
          </p>
        )}
      </div>

      <div className="flex items-center gap-4 mt-3 flex-wrap">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={listed} onChange={(e) => setListed(e.target.checked)} />
          Show on marketplace
        </label>
        <button onClick={save} disabled={saving} className="ml-auto bg-green-600 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50">
          {saving ? "Saving..." : "Save"}
        </button>
        {msg && <span className={`text-xs ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.text}</span>}
      </div>
    </div>
  );
}


function MethodRow({ method, onSaved }: { method: any; onSaved: () => void }) {
  const [label, setLabel] = useState(method.label || "");
  const [enabled, setEnabled] = useState(!!method.enabled);
  const [currencies, setCurrencies] = useState(String(method.currencies || "SLE").split(",").filter((c: string) => c));
  const [instructions, setInstructions] = useState(method.instructions || "");
  const [accountName, setAccountName] = useState(method.account_name || "");
  const [accountNumber, setAccountNumber] = useState(method.account_number || "");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(nothing);

  const toggleCur = (c: string) => {
    if (currencies.indexOf(c) !== -1) setCurrencies(currencies.filter((x: string) => x !== c));
    else setCurrencies([...currencies, c]);
  };

  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      await api(`admin/payment-methods/${method.code}`, "POST", { label, enabled, currencies, instructions, accountName, accountNumber });
      setMsg({ ok: true, text: "Saved" });
      onSaved();
    } catch (e: any) {
      setMsg({ ok: false, text: e.message });
    }
    setSaving(false);
  };

  return (
    <div className="bg-white rounded-xl shadow p-4">
      <div className="flex justify-between items-center gap-2 flex-wrap">
        <p className="font-bold text-gray-800">{method.label} <span className="text-xs font-normal text-gray-400">({method.code})</span></p>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
          Offer to buyers
        </label>
      </div>

      <div className="grid md:grid-cols-3 gap-3 mt-3">
        <div>
          <label className="block text-xs text-gray-600 mb-1">Name buyers see</label>
          <input value={label} onChange={(e) => setLabel(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-xs text-gray-600 mb-1">Account name</label>
          <input value={accountName} onChange={(e) => setAccountName(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="e.g. AgriVault SL Ltd" />
        </div>
        <div>
          <label className="block text-xs text-gray-600 mb-1">Number or account to pay to</label>
          <input value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="e.g. 076 000 000" />
        </div>
      </div>

      <div className="mt-3">
        <label className="block text-xs text-gray-600 mb-1">Instructions shown to the buyer</label>
        <textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} rows={2} maxLength={600} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="e.g. Send the money, then paste the transaction ID here." />
      </div>

      <div className="mt-3">
        <p className="text-xs text-gray-600 mb-1">Currencies buyers can pay in</p>
        <div className="flex gap-2 flex-wrap">
          {ALL_CURRENCIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => toggleCur(c)}
              className={`px-3 py-1 rounded-full text-xs ${currencies.indexOf(c) !== -1 ? "bg-green-600 text-white" : "bg-white border text-gray-600"}`}
            >
              {c === "SLE" ? "NLe" : c}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3 mt-3">
        <button onClick={save} disabled={saving} className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50">
          {saving ? "Saving..." : "Save"}
        </button>
        {msg && <span className={`text-xs ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.text}</span>}
      </div>
    </div>
  );
}

export default function AdminMarketplace() {
  const [tab, setTab] = useState("items");
  const [items, setItems] = useState(emptyList);
  const [orders, setOrders] = useState(emptyList);
  const [methods, setMethods] = useState(emptyList);
  const [wa, setWa] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [contactMsg, setContactMsg] = useState(nothing);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [i, o] = await Promise.all([api("admin/items"), api("admin/orders")]);
      setItems(Array.isArray(i) ? i : []);
      setOrders(Array.isArray(o) ? o : []);
      setError("");
    } catch (e: any) {
      setError(e.message || "Could not load");
    }
    try {
      const m = await api("admin/payment-methods");
      setMethods(Array.isArray(m) ? m : []);
      const c = await api("admin/contact");
      setWa(c.whatsapp || "");
      setPhone(c.phone || "");
      setEmail(c.email || "");
    } catch (e: any) {
      setError(e.message || "Could not load payment settings. Run the payment SQL in Neon first.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (id: string, what: string) => {
    const text = what === "confirm" ? "Confirm that payment was received? Every lot in this order will be marked SOLD." : "Cancel this order? The stock goes back on sale.";
    if (!confirm(text)) return;
    try {
      await api(`admin/orders/${id}/${what}`, "POST");
      await load();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const saveContact = async (e: any) => {
    e.preventDefault();
    setContactMsg(null);
    try {
      await api("admin/contact", "POST", { whatsapp: wa, phone, email });
      setContactMsg({ ok: true, text: "Saved. The WhatsApp button now shows on the marketplace." });
    } catch (err: any) {
      setContactMsg({ ok: false, text: err.message });
    }
  };

  const orderQty = (o: any) =>
    o.units ? `${num(o.units)} ${plural(o.unit_label || "bag", n(o.units))} × ${num(o.unit_size)}` : `${num(o.quantity_kg)} kg`;

  // One row per cart: lines with the same order_group are shown together
  const groups: any[] = [];
  const index: any = {};
  orders.forEach((o: any) => {
    const key = o.order_group || o.id;
    if (index[key] === undefined) {
      index[key] = groups.length;
      groups.push({ key, lines: [o] });
    } else {
      groups[index[key]].lines.push(o);
    }
  });
  const pendingGroups = groups.filter((g: any) => g.lines[0].status === "pending");
  const listedCount = items.filter((i: any) => i.listed).length;

  if (loading)
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );

  const tabBtn = (id: string, text: string) => (
    <button key={id} onClick={() => setTab(id)} className={`px-4 py-2 rounded-lg text-sm ${tab === id ? "bg-green-600 text-white" : "bg-white border text-gray-600"}`}>
      {text}
    </button>
  );

  return (
    <div>
      <div className="flex justify-between items-center gap-3 flex-wrap mb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">🛍️ Marketplace</h1>
          <p className="text-gray-500 text-sm">Choose what buyers can see, how they pay, and handle their orders.</p>
        </div>
        <a href="/marketplace" target="_blank" rel="noreferrer" className="text-sm bg-gray-100 px-3 py-2 rounded-lg">View public page ↗</a>
      </div>

      {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}

      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-green-50 rounded-xl p-3 text-center"><p className="text-xs text-green-600">Listed lots</p><p className="font-bold text-green-800">{listedCount}</p></div>
        <div className="bg-orange-50 rounded-xl p-3 text-center"><p className="text-xs text-orange-600">Orders waiting</p><p className="font-bold text-orange-800">{pendingGroups.length}</p></div>
        <div className="bg-blue-50 rounded-xl p-3 text-center"><p className="text-xs text-blue-600">Stock lots</p><p className="font-bold text-blue-800">{items.length}</p></div>
      </div>

      <div className="flex gap-2 mb-4 flex-wrap">
        {tabBtn("items", "Stock to list")}
        {tabBtn("orders", pendingGroups.length ? `Orders (${pendingGroups.length})` : "Orders")}
        {tabBtn("payments", "Payment methods")}
        {tabBtn("contact", "Contact")}
      </div>

      {tab === "items" && (
        <div className="space-y-3">
          {items.map((it: any) => (
            <ItemRow key={it.id} item={it} onSaved={load} />
          ))}
          {items.length === 0 && <p className="text-center text-gray-500 p-10">No company stock yet. Buy produce from farmers in Trading first.</p>}
        </div>
      )}

      {tab === "orders" && (
        <div className="space-y-3">
          {groups.map((g: any) => {
            const first = g.lines[0];
            const status = first.status;
            const total = g.lines.reduce((s: number, l: any) => s + n(l.total_paid), 0);
            const payAmount = g.lines.reduce((s: number, l: any) => s + n(l.pay_amount), 0);
            const chat = waLink(
              first.phone,
              `Hello ${first.contact_person || first.company_name || ""}, this is AgriVault about your order ${g.lines.map((l: any) => l.receipt_number).join(", ")} (total ${nle(total)}).`
            );
            return (
              <div key={g.key} className="bg-white rounded-xl shadow p-4">
                <div className="flex justify-between items-start gap-3 flex-wrap">
                  <div>
                    <p className="font-bold text-gray-800">{first.company_name || "-"}</p>
                    <p className="text-xs text-gray-500">{first.contact_person || ""} {first.phone ? `· ${first.phone}` : ""}</p>
                    <p className="text-xs text-gray-400">{new Date(first.created_at).toLocaleString()}</p>
                    {first.phone && (
                      <div className="flex gap-3 mt-1 text-xs">
                        <a href={`tel:${first.phone}`} className="text-blue-600 underline">Call</a>
                        {chat && <a href={chat} target="_blank" rel="noreferrer" className="text-green-700 underline">WhatsApp</a>}
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-lg text-gray-800">{nle(total)}</p>
                    <span className={`text-xs px-2 py-1 rounded-full ${status === "completed" ? "bg-green-100 text-green-700" : status === "pending" ? "bg-yellow-100 text-yellow-700" : "bg-gray-100 text-gray-600"}`}>{status}</span>
                  </div>
                </div>

                <div className="mt-3 divide-y border rounded-lg text-sm">
                  {g.lines.map((l: any) => (
                    <div key={l.id} className="px-3 py-2 flex justify-between gap-3">
                      <span>{l.crop_type} {l.variety || ""} <span className="text-xs text-gray-500">· {orderQty(l)} · {l.receipt_number}</span></span>
                      <span className="font-medium whitespace-nowrap">{nle(l.total_paid)}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-3 bg-gray-50 rounded-lg p-3 text-xs text-gray-600 space-y-0.5">
                  <p>
                    Payment: <b>{first.payment_method_label || first.payment_method || "Not chosen"}</b>
                    {first.pay_currency ? ` · in ${first.pay_currency === "SLE" ? "NLe" : first.pay_currency}` : ""}
                  </p>
                  {first.pay_currency && payAmount > 0 && <p>Buyer should pay: <b>{money(first.pay_currency, payAmount)}</b>{first.pay_currency !== "SLE" && n(first.fx_rate) ? ` (rate ${n(first.fx_rate).toLocaleString(undefined, { maximumFractionDigits: 4 })} per NLe)` : ""}</p>}
                  <p>Reference from buyer: <b>{first.payment_reference || "none yet"}</b></p>
                </div>

                {status === "pending" && (
                  <div className="flex gap-2 mt-3">
                    <button onClick={() => act(first.id, "confirm")} className="bg-green-600 text-white text-sm px-4 py-2 rounded-lg">Payment received</button>
                    <button onClick={() => act(first.id, "cancel")} className="bg-gray-200 text-gray-700 text-sm px-4 py-2 rounded-lg">Cancel order</button>
                  </div>
                )}
              </div>
            );
          })}
          {groups.length === 0 && <p className="text-center text-gray-500 p-10">No orders yet. Unpaid orders are released after 48 hours.</p>}
        </div>
      )}

      {tab === "payments" && (
        <div className="space-y-3">
          <p className="text-sm text-gray-500">
            Switch on the ways buyers can pay. Only methods that are switched on appear at checkout. When you later connect a bank or mobile money service, it plugs into these same methods.
          </p>
          {methods.map((m: any) => (
            <MethodRow key={m.code + String(m.enabled) + m.label} method={m} onSaved={load} />
          ))}
          {methods.length === 0 && <p className="text-center text-gray-500 p-10">No payment methods found. Run the payment SQL in Neon first.</p>}
        </div>
      )}

      {tab === "contact" && (
        <form onSubmit={saveContact} className="bg-white rounded-xl shadow p-4 space-y-3 max-w-lg">
          <p className="text-sm text-gray-500">Buyers see a WhatsApp button on the marketplace and after they place an order.</p>
          <div>
            <label className="block text-xs text-gray-600 mb-1">WhatsApp number (with country code)</label>
            <input value={wa} onChange={(e) => setWa(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="23276000000" inputMode="tel" />
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Phone for calls</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" inputMode="tel" />
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Email</label>
            <input value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div className="flex items-center gap-3">
            <button className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm">Save</button>
            {contactMsg && <span className={`text-xs ${contactMsg.ok ? "text-green-700" : "text-red-600"}`}>{contactMsg.text}</span>}
          </div>
        </form>
      )}
    </div>
  );
}
