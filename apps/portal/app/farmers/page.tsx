'use client'

import { useEffect, useState } from 'react'
import { API_URL } from '@/lib/api'
import Sidebar from '@/components/Sidebar'
import PageHeader from '@/components/PageHeader'

export default function FarmersPage() {
  const [farmers, setFarmers] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const data = await fetch(`${API_URL}/farmers`).then(r => r.json())
        setFarmers(data)
      } catch (e) { console.error(e) }
      finally { setLoading(false) }
    }
    load()
  }, [])

  const filtered = farmers.filter(f => 
    !search || 
    f.first_name?.toLowerCase().includes(search.toLowerCase()) ||
    f.last_name?.toLowerCase().includes(search.toLowerCase()) ||
    f.national_id?.toLowerCase().includes(search.toLowerCase()) ||
    f.district?.toLowerCase().includes(search.toLowerCase())
  )

  if (loading) return <div style={styles.loading}>Loading farmers...</div>

  return (
    <div style={styles.container}>
      <Sidebar />
      <main style={styles.main}>
        <PageHeader title="👨‍🌾 Farmer Directory" subtitle="All registered producers in the AgriVault network" />

        <div style={styles.statsBar}>
          <div style={styles.statBox}>
            <span style={styles.statNum}>{farmers.length}</span>
            <span style={styles.statLabel}>Total Farmers</span>
          </div>
          <div style={styles.statBox}>
            <span style={styles.statNum}>{new Set(farmers.map(f => f.district)).size}</span>
            <span style={styles.statLabel}>Districts Covered</span>
          </div>
          <div style={styles.statBox}>
            <span style={styles.statNum}>{new Set(farmers.map(f => f.chiefdom)).size}</span>
            <span style={styles.statLabel}>Chiefdoms</span>
          </div>
        </div>

        <input 
          type="text" 
          placeholder="Search by name, ID, or district..." 
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={styles.search}
        />

        <div style={styles.grid}>
          {filtered.map(farmer => (
            <div key={farmer.id} style={styles.card}>
              <div style={styles.cardHeader}>
                <div style={styles.avatar}>{farmer.first_name?.[0]}{farmer.last_name?.[0]}</div>
                <div>
                  <h3 style={styles.name}>{farmer.first_name} {farmer.last_name}</h3>
                  <p style={styles.id}>ID: {farmer.national_id}</p>
                </div>
              </div>
              <div style={styles.details}>
                <p style={styles.detail}><span>📱</span> {farmer.phone_number}</p>
                <p style={styles.detail}><span>📍</span> {farmer.village}, {farmer.chiefdom}</p>
                <p style={styles.detail}><span>🏛️</span> {farmer.district}</p>
                {farmer.gps_coordinates && <p style={styles.detail}><span>🌐</span> {farmer.gps_coordinates}</p>}
              </div>
              <div style={styles.footer}>
                <span style={styles.date}>Joined: {new Date(farmer.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          ))}
        </div>
        {filtered.length === 0 && <p style={styles.empty}>No farmers found.</p>}
      </main>
    </div>
  )
}

const styles = {
  container: { display: 'flex', minHeight: '100vh' },
  main: { flex: 1, padding: '24px', overflowY: 'auto' },
  loading: { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontSize: '20px', color: '#4caf50' },
  statsBar: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '20px' },
  statBox: { background: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 1px 3px rgba(0,0,0,0.08)', textAlign: 'center' },
  statNum: { display: 'block', fontSize: '28px', fontWeight: 'bold', color: '#2e7d32' },
  statLabel: { display: 'block', fontSize: '12px', color: '#888', marginTop: '4px', textTransform: 'uppercase' },
  search: { width: '100%', padding: '12px 16px', border: '1px solid #ddd', borderRadius: '10px', fontSize: '14px', marginBottom: '20px' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' },
  card: { background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.08)', border: '1px solid #eee' },
  cardHeader: { display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px', paddingBottom: '16px', borderBottom: '1px solid #f0f0f0' },
  avatar: { width: '48px', height: '48px', borderRadius: '50%', background: '#4caf50', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', fontWeight: 'bold' },
  name: { margin: 0, fontSize: '16px', color: '#333' },
  id: { margin: '4px 0 0', fontSize: '12px', color: '#888', fontFamily: 'monospace' },
  details: { display: 'flex', flexDirection: 'column', gap: '8px' },
  detail: { margin: 0, fontSize: '14px', color: '#555', display: 'flex', alignItems: 'center', gap: '8px' },
  footer: { marginTop: '16px', paddingTop: '12px', borderTop: '1px solid #f0f0f0' },
  date: { fontSize: '12px', color: '#aaa' },
  empty: { textAlign: 'center', padding: '40px', color: '#888' },
}
