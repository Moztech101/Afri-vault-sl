"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

// Every request an admin page sends to our API carries the signed sign-in token automatically.
// This is installed once, when the admin area loads, so every admin page is covered without editing each one.
function installAdminFetch() {
  if (typeof window === "undefined") return;
  const w: any = window;
  if (w.__agriAdminFetch) return;
  w.__agriAdminFetch = true;
  const original = window.fetch.bind(window);
  window.fetch = (input: any, init?: any) => {
    try {
      const url = typeof input === "string" ? input : input && input.url ? input.url : "";
      if (url && url.indexOf(API_URL) === 0) {
        const a = JSON.parse(localStorage.getItem("agri_admin") || "{}");
        if (a && a.token) {
          const headers = new Headers((init && init.headers) || (typeof input !== "string" && input.headers) || undefined);
          headers.set("x-admin-id", a.token);
          init = { ...(init || {}), headers };
        }
      }
    } catch {}
    return original(input, init);
  };
}
installAdminFetch();

// perm: which permission opens this page. "owner" = owner only. null = everyone signed in.
const navItems: any[] = [
  { href: "/admin/revenue", label: "Revenue", icon: "💰", perm: "revenue" },
  { href: "/admin", label: "Dashboard", icon: "📊", perm: "dashboard" },
  { href: "/admin/farmers", label: "Farmers", icon: "👨‍🌾", perm: "farmers" },
  { href: "/admin/agents", label: "Agents", icon: "🧑‍💼", perm: "agents" },
  { href: "/admin/receipts", label: "Receipts", icon: "📋", perm: "receipts" },
  { href: "/admin/receipts/new", label: "New Receipt", icon: "➕", perm: "receipts" },
  { href: "/admin/payments", label: "Payments", icon: "💵", perm: "payments" },
  { href: "/admin/payments/new", label: "Record Payment", icon: "💰", perm: "payments" },
  { href: "/admin/storage-fees", label: "Storage Fees", icon: "🏭", perm: "storage_fees" },
  { href: "/admin/warehouses", label: "Warehouses", icon: "🏬", perm: "warehouses" },
  { href: "/admin/trading", label: "Trading", icon: "💹", perm: "trading" },
  { href: "/admin/financing", label: "Input Financing", icon: "🌱", perm: "financing" },
  { href: "/admin/buyers", label: "Buyer Accounts", icon: "🏪", perm: "buyers" },
  { href: "/admin/buyer-purchases", label: "Purchases", icon: "🛒", perm: "buyers" },
  { href: "/admin/buyer-leads", label: "Buyer Leads", icon: "📬", perm: "leads" },
  { href: "/admin/marketplace", label: "Marketplace", icon: "🛍️", perm: "marketplace" },
  { href: "/admin/price-analytics", label: "Price Analytics", icon: "📈", perm: "analytics" },
  { href: "/admin/prices", label: "Price Board", icon: "💎", perm: "prices" },
  { href: "/admin/reports", label: "Reports", icon: "📑", perm: "reports" },
  { href: "/admin/sms", label: "SMS Logs", icon: "📱", perm: "sms" },
  { href: "/admin/staff", label: "Staff & Access", icon: "🛡️", perm: "owner" },
  { href: "/admin/settings", label: "Settings", icon: "⚙️", perm: null },
];

const canSee = (admin: any, perm: any) => {
  if (!admin) return false;
  if (perm === null || perm === undefined) return true;
  if (admin.role === "owner") return true;
  if (perm === "owner") return false;
  return Array.isArray(admin.permissions) && admin.permissions.indexOf(perm) !== -1;
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() || "";
  const [admin, setAdmin] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isLoginPage = pathname === "/admin/login";

  useEffect(() => {
    if (isLoginPage) {
      setLoading(false);
      return;
    }

    const toLogin = () => {
      try { localStorage.removeItem("agri_admin"); } catch {}
      setLoading(false);
      router.push("/admin/login");
    };

    let a: any = null;
    try {
      a = JSON.parse(localStorage.getItem("agri_admin") || "null");
    } catch {}
    // An old saved sign-in has no token: ask for a fresh sign-in
    if (!a || !a.username || !a.role || !a.token) {
      toLogin();
      return;
    }
    setAdmin(a);
    setLoading(false);

    // Check the session is still good and pick up any change the owner made to this person's access
    let alive = true;
    fetch(`${API_URL}/auth/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: a.token }),
    })
      .then((r) => {
        if (r.status === 401) {
          if (alive) toLogin();
          return null;
        }
        return r.ok ? r.json() : null;
      })
      .then((fresh) => {
        if (!alive || !fresh) return;
        const merged = { ...a, role: fresh.role, permissions: fresh.permissions, fullName: fresh.fullName, username: fresh.username };
        try { localStorage.setItem("agri_admin", JSON.stringify(merged)); } catch {}
        setAdmin(merged);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [router, isLoginPage]);

  const handleLogout = () => {
    try { localStorage.removeItem("agri_admin"); } catch {}
    router.push("/admin/login");
  };

  if (isLoginPage) {
    return <>{children}</>;
  }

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
  const visibleNav = navItems.filter((item) => canSee(admin, item.perm));

  // Which menu entry does this page belong to? If the person may not open it, say so (the server also refuses).
  const current = navItems
    .filter((item) => pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href + "/")))
    .reduce((best: any, item: any) => (!best || item.href.length > best.href.length ? item : best), null);
  const blocked = !!current && !canSee(admin, current.perm);
  const firstAllowed = visibleNav.length ? visibleNav[0].href : "/admin/settings";

  // Only the most specific menu item is highlighted
  const matches = visibleNav.filter(
    (item) => pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href + "/"))
  );
  const activeHref = matches.length
    ? matches.reduce((a, b) => (b.href.length > a.href.length ? b : a)).href
    : "";

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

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
            const active = item.href === activeHref;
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

      <main className="flex-1 min-h-screen w-full min-w-0">
        <div className="md:hidden bg-white border-b px-4 py-3 flex items-center gap-3 sticky top-0 z-30">
          <button onClick={() => setSidebarOpen(true)} className="text-xl text-gray-600 p-1">☰</button>
          <div className="flex items-center gap-2">
            <span className="text-xl">🌾</span>
            <span className="font-bold text-green-700 text-sm">AgriVault</span>
          </div>
        </div>
        <div className="p-4 md:p-6 max-w-7xl mx-auto">
          {blocked ? (
            <div className="bg-white rounded-xl shadow p-8 text-center max-w-md mx-auto mt-10">
              <p className="text-4xl mb-2">🔒</p>
              <h2 className="text-lg font-bold text-gray-800">You do not have access to this page</h2>
              <p className="text-sm text-gray-500 mt-1">Ask the owner to give you access to {current ? current.label : "it"}.</p>
              <Link href={firstAllowed} className="inline-block mt-4 bg-green-600 text-white px-5 py-2 rounded-lg text-sm font-semibold">Go to my page</Link>
            </div>
          ) : (
            children
          )}
        </div>
      </main>
    </div>
  );
}
