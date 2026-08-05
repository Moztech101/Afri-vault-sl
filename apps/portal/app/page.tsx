'use client'

import { useEffect, useState } from 'react'
import { API_URL } from '@/lib/api'
import Sidebar from '@/components/Sidebar'
import KPICard from '@/components/KPICard'
import PageHeader from '@/components/PageHeader'

export default function Dashboard() {
  const [data, setData] = useState({ farmers: [], warehouses: [], intakes: [] })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [f, w, i] = await Promise.all([
          fetch(`${API_URL}/farmers`).then(r => r.json()),
          fetch(`${API_URL}/warehouses`).then(r => r.json()),
          fetch(`${API_URL}/intake`).then(r => r.json()),
        ])
        setData({ farmers: f, warehouses: w, intakes: i })
      } catch (e) { console.error(e) }
      finally { setLoading(false) }
    }
    load()
    const interval = setInterval(load, 5000)
    return () => clearInterval(interval)
  }, [])

  const totalValue = data.intakes.reduce((s, r) => s + (parseFloat(r.gross_value) || 0), 0)
  const totalWeight = data.intakes.reduce((s, r) => s + (parseFloat(r.net_weight_kg) || 0), 0)
  const totalAdvances = data.intakes.reduce((s, r) => s + (parseFloat(r.advance_amount) || 0), 0)

  if (loading) return <div style={styles.loading}>Loading AgriVault...</div>

  return (
    <div style={styles.container}>
      <Sidebar />
      <main style={styles.main}>
        <PageHeader title="🌾 AgriVault SL Dashboard" subtitle="Real-time Warehouse Inventory & Marketplace" />

        <div style={styles.kpiGrid}>
          <KPICard title="Registered Farmers" value={data.farmers.length} icon="👨‍🌾" color="#4caf50" />
          <KPICard title="Active Warehouses" value={data.warehouses.length} icon="🏭" color="#2196f3" />
          <KPICard title="Total Inventory (kg)" value={totalWeight.toLocaleString()} icon="⚖️" color="#ff9800" />
          <KPICard title="Gross Value (SLL)" value={totalValue.toLocaleString()} icon="💰" color="#9c27b0" />
          <KPICard title="Advances Paid" value={totalAdvances.toLocaleString()} icon="📤" color="#f44336" />
          <KPICard title="Intake Receipts" value={data.intakes.length} icon="📄" color="#00bcd4" />
        </div>

        <div style={styles.grid}>
          <div style={styles.panel}>
            <h2 style={styles.panelTitle}>📦 Inventory by Grade</h2>
            <GradeBreakdown intakes={data.intakes} />
          </div>
          <div style={styles.panel}>
            <h2 style={styles.panelTitle}>📊 Recent Intake Receipts</h2>
            <RecentReceipts intakes={data.intakes.slice(0, 5)} />
          </div>
        </div>

        <div style={styles.panel}>
          <h2 style={styles.panelTitle}>🏭 Warehouse Status</h2>
          <WarehouseGrid warehouses={data.warehouses} />
        </div>
      </main>
    </div>
  )
}

function GradeBreakdown({ intakes }) {
  const grades = {}
  intakes.forEach(i => {
    const g = i.grade_name || 'Unknown'
    grades[g] = (grades[g] || 0) + (parseFloat(i.net_weight_kg) || 0)
  })
  const total = Object.values(grades).reduce((a, b) => a + b, 0)
  const colors = { 'Grade A': '#4caf50', 'Grade B': '#ff9800', 'Grade C': '#f44336', 'REJECTED': '#9e9e9e' }

  return (
    <div>
      {Object.entries(grades).map(([grade, weight]) => {
        const pct = total > 0 ? (weight / total) * 100 : 0
        return (
          <div key={grade} style={{ marginBottom: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', fontSize: '14px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: colors[grade] || '#666' }} />
              <span style={{ fontWeight: '500' }}>{grade}</span>
              <span style={{ marginLeft: 'auto', color: '#888', fontSize: '12px' }}>{pct.toFixed(1)}%</span>
            </div>
            <div style={{ width: '100%', height: '8px', background: '#e0e0e0', borderRadius: '4px' }}>
              <div style={{ height: '100%', borderRadius: '4px', width: `${pct}%`, background: colors[grade] || '#666', transition: 'width 0.5s' }} />
            </div>
            <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#666' }}>{weight.toLocaleString()} kg</p>
          </div>
        )
      })}
    </div>
  )
}

