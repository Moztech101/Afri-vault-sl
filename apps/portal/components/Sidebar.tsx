'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'

const menuItems = [
  { href: '/', label: 'Dashboard', icon: '📊' },
  { href: '/inventory', label: 'Inventory', icon: '📦' },
  { href: '/farmers', label: 'Farmers', icon: '👨‍🌾' },
  { href: '/warehouses', label: 'Warehouses', icon: '🏭' },
  { href: '/finance', label: 'Finance', icon: '💰' },
  { href: '/reports', label: 'Reports', icon: '📈' },
]

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <aside style={styles.sidebar}>
      <div style={styles.logo}>
        <span style={styles.logoIcon}>🌾</span>
        <span style={styles.logoText}>AgriVault</span>
      </div>
      <nav style={styles.nav}>
        {menuItems.map(item => (
          <Link 
            key={item.href} 
            href={item.href}
            style={{
              ...styles.link,
              background: pathname === item.href ? '#1b5e20' : 'transparent',
            }}
          >
            {item.icon} {item.label}
          </Link>
        ))}
      </nav>
      <div style={styles.footer}>
        <p style={styles.footerText}>v1.0.0</p>
        <p style={styles.footerText}>Sierra Leone</p>
      </div>
    </aside>
  )
}

const styles = {
  sidebar: { width: '240px', background: '#2e7d32', color: 'white', display: 'flex', flexDirection: 'column', padding: '20px 0', minHeight: '100vh' },
  logo: { padding: '0 20px 20px', borderBottom: '1px solid rgba(255,255,255,0.2)', marginBottom: '16px' },
  logoIcon: { fontSize: '24px', marginRight: '8px' },
  logoText: { fontSize: '20px', fontWeight: 'bold' },
  nav: { flex: 1, display: 'flex', flexDirection: 'column', gap: '4px', padding: '0 12px' },
  link: { color: 'white', textDecoration: 'none', padding: '12px 16px', borderRadius: '8px', fontSize: '15px', transition: 'background 0.2s', display: 'block' },
  footer: { padding: '16px 20px', borderTop: '1px solid rgba(255,255,255,0.2)', fontSize: '12px', opacity: 0.7 },
  footerText: { margin: '2px 0' },
}
