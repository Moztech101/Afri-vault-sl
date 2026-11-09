"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

const navItems = [
  { href: "/admin/revenue", label: "Revenue", icon: "💰", ownerOnly: true },
  { href: "/admin", label: "Dashboard", icon: "📊", ownerOnly: false },
  { href: "/admin/farmers", label: "Farmers", icon: "👨‍🌾", ownerOnly: false },
  { href: "/admin/agents", label: "Agents", icon: "🧑‍💼", ownerOnly: true },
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

  const isLoginPage = pathname === "/admin/login";

  useEffect(() => {
    // Login page manages its own state — skip the auth gate entirely
    if (isLoginPage) {
      setLoading(false);
      return;
    }

    // CRITICAL FIX: Always stop loading after max 2 seconds
    const timeout = setTimeout(() => {
      setLoading(false);
    }, 2000);

    const stored = localStorage.getItem("agri_admin");
    if (!stored) {
      setLoading(false);
      clearTimeout(timeout);
      router.push("/admin/login");
      return;
    }

    try {
      const a = JSON.parse(stored);
      // Basic validation - must have username and role
      if (!a.username || !a.role) {
        localStorage.removeItem("agri_admin");
        setLoading(false);
        clearTimeout(timeout);
        router.push("/admin/login");
        return;
      }
      setAdmin(a);
      setLoading(false);
      clearTimeout(timeout);
    } catch (e) {
      localStorage.removeItem("agri_admin");
      setLoading(false);
      clearTimeout(timeout);
      router.push("/admin/login");
    }

    return () => clearTimeout(timeout);
  }, [router, isLoginPage]);

  const handleLogout = () => {
    localStorage.removeItem("agri_admin");
    router.push("/admin/login");
  };

  // Login page renders its own UI, untouched by the sidebar/auth chrome
  if (isLoginPage) {
    return <>{children}</>;
  }

  // NEVER show loading for more than 2 seconds
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mb-4"></div>
        <p className="text-gray-600 font-medium">Loading admin panel...</p>
        <p className="text-xs text-gray-400 mt-2">If this takes too long, <button onClick={() => { localStorage.removeItem('agri_admin'); window.location.href = '/admin/login'; }} className="text-green-600 underline">click here to re-login</button></p>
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
        <div 
          className="fixed inset-0 bg-black/40 z-40 md:hidden backdrop-blur-sm" 
          onClick={() => setSidebarOpen(false)} 
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed md:sticky top-0 left-0 z-50 h-screen bg-white border-r border-gray-200 
        w-[280px] flex flex-col transition-transform duration-300 ease-in-out shadow-xl md:shadow-none
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
      `}>
        <div className="p-4 border-b">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <span className="text-2xl">🌾</span>
              <div>
                <h1 className="font-bold text-green-700 text-base leading-tight">AgriVault</h1>
                <p className="text-[10px] text-gray-400">Admin Panel</p>
              </div>
            </Link>
            <button onClick={() => setSidebarOpen(false)} className="md:hidden text-gray-400 p-1">✕</button>
          </div>
          <div className="mt-3 bg-green-50 rounded-lg p-2.5">
            <p className="text-[11px] text-gray-500">Signed in as</p>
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
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition ${
                  active 
                    ? "bg-green-50 text-green-700 font-semibold" 
                    : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                <span className="text-base">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-2 border-t">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-red-600 hover:bg-red-50 transition"
          >
            <span className="text-base">🚪</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-h-screen w-full">
        {/* Mobile Header */}
        <div className="md:hidden bg-white border-b px-4 py-3 flex items-center gap-3 sticky top-0 z-30">
          <button onClick={() => setSidebarOpen(true)} className="text-xl text-gray-600 p-1">☰</button>
          <div className="flex items-center gap-2">
            <span className="text-xl">🌾</span>
            <span className="font-bold text-green-700 text-sm">AgriVault</span>
          </div>
        </div>
        <div className="p-4 md:p-6 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
