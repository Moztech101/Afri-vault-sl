export const metadata = {
  title: 'AgriVault SL - Investor Portal',
  description: 'Agricultural Warehouse Management & Marketplace',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'Segoe UI, sans-serif', background: '#f0f2f5' }}>
        {children}
      </body>
    </html>
  )
}
