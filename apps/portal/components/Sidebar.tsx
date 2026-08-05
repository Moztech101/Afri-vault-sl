"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Dashboard", icon: "📊" },
  { href: "/inventory", label: "Inventory", icon: "📦" },
  { href: "/farmers", label: "Farmers", icon: "👨‍🌾" },
  { href: "/warehouses", label: "Warehouses", icon: "🏭" },
  { href: "/finance", label: "Finance", icon: "💰" },
  { href: "/reports", label: "Reports", icon: "📈" },
  { href: "/grade-calculator", label: "Grade Calc", icon: "⚖️" },
  { href: "/marketplace", label: "Marketplace", icon: "🛒" },
  { href: "/admin", label: "Admin", icon: "🔒" },
  { href: "/register", label: "Farmer Reg", icon: "📝" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-emerald-800 text-white min-h-screen p-6 fixed left-0 top-0 overflow-y-auto">
      <h1 className="text-2xl font-bold mb-8">🌾 AgriVault SL</h1>
      <nav className="space-y-1">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`block px-4 py-2.5 rounded-lg transition text-sm ${
              pathname === link.href
                ? "bg-emerald-600 font-semibold"
                : "hover:bg-emerald-700"
            }`}
          >
            <span className="mr-2">{link.icon}</span>
            {link.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
