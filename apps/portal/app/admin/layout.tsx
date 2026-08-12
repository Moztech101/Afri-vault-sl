"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [admin, setAdmin] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (pathname === "/admin/login") {
      setLoading(false);
      return;
    }

    const checkAuth = async () => {
      const token = localStorage.getItem("agri_admin_token");
      const stored = localStorage.getItem("agri_admin");

      if (!token || !stored) {
        router.push("/admin/login");
        return;
      }

      try {
        const res = await fetch(`${API_URL}/auth/verify`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });

        if (!res.ok) {
          localStorage.removeItem("agri_admin");
          localStorage.removeItem("agri_admin_token");
          router.push("/admin/login");
          return;
        }

        const data = await res.json();
        const adminData = JSON.parse(stored);
        adminData.role = data.role;
        setAdmin(adminData);
      } catch (e) {
        setAdmin(JSON.parse(stored));
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, [router, pathname]);

  const handleLogout = () => {
    localStorage.removeItem("agri_admin");
    localStorage.removeItem("agri_admin_token");
    router.push("/admin/login");
  };

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  if (!admin) return null;

  const isOwner = admin.role === "owner";

  const navItems = [
  { href: "/admin/revenue", label: "Revenue", icon: "💰", ownerOnly: true },
  { href: "/admin", label: "Dashboard", icon: "📊", ownerOnly: false },
  { href: "/admin/farmers", label: "Farmers", icon: "👨‍🌾", ownerOnly: false },
  { href: "/admin/receipts", label: "Receipts", icon: "📋", ownerOnly: false },
  { href: "/admin/receipts/new", label: "New Receipt", icon: "➕", ownerOnly: false },
  { href: "/admin/payments", label: "Payments", icon: "💵", ownerOnly: false },
  { href: "/admin/payments/new", label: "Record Payment", icon: "💰", ownerOnly: false },
  { href: "/admin/storage-fees", label: "Storage Fees", icon: "🏭", ownerOnly: true },
  { href: "/admin/trading", label: "Trading", icon: "💹", ownerOnly: true },
  { href: "/admin/financing", label: "Input Financing", icon: "🌱", ownerOnly: true },
  { href: "/admin/buyers", label: "Buyers", icon: "🏪", ownerOnly: true },
  { href: "/admin/buyer-accounts", label: "Buyer Accounts", icon: "👤", ownerOnly: true },
  { href: "/admin/buyer-purchases", label: "Purchases", icon: "🛒", ownerOnly: true },
  { href: "/admin/buyer-leads", label: "Buyer Leads", icon: "📬", ownerOnly: true },
  { href: "/admin/price-analytics", label: "Price Analytics", icon: "📈", ownerOnly: true },
  { href: "/admin/prices", label: "Price Board", icon: "💎", ownerOnly: true },
  { href: "/admin/reports", label: "Reports", icon: "📈", ownerOnly: true },
  { href: "/admin/sms", label: "SMS Logs", icon: "📱", ownerOnly: true },
  { href: "/admin/settings", label: "Settings", icon: "⚙️", ownerOnly: false },
];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside className="w-64 bg-white border-r border-gray-200 fixed h-full overflow-y-auto">
        <div className="p-4 border-b">
          <h1 className="text-lg font-bold text-green-700">AgriVault</h1>
          <p className="text-xs text-gray-500">Admin Panel</p>
        </div>
        <div className="p-3">
          <div className="bg-green-50 rounded-lg p-3 mb-3">
            <p className="text-sm font-semibold text-green-800">{admin.fullName || admin.username}</p>
            <span className={`text-xs px-2 py-0.5 rounded-full ${isOwner ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
              {isOwner ? '👑 Owner' : '👷 Staff'}
            </span>
          </div>
          <nav className="space-y-1">
            {navItems
              .filter((item) => !item.ownerOnly || isOwner)
              .map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition ${
                    pathname === item.href
                      ? "bg-green-100 text-green-700 font-medium"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  <span>{item.icon}</span>
                  {item.label}
                </Link>
              ))}
          </nav>
          <button
            onClick={handleLogout}
            className="w-full mt-4 flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50 transition"
          >
            <span>🚪</span> Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 ml-64 p-6">{children}</main>
    </div>
  );
}
