"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function SettingsPage() {
  const router = useRouter();
  const [admin, setAdmin] = useState<any>(null);
  const [admins, setAdmins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Password change
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwMessage, setPwMessage] = useState("");

  // New staff
  const [showStaffForm, setShowStaffForm] = useState(false);
  const [staffForm, setStaffForm] = useState({ username: "", password: "", fullName: "", role: "staff" });
  const [staffMessage, setStaffMessage] = useState("");

  useEffect(() => {
    const stored = localStorage.getItem("agri_admin");
    if (!stored) {
      router.push("/admin/login");
      return;
    }
    const a = JSON.parse(stored);
    setAdmin(a);
    fetchAdmins();
  }, [router]);

  const fetchAdmins = async () => {
    try {
      const res = await fetch(`${API_URL}/auth/admins`);
      const data = await res.json();
      setAdmins(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMessage("");

    if (newPw !== confirmPw) {
      setPwMessage("New passwords do not match");
      return;
    }
    if (newPw.length < 6) {
      setPwMessage("Password must be at least 6 characters");
      return;
    }

    try {
      const res = await fetch(`${API_URL}/auth/change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminId: admin.id, currentPassword: currentPw, newPassword: newPw }),
      });
      const data = await res.json();
      if (res.ok) {
        setPwMessage("✅ Password changed successfully!");
        setCurrentPw("");
        setNewPw("");
        setConfirmPw("");
      } else {
        setPwMessage(`❌ ${data.message || "Failed to change password"}`);
      }
    } catch (e) {
      setPwMessage("❌ Network error");
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffMessage("");

    try {
      const res = await fetch(`${API_URL}/auth/create-admin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(staffForm),
      });
      const data = await res.json();
      if (res.ok) {
        setStaffMessage("✅ Staff member created!");
        setStaffForm({ username: "", password: "", fullName: "", role: "staff" });
        fetchAdmins();
      } else {
        setStaffMessage(`❌ ${data.message || "Failed to create staff"}`);
      }
    } catch (e) {
      setStaffMessage("❌ Network error");
    }
  };

  const deactivateStaff = async (id: string) => {
    if (!confirm("Deactivate this staff member? They will no longer be able to log in.")) return;
    await fetch(`${API_URL}/auth/deactivate/${id}`, { method: "POST" });
    fetchAdmins();
  };

  if (loading) return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div></div>;

  const isOwner = admin?.role === "owner";

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-2">⚙️ Admin Settings</h1>
      <p className="text-gray-500 mb-6">Manage your account and team</p>

      {/* Change Password */}
      <div className="bg-white rounded-xl shadow p-6 mb-6">
        <h3 className="font-bold text-gray-800 mb-4">🔐 Change Password</h3>
        {pwMessage && (
          <div className={`mb-4 p-3 rounded-lg text-sm ${pwMessage.startsWith("✅") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
            {pwMessage}
          </div>
        )}
        <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
            <input type="password" required value={currentPw} onChange={e => setCurrentPw(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
            <input type="password" required value={newPw} onChange={e => setNewPw(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
            <input type="password" required value={confirmPw} onChange={e => setConfirmPw(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <button type="submit" className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700">
            Update Password
          </button>
        </form>
      </div>

      {/* Staff Management (Owner Only) */}
      {isOwner && (
        <div className="bg-white rounded-xl shadow p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-gray-800">👥 Staff Management</h3>
            <button onClick={() => setShowStaffForm(!showStaffForm)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
              {showStaffForm ? "Cancel" : "➕ Add Staff"}
            </button>
          </div>

          {staffMessage && (
            <div className={`mb-4 p-3 rounded-lg text-sm ${staffMessage.startsWith("✅") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
              {staffMessage}
            </div>
          )}

          {showStaffForm && (
            <form onSubmit={handleCreateStaff} className="grid grid-cols-2 gap-4 mb-6 bg-gray-50 p-4 rounded-lg">
              <div>
                <label className="block text-sm font-medium mb-1">Username</label>
                <input required value={staffForm.username} onChange={e => setStaffForm({...staffForm, username: e.target.value})}
                  className="w-full px-3 py-2 border rounded-lg" placeholder="staff2" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Full Name</label>
                <input required value={staffForm.fullName} onChange={e => setStaffForm({...staffForm, fullName: e.target.value})}
                  className="w-full px-3 py-2 border rounded-lg" placeholder="John Doe" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Password</label>
                <input required type="password" value={staffForm.password} onChange={e => setStaffForm({...staffForm, password: e.target.value})}
                  className="w-full px-3 py-2 border rounded-lg" placeholder="Min 6 characters" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Role</label>
                <select value={staffForm.role} onChange={e => setStaffForm({...staffForm, role: e.target.value})}
                  className="w-full px-3 py-2 border rounded-lg">
                  <option value="staff">Staff (Limited Access)</option>
                  <option value="owner">Owner (Full Access)</option>
                </select>
              </div>
              <div className="col-span-2">
                <button type="submit" className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700">
                  Create Staff Account
                </button>
              </div>
            </form>
          )}

          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 font-semibold">Username</th>
                <th className="px-4 py-3 font-semibold">Full Name</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Created</th>
                <th className="px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {admins.map((a) => (
                <tr key={a.id} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{a.username}</td>
                  <td className="px-4 py-3">{a.full_name || "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full ${a.role === 'owner' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                      {a.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{new Date(a.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    {a.username !== "owner" && a.username !== admin?.username && (
                      <button onClick={() => deactivateStaff(a.id)}
                        className="text-red-600 text-sm hover:underline">
                        Deactivate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Current Session Info */}
      <div className="bg-white rounded-xl shadow p-6">
        <h3 className="font-bold text-gray-800 mb-4">📱 Current Session</h3>
        <div className="space-y-2 text-sm">
          <p><span className="text-gray-500">Username:</span> <span className="font-medium">{admin?.username}</span></p>
          <p><span className="text-gray-500">Role:</span> <span className="font-medium">{admin?.role}</span></p>
          <p><span className="text-gray-500">Full Name:</span> <span className="font-medium">{admin?.fullName || "—"}</span></p>
        </div>
      </div>
    </div>
  );
}
