"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/admin", label: "Dashboard", icon: "📊" },
  { href: "/admin/farmers", label: "Farmers", icon: "👨‍🌾" },
  { href: "/admin/warehouses", label: "Warehouses", icon: "🏭" },
  { href: "/admin/receipts", label: "Receipts", icon: "📋" },
  { href: "/admin/receipts/new", label: "New Receipt", icon: "➕" },
  { href: "/admin/payments", label: "Payments", icon: "💵" },
  { href: "/admin/payments/new", label: "Record Payment", icon: "💰" },
  { href: "/admin/prices", label: "Price Board", icon: "💎" },
  { href: "/admin/sms", label: "SMS Logs", icon: "📱" },
  { href: "/", label: "Back to Portal", icon: "🏠" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-green-800 text-white transform transition-transform duration-300 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0 md:static md:block`}>
        <div className="p-6">
          <h1 className="text-xl font-bold flex items-center gap-2">
            🌾 AgriVault <span className="text-green-300">Admin</span>
          </h1>
        </div>
        <nav className="mt-4">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-6 py-3 hover:bg-green-700 transition ${pathname === item.href ? "bg-green-700 border-r-4 border-green-300" : ""}`}
              onClick={() => setSidebarOpen(false)}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
      </aside>
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}
      <div className="flex-1">
        <header className="bg-white shadow-sm p-4 flex items-center gap-4">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="md:hidden p-2 rounded-lg hover:bg-gray-100"
          >
            ☰
          </button>
          <h2 className="text-lg font-semibold text-gray-800">Admin Panel</h2>
        </header>
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
