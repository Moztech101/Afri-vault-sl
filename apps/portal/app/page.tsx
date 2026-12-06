"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { nle } from "@/lib/currency";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

export default function HomePage() {
  const [stats, setStats] = useState<any>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [serverReady, setServerReady] = useState(false);
  const [serverMessage, setServerMessage] = useState("Waking up server...");

  useEffect(() => {
    // Wake up Render server first (free tier cold start)
    const wakeUp = async () => {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000);
        
        const res = await fetch(`${API_URL}/health`, { 
          signal: controller.signal,
          cache: 'no-store'
        });
        
        clearTimeout(timeout);
        if (res.ok) {
          setServerReady(true);
          setServerMessage("");
        }
      } catch (e) {
        setServerMessage("⏳ Waking up server... (30–60s)");
        setTimeout(wakeUp, 4000); // Retry every 4 seconds
      }
    };
    wakeUp();
    
    // Fetch stats independently
    fetch(`${API_URL}/dashboard/stats`)
      .then(r => r.json())
      .then(data => setStats(data))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-white">
      {/* Navbar */}
      <nav className="bg-green-700 text-white sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-3 flex justify-between items-center">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-2xl">🌾</span>
            <span className="font-bold text-lg hidden sm:inline">AgriVault</span>
          </Link>
          
          {/* Desktop Nav */}
          <div className="hidden md:flex gap-6 text-sm items-center">
            <Link href="/marketplace" className="hover:text-green-200">Marketplace</Link>
            <Link href="/market-prices" className="hover:text-green-200">Prices</Link>
            <Link href="/farmer/login" className="hover:text-green-200">Farmers</Link>
            <Link href="/buyer/login" className="hover:text-green-200">Buyers</Link>
            <Link href="/agent/login" className="hover:text-green-200">Field Agents</Link>
            <Link href="/admin/login" className="bg-white text-green-700 px-3 py-1.5 rounded-lg font-medium hover:bg-green-50 text-xs">Owner/Staff</Link>
          </div>

          {/* Mobile Hamburger */}
          <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden text-2xl">
            {menuOpen ? "✕" : "☰"}
          </button>
        </div>

        {/* Mobile Menu */}
        {menuOpen && (
          <div className="md:hidden bg-green-800 px-4 pb-4 space-y-2 text-sm">
            <Link href="/marketplace" onClick={() => setMenuOpen(false)} className="block py-2 hover:text-green-200">🏪 Marketplace</Link>
            <Link href="/market-prices" onClick={() => setMenuOpen(false)} className="block py-2 hover:text-green-200">📊 Market Prices</Link>
            <Link href="/farmer/login" onClick={() => setMenuOpen(false)} className="block py-2 hover:text-green-200">👨‍🌾 Farmer Login</Link>
            <Link href="/buyer/login" onClick={() => setMenuOpen(false)} className="block py-2 hover:text-green-200">🏪 Buyer Login</Link>
            <Link href="/agent/login" onClick={() => setMenuOpen(false)} className="block py-2 hover:text-green-200">📱 Field Agent</Link>
            <Link href="/admin/login" onClick={() => setMenuOpen(false)} className="block py-2 hover:text-green-200">🔐 Owner/Staff Login</Link>
          </div>
        )}
      </nav>

      {/* Server Wake-Up Banner */}
      {!serverReady && (
        <div className="bg-yellow-50 border-b border-yellow-200 px-4 py-2 text-center">
          <div className="flex items-center justify-center gap-2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-yellow-600"></div>
            <p className="text-sm text-yellow-800 font-medium">{serverMessage}</p>
          </div>
          <p className="text-xs text-yellow-600">Render free tier — first visit takes 30–60 seconds</p>
        </div>
      )}

      {/* Hero */}
      <section className="bg-gradient-to-br from-green-600 to-green-800 text-white py-16 md:py-24 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-3xl md:text-5xl font-bold mb-4">
            Sierra Leone's Digital Warehouse
          </h1>
          <p className="text-green-100 text-base md:text-lg mb-8 max-w-2xl mx-auto">
            We store, grade, and trade crops for smallholder farmers. 
            Transparent pricing. QR-coded receipts. Direct market access.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/farmer/login" className="bg-white text-green-700 px-8 py-3 rounded-xl font-bold hover:bg-green-50 transition text-center">
              🌾 Farmer Portal
            </Link>
            <Link href="/marketplace" className="bg-green-500 text-white px-8 py-3 rounded-xl font-bold hover:bg-green-400 transition border border-green-400 text-center">
              🏪 Browse Marketplace
            </Link>
          </div>
        </div>
      </section>

      {/* Live Stats */}
      <section className="py-10 bg-gray-50">
        <div className="max-w-5xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
            <div className="bg-white rounded-xl p-4 text-center shadow-sm">
              <p className="text-xl md:text-2xl font-bold text-green-700">{stats?.farmers?.total || 0}</p>
              <p className="text-xs md:text-sm text-gray-500">Registered Farmers</p>
            </div>
            <div className="bg-white rounded-xl p-4 text-center shadow-sm">
              <p className="text-xl md:text-2xl font-bold text-blue-700">{stats?.receipts?.total || 0}</p>
              <p className="text-xs md:text-sm text-gray-500">Warehouse Receipts</p>
            </div>
            <div className="bg-white rounded-xl p-4 text-center shadow-sm">
              <p className="text-xl md:text-2xl font-bold text-orange-700">{nle(stats?.inventory?.value || 0)}</p>
              <p className="text-xs md:text-sm text-gray-500">Inventory Value</p>
            </div>
            <div className="bg-white rounded-xl p-4 text-center shadow-sm">
              <p className="text-xl md:text-2xl font-bold text-purple-700">{nle(stats?.totalRevenue || 0)}</p>
              <p className="text-xs md:text-sm text-gray-500">Revenue Generated</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-14 max-w-5xl mx-auto px-4">
        <h2 className="text-xl md:text-2xl font-bold text-center text-gray-800 mb-8">How AgriVault Works</h2>
        <div className="grid md:grid-cols-3 gap-6 text-center">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="bg-green-100 w-14 h-14 rounded-full flex items-center justify-center text-2xl mx-auto mb-3">📋</div>
            <h4 className="font-bold text-gray-800 mb-2">1. Farmer Delivers</h4>
            <p className="text-sm text-gray-500">Farmer brings crops to warehouse. We weigh, grade, and issue a QR-coded receipt.</p>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="bg-blue-100 w-14 h-14 rounded-full flex items-center justify-center text-2xl mx-auto mb-3">🏭</div>
            <h4 className="font-bold text-gray-800 mb-2">2. We Store & Trade</h4>
            <p className="text-sm text-gray-500">Crops are stored safely. We connect farmers to exporters, processors, and traders.</p>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="bg-purple-100 w-14 h-14 rounded-full flex items-center justify-center text-2xl mx-auto mb-3">💰</div>
            <h4 className="font-bold text-gray-800 mb-2">3. Everyone Profits</h4>
            <p className="text-sm text-gray-500">Farmers get fair prices. Buyers get quality crops. AgriVault earns from storage & trading.</p>
          </div>
        </div>
      </section>

      {/* CTA Cards */}
      <section className="py-14 bg-gray-50">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="text-xl md:text-2xl font-bold text-center text-gray-800 mb-8">Choose Your Path</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl shadow p-6 text-center">
              <div className="text-4xl mb-3">👨‍🌾</div>
              <h3 className="font-bold text-gray-800 mb-2">I'm a Farmer</h3>
              <p className="text-sm text-gray-500 mb-4">Store crops, track payments, access fair prices.</p>
              <Link href="/farmer/login" className="block w-full bg-green-600 text-white py-2.5 rounded-xl font-semibold hover:bg-green-700">
                Login / Register
              </Link>
            </div>
            <div className="bg-white rounded-2xl shadow p-6 text-center">
              <div className="text-4xl mb-3">🏪</div>
              <h3 className="font-bold text-gray-800 mb-2">I'm a Buyer</h3>
              <p className="text-sm text-gray-500 mb-4">Browse verified produce, buy directly, track orders.</p>
              <Link href="/buyer/login" className="block w-full bg-blue-600 text-white py-2.5 rounded-xl font-semibold hover:bg-blue-700">
                Buyer Portal
              </Link>
            </div>
            <div className="bg-white rounded-2xl shadow p-6 text-center">
              <div className="text-4xl mb-3">📱</div>
              <h3 className="font-bold text-gray-800 mb-2">Field Agent</h3>
              <p className="text-sm text-gray-500 mb-4">Register farmers, grade crops, capture images offline.</p>
              <Link href="/agent/login" className="block w-full bg-orange-600 text-white py-2.5 rounded-xl font-semibold hover:bg-orange-700">
                Agent App
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-green-800 text-green-200 py-6 px-4">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row justify-between items-center gap-2 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-xl">🌾</span>
            <span className="font-bold text-white">AgriVault SL</span>
          </div>
          <p className="text-center">Empowering Sierra Leone farmers through technology</p>
        </div>
      </footer>
    </div>
  );
}
