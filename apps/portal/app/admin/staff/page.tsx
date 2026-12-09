"use client";

import { useCallback, useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

const emptyList: any[] = [];
const nothing: any = null;

async function api(path: string, method?: string, body?: any) {
  const res = await fetch(`${API_URL}/auth/${path}`, {
    method: method || "GET",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error((data && data.message) || "Something went wrong");
  return data;
}

// A grid of tick boxes, grouped (Warehouse, Money, Selling, Prices, People)
function PermissionPicker(props: any) {
  const all: any[] = props.all;
  const chosen: string[] = props.value;
  const groups: string[] = [];
  all.forEach((p: any) => {
    if (groups.indexOf(p.group) === -1) groups.push(p.group);
  });
  const toggle = (key: string) => {
    props.onChange(chosen.indexOf(key) === -1 ? chosen.concat([key]) : chosen.filter((k: string) => k !== key));
  };
  return (
    <div className="space-y-3">
      {props.presets && props.presets.length > 0 && (
        <div>
          <p className="text-xs text-gray-500 mb-1">Quick start (then adjust):</p>
          <div className="flex gap-2 flex-wrap">
            {props.presets.map((p: any) => (
              <button key={p.name} type="button" onClick={() => props.onChange(p.permissions)} className="text-xs px-3 py-1.5 rounded-full border bg-white text-gray-700 hover:bg-green-50">
                {p.name}
              </button>
            ))}
          </div>
        </div>
      )}
      {groups.map((g: string) => (
        <div key={g}>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{g}</p>
          <div className="grid sm:grid-cols-2 gap-1.5">
            {all.filter((p: any) => p.group === g).map((p: any) => (
              <label key={p.key} className={`flex items-start gap-2 text-sm rounded-lg border p-2 cursor-pointer ${chosen.indexOf(p.key) !== -1 ? "bg-green-50 border-green-300" : "bg-white"}`}>
                <input type="checkbox" checked={chosen.indexOf(p.key) !== -1} onChange={() => toggle(p.key)} className="mt-0.5" />
                <span>
                  <span className="font-medium text-gray-800">{p.label}</span>
                  <span className="block text-xs text-gray-500">{p.desc}</span>
                </span>
              </label>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function StaffPage() {
  const [tab, setTab] = useState("team");
  const [staff, setStaff] = useState(emptyList);
  const [perms, setPerms] = useState(emptyList);
  const [presets, setPresets] = useState(emptyList);
  const [audit, setAudit] = useState(emptyList);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(nothing);
  const [me, setMe] = useState("");

  const [showNew, setShowNew] = useState(false);
  const [nu, setNu] = useState("");
  const [nn, setNn] = useState("");
  const [np, setNp] = useState("");
  const [nr, setNr] = useState("staff");
  const [nperms, setNperms] = useState(emptyList);
  const [saving, setSaving] = useState(false);

  const [editId, setEditId] = useState("");
  const [editPerms, setEditPerms] = useState(emptyList);
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState("staff");
  const [pwId, setPwId] = useState("");
  const [pwNew, setPwNew] = useState("");

  const load = useCallback(async () => {
    try {
      const [s, p] = await Promise.all([api("staff"), api("permissions")]);
      setStaff(Array.isArray(s) ? s : []);
      setPerms(p && p.permissions ? p.permissions : []);
      setPresets(p && p.presets ? p.presets : []);
    } catch (e: any) {
      setMsg({ ok: false, text: e.message });
    }
    setLoading(false);
  }, []);

  const loadAudit = useCallback(async () => {
    try {
      const a = await api("audit?limit=150");
      setAudit(Array.isArray(a) ? a : []);
    } catch (e: any) {
      setMsg({ ok: false, text: e.message });
    }
  }, []);

  useEffect(() => {
    try {
      const a = JSON.parse(localStorage.getItem("agri_admin") || "{}");
      setMe(String(a.id || ""));
    } catch {}
    load();
  }, [load]);

  useEffect(() => {
    if (tab === "activity") loadAudit();
  }, [tab, loadAudit]);

  const create = async (e: any) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await api("staff", "POST", { username: nu, fullName: nn, password: np, role: nr, permissions: nperms });
      setMsg({ ok: true, text: "Staff member created. Give them the username and password in person." });
      setNu(""); setNn(""); setNp(""); setNr("staff"); setNperms([]);
      setShowNew(false);
      await load();
    } catch (err: any) {
      setMsg({ ok: false, text: err.message });
    }
    setSaving(false);
  };

  const startEdit = (s: any) => {
    setEditId(s.id);
    setEditPerms(Array.isArray(s.permissions) ? s.permissions : []);
    setEditName(s.full_name || "");
    setEditRole(s.role);
    setPwId("");
  };

  const saveEdit = async () => {
    setSaving(true);
    setMsg(null);
    try {
      await api(`staff/${editId}`, "POST", { fullName: editName, role: editRole, permissions: editPerms });
      setMsg({ ok: true, text: "Saved. The change takes effect within a few seconds." });
      setEditId("");
      await load();
    } catch (err: any) {
      setMsg({ ok: false, text: err.message });
    }
    setSaving(false);
  };

  const setActive = async (s: any, active: boolean) => {
    if (!active && !confirm(`Switch off ${s.full_name || s.username}? They will not be able to sign in.`)) return;
    setMsg(null);
    try {
      await api(`staff/${s.id}`, "POST", { active });
      await load();
    } catch (err: any) {
      setMsg({ ok: false, text: err.message });
    }
  };

  const resetPw = async () => {
    setSaving(true);
    setMsg(null);
    try {
      await api(`staff/${pwId}/password`, "POST", { newPassword: pwNew });
      setMsg({ ok: true, text: "Password reset. Tell the person their new password in person." });
      setPwId("");
      setPwNew("");
    } catch (err: any) {
      setMsg({ ok: false, text: err.message });
    }
    setSaving(false);
  };

  const labelOf = (key: string) => {
    const hit = perms.find((p: any) => p.key === key);
    return hit ? hit.label : key;
  };

  if (loading) return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div></div>;

  return (
    <div>
      <div className="flex justify-between items-start gap-3 flex-wrap mb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">🛡️ Staff & Access</h1>
          <p className="text-gray-500 text-sm">Give each person only what their job needs. The owner can always do everything.</p>
        </div>
        {tab === "team" && (
          <button onClick={() => setShowNew(!showNew)} className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-semibold">
            {showNew ? "Cancel" : "➕ Add staff"}
          </button>
        )}
      </div>

      <div className="flex gap-2 mb-4">
        <button onClick={() => setTab("team")} className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === "team" ? "bg-green-600 text-white" : "bg-white border text-gray-600"}`}>Team ({staff.length})</button>
        <button onClick={() => setTab("activity")} className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === "activity" ? "bg-green-600 text-white" : "bg-white border text-gray-600"}`}>Activity log</button>
      </div>

      {msg && <div className={`mb-4 p-3 rounded-lg text-sm ${msg.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>{msg.text}</div>}

      {tab === "team" && showNew && (
        <form onSubmit={create} className="bg-white rounded-xl shadow p-5 mb-5 space-y-4">
          <h3 className="font-bold text-gray-800">New staff member</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-600 mb-1">Full name</label>
              <input required value={nn} onChange={(e) => setNn(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="e.g. Mariama Kamara" />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Username (for signing in)</label>
              <input required value={nu} onChange={(e) => setNu(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="e.g. mariama" />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Starting password</label>
              <input required type="password" value={np} onChange={(e) => setNp(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="8+ characters, letters and numbers" />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Type of account</label>
              <select value={nr} onChange={(e) => setNr(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm">
                <option value="staff">Staff (only what you tick below)</option>
                <option value="owner">Owner (everything, including staff and money)</option>
              </select>
            </div>
          </div>
          {nr === "staff" && <PermissionPicker all={perms} presets={presets} value={nperms} onChange={setNperms} />}
          <button type="submit" disabled={saving} className="bg-green-600 text-white px-6 py-2 rounded-lg text-sm font-semibold disabled:opacity-50">{saving ? "Creating..." : "Create account"}</button>
        </form>
      )}

      {tab === "team" && (
        <div className="space-y-3">
          {staff.map((s: any) => {
            const owner = s.role === "owner";
            const off = s.active === false;
            const editing = editId === s.id;
            const sp: string[] = Array.isArray(s.permissions) ? s.permissions : [];
            return (
              <div key={s.id} className={`bg-white rounded-xl shadow p-4 ${off ? "opacity-60" : ""}`}>
                <div className="flex justify-between items-start gap-3 flex-wrap">
                  <div>
                    <p className="font-bold text-gray-800">
                      {s.full_name || s.username}{" "}
                      <span className={`text-xs px-2 py-0.5 rounded-full ${owner ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700"}`}>{owner ? "Owner" : "Staff"}</span>{" "}
                      {off && <span className="text-xs px-2 py-0.5 rounded-full bg-gray-200 text-gray-600">Switched off</span>}
                      {s.id === me && <span className="text-xs text-gray-400"> (you)</span>}
                    </p>
                    <p className="text-xs text-gray-500">@{s.username} · {s.last_login_at ? `last sign-in ${new Date(s.last_login_at).toLocaleString()}` : "never signed in"}</p>
                  </div>
                  <div className="flex gap-3 text-xs">
                    <button onClick={() => (editing ? setEditId("") : startEdit(s))} className="text-green-700 font-semibold hover:underline">{editing ? "Close" : "Edit access"}</button>
                    <button onClick={() => { setPwId(pwId === s.id ? "" : s.id); setPwNew(""); setEditId(""); }} className="text-blue-700 hover:underline">Reset password</button>
                    {s.id !== me && (off ? (
                      <button onClick={() => setActive(s, true)} className="text-green-700 hover:underline">Switch on</button>
                    ) : (
                      <button onClick={() => setActive(s, false)} className="text-red-600 hover:underline">Switch off</button>
                    ))}
                  </div>
                </div>

                {!editing && (
                  <div className="flex gap-1.5 flex-wrap mt-3">
                    {owner ? (
                      <span className="text-xs px-2 py-1 rounded-full bg-purple-50 text-purple-700">Everything</span>
                    ) : sp.length === 0 ? (
                      <span className="text-xs text-red-600">No access yet. Tap Edit access.</span>
                    ) : (
                      sp.map((k: string) => <span key={k} className="text-xs px-2 py-1 rounded-full bg-green-50 text-green-700">{labelOf(k)}</span>)
                    )}
                  </div>
                )}

                {editing && (
                  <div className="mt-4 space-y-3 border-t pt-4">
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Full name</label>
                        <input value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Type of account</label>
                        <select value={editRole} disabled={s.id === me} onChange={(e) => setEditRole(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm">
                          <option value="staff">Staff</option>
                          <option value="owner">Owner</option>
                        </select>
                      </div>
                    </div>
                    {editRole === "staff" && <PermissionPicker all={perms} presets={presets} value={editPerms} onChange={setEditPerms} />}
                    <button onClick={saveEdit} disabled={saving} className="bg-green-600 text-white px-5 py-2 rounded-lg text-sm font-semibold disabled:opacity-50">{saving ? "Saving..." : "Save"}</button>
                  </div>
                )}

                {pwId === s.id && (
                  <div className="mt-4 border-t pt-4 flex gap-2 items-end flex-wrap">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">New password for {s.full_name || s.username}</label>
                      <input type="password" value={pwNew} onChange={(e) => setPwNew(e.target.value)} className="px-3 py-2 border rounded-lg text-sm" placeholder="8+ characters" />
                    </div>
                    <button onClick={resetPw} disabled={saving || pwNew.length < 8} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50">Set password</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === "activity" && (
        <div className="bg-white rounded-xl shadow overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs text-gray-500">
              <tr><th className="px-4 py-3">When</th><th className="px-4 py-3">Who</th><th className="px-4 py-3">What</th></tr>
            </thead>
            <tbody>
              {audit.length === 0 ? (
                <tr><td colSpan={3} className="px-4 py-8 text-center text-gray-400">Nothing recorded yet. Sign-ins and every change made by staff will appear here.</td></tr>
              ) : (
                audit.map((a: any) => (
                  <tr key={a.id} className="border-t">
                    <td className="px-4 py-2 text-xs text-gray-500 whitespace-nowrap">{new Date(a.at).toLocaleString()}</td>
                    <td className="px-4 py-2">{a.actor_name || "-"}</td>
                    <td className="px-4 py-2 font-mono text-xs">{a.action}{a.target ? ` · ${a.target}` : ""}{a.detail ? ` · ${a.detail}` : ""}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