function RecentReceipts({ intakes }) {
  const gradeColors = { 'Grade A': '#4caf50', 'Grade B': '#ff9800', 'Grade C': '#f44336', 'REJECTED': '#9e9e9e' }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
        <thead>
          <tr style={{ background: '#f5f5f5', textAlign: 'left' }}>
            <th style={{ padding: '10px 12px', fontWeight: '600', color: '#555', borderBottom: '2px solid #e0e0e0' }}>Receipt</th>
            <th style={{ padding: '10px 12px', fontWeight: '600', color: '#555', borderBottom: '2px solid #e0e0e0' }}>Crop</th>
            <th style={{ padding: '10px 12px', fontWeight: '600', color: '#555', borderBottom: '2px solid #e0e0e0' }}>Grade</th>
            <th style={{ padding: '10px 12px', fontWeight: '600', color: '#555', borderBottom: '2px solid #e0e0e0' }}>Value</th>
            <th style={{ padding: '10px 12px', fontWeight: '600', color: '#555', borderBottom: '2px solid #e0e0e0' }}>Status</th>
          </tr>
        </thead>
        <tbody>
          {intakes.map(r => (
            <tr key={r.uuid} style={{ borderBottom: '1px solid #f0f0f0' }}>
              <td style={{ padding: '10px 12px' }}><code style={{ background: '#f5f5f5', padding: '2px 6px', borderRadius: '4px', fontSize: '12px' }}>{r.receipt_number}</code></td>
              <td style={{ padding: '10px 12px' }}>{r.crop_type_code}</td>
              <td style={{ padding: '10px 12px' }}>
                <span style={{ padding: '4px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: '600', background: (gradeColors[r.grade_name] || '#666') + '20', color: gradeColors[r.grade_name] || '#666' }}>{r.grade_name}</span>
              </td>
              <td style={{ padding: '10px 12px' }}>SLL {parseFloat(r.gross_value).toLocaleString()}</td>
              <td style={{ padding: '10px 12px' }}>
                <span style={{ padding: '4px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: '600', background: r.status === 'STORED' ? '#e8f5e9' : '#fff3e0', color: r.status === 'STORED' ? '#2e7d32' : '#e65100' }}>{r.status}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function WarehouseGrid({ warehouses }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
      {warehouses.map(w => (
        <div key={w.id} style={{ background: '#f8f9fa', padding: '16px', borderRadius: '8px', border: '1px solid #e0e0e0' }}>
          <h3 style={{ margin: '0 0 4px', fontSize: '16px' }}>{w.warehouse_name}</h3>
          <p style={{ color: '#888', fontSize: '13px', margin: '0 0 12px' }}>{w.district} — {w.chiefdom}</p>
          <div style={{ width: '100%', height: '8px', background: '#e0e0e0', borderRadius: '4px' }}>
            <div style={{
              height: '100%', borderRadius: '4px',
              width: `${Math.min((w.current_occupancy_kg / w.capacity_kg) * 100, 100)}%`,
              background: (w.current_occupancy_kg / w.capacity_kg) > 0.8 ? '#f44336' : '#4caf50',
              transition: 'width 0.3s'
            }} />
          </div>
          <p style={{ fontSize: '12px', color: '#666', margin: '8px 0 0' }}>{w.current_occupancy_kg?.toLocaleString()} / {w.capacity_kg?.toLocaleString()} kg</p>
        </div>
      ))}
    </div>
  )
}

const styles = {
  container: { display: 'flex', minHeight: '100vh' },
  main: { flex: 1, padding: '24px', overflowY: 'auto' },
  kpiGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' },
  grid: { display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '24px', marginBottom: '24px' },
  panel: { background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' },
  panelTitle: { margin: '0 0 16px', fontSize: '18px', color: '#333' },
  loading: { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontSize: '20px', color: '#4caf50' },
}
