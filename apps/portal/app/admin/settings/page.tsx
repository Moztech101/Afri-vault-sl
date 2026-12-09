"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function SettingsPage() {
  const router = useRouter();
  const [admin, setAdmin] = useState<any>(null);
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwMessage, setPwMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      const a = JSON.parse(localStorage.getItem("agri_admin") || "null");
      if (!a) {
        router.push("/admin/login");
        return;
      }
      setAdmin(a);
    } catch {
      router.push("/admin/login");
    }
  }, [router]);

  const handleChangePassword = async (e: any) => {
    e.preventDefault();
    setPwMessage("");
    if (newPw !== confirmPw) return setPwMessage("❌ New passwords do not match");
    if (newPw.length < 8) return setPwMessage("❌ Use at least 8 characters, with letters and numbers");
    setBusy(true);
    try {
      const res = await fetch(`${API_URL}/auth/change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setPwMessage("✅ Password changed successfully!");
        setCurrentPw("");
        setNewPw("");
        setConfirmPw("");
      } else {
        setPwMessage(`❌ ${data.message || "Failed to change password"}`);
      }
    } catch {
      setPwMessage("❌ Network error");
    }
    setBusy(false);
  };

  if (!admin) return null;
  const owner = admin.role === "owner";
  const perms = Array.isArray(admin.permissions) ? admin.permissions : [];

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-2">⚙️ Settings</h1>
      <p className="text-gray-500 mb-6">Your account</p>

      {owner && (
        <Link href="/admin/staff" className="block bg-purple-50 border border-purple-200 rounded-xl p-4 mb-6 hover:bg-purple-100">
          <p className="font-bold text-purple-800">🛡️ Staff & Access</p>
          <p className="text-sm text-purple-700">Create staff and choose exactly what each person can do. Also see the activity log.</p>
        </Link>
      )}

      <div className="bg-white rounded-xl shadow p-6 mb-6">
        <h3 className="font-bold text-gray-800 mb-4">🔐 Change Password</h3>
        {pwMessage && (
          <div className={`mb-4 p-3 rounded-lg text-sm ${pwMessage.startsWith("✅") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>{pwMessage}</div>
        )}
        <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
            <input type="password" required value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
            <input type="password" required value={newPw} onChange={(e) => setNewPw(e.target.value)} className="w-full px-3 py-2 border rounded-lg" />
            <p className="text-xs text-gray-400 mt-1">At least 8 characters, letters and numbers.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
            <input type="password" required value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <button type="submit" disabled={busy} className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50">
            {busy ? "Saving..." : "Update Password"}
          </button>
        </form>
      </div>

      <div className="bg-white rounded-xl shadow p-6">
        <h3 className="font-bold text-gray-800 mb-4">📱 Current Session</h3>
        <div className="space-y-2 text-sm">
          <p><span className="text-gray-500">Username:</span> <span className="font-medium">{admin.username}</span></p>
          <p><span className="text-gray-500">Name:</span> <span className="font-medium">{admin.fullName || "—"}</span></p>
          <p><span className="text-gray-500">Role:</span> <span className="font-medium">{owner ? "Owner (full access)" : "Staff"}</span></p>
          {!owner && <p><span className="text-gray-500">You may use:</span> <span className="font-medium">{perms.length ? perms.join(", ") : "nothing yet"}</span></p>}
          <p className="text-xs text-gray-400">You are signed out automatically after 12 hours.</p>
        </div>
      </div>
    </div>
  );
}
