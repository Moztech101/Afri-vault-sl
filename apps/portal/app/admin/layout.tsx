"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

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

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [admin, setAdmin] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("agri_admin");
    if (!stored) {
      router.push("/admin/login");
      return;
    }
    const a = JSON.parse(stored);
    setAdmin(a);
    setLoading(false);
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("agri_admin");
    router.push("/admin/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  if (!admin) return null;

  const isOwner = admin.role === "owner";
  const visibleNav = navItems.filter(item => !item.ownerOnly || isOwner);

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed md:sticky top-0 left-0 z-50 h-screen bg-white border-r border-gray-200 
        w-64 flex flex-col transition-transform duration-300 ease-in-out
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
      `}>
        <div className="p-4 border-b">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <span className="text-2xl">🌾</span>
              <div>
                <h1 className="font-bold text-green-700 text-lg leading-tight">AgriVault</h1>
                <p className="text-[10px] text-gray-400">Admin Panel</p>
              </div>
            </Link>
            <button onClick={() => setSidebarOpen(false)} className="md:hidden text-gray-400">✕</button>
          </div>
          <div className="mt-3 bg-green-50 rounded-lg p-2">
            <p className="text-xs text-gray-600">Signed in as</p>
            <p className="font-semibold text-sm text-gray-800 truncate">{admin.fullName || admin.username}</p>
            <span className={`inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full ${isOwner ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
              {isOwner ? '👑 Owner' : '👤 Staff'}
            </span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-2 space-y-0.5">
          {visibleNav.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition ${
                  active 
                    ? "bg-green-50 text-green-700 font-medium" 
                    : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                <span className="text-lg">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-2 border-t">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50 transition"
          >
            <span className="text-lg">🚪</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-h-screen">
        {/* Mobile Header */}
        <div className="md:hidden bg-white border-b px-4 py-3 flex items-center gap-3 sticky top-0 z-30">
          <button onClick={() => setSidebarOpen(true)} className="text-xl text-gray-600">☰</button>
          <span className="font-bold text-green-700">AgriVault Admin</span>
        </div>
        <div className="p-4 md:p-6 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
