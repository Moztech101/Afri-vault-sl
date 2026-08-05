'use client'

import { useEffect, useState } from 'react'
import { API_URL } from '@/lib/api'
import Sidebar from '@/components/Sidebar'
import PageHeader from '@/components/PageHeader'

export default function ReportsPage() {
  const [intakes, setIntakes] = useState([])
  const [farmers, setFarmers] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [i, f, w] = await Promise.all([
          fetch(`${API_URL}/intake`).then(r => r.json()),
          fetch(`${API_URL}/farmers`).then(r => r.json()),
          fetch(`${API_URL}/warehouses`).then(r => r.json()),
        ])
        setIntakes(i)
        setFarmers(f)
        setWarehouses(w)
      } catch (e) { console.error(e) }
      finally { setLoading(false) }
    }
    load()
  }, [])

  // Analytics
  const cropBreakdown = {}
  intakes.forEach(i => {
    const c = i.crop_type_code
    if (!cropBreakdown[c]) cropBreakdown[c] = { count: 0, weight: 0, value: 0 }
    cropBreakdown[c].count++
    cropBreakdown[c].weight += parseFloat(i.net_weight_kg) || 0
    cropBreakdown[c].value += parseFloat(i.gross_value) || 0
  })

  const districtBreakdown = {}
  farmers.forEach(f => {
    const d = f.district
    if (!districtBreakdown[d]) districtBreakdown[d] = 0
    districtBreakdown[d]++
  })

  const monthlyIntakes = {}
  intakes.forEach(i => {
    const month = new Date(i.created_at).toLocaleString('default', { month: 'short', year: 'numeric' })
    if (!monthlyIntakes[month]) monthlyIntakes[month] = { count: 0, value: 0 }
    monthlyIntakes[month].count++
    monthlyIntakes[month].value += parseFloat(i.gross_value) || 0
  })

  if (loading) return <div style={styles.loading}>Loading reports...</div>

  return (
    <div style={styles.container}>
      <Sidebar />
      <main style={styles.main}>
        <PageHeader title="📈 Analytics & Reports" subtitle="Performance insights across the AgriVault network" />

        <div style={styles.grid}>
          <div style={styles.panel}>
            <h2 style={styles.panelTitle}>🌾 Intake by Crop Type</h2>
            {Object.entries(cropBreakdown).map(([crop, data]) => (
              <div key={crop} style={styles.barRow}>
                <div style={styles.barLabel}>
                  <span style={styles.barName}>{crop}</span>
                  <span style={styles.barValue}>{data.count} lots · {data.weight.toLocaleString()} kg · SLL {data.value.toLocaleString()}</span>
                </div>
                <div style={styles.barBg}>
                  <div style={{...styles.barFill, width: '100%', background: '#4caf50'}} />
                </div>
              </div>
            ))}
            {Object.keys(cropBreakdown).length === 0 && <p style={styles.empty}>No intake data yet.</p>}
          </div>

          <div style={styles.panel}>
            <h2 style={styles.panelTitle}>📍 Farmers by District</h2>
            {Object.entries(districtBreakdown).map(([district, count]) => (
              <div key={district} style={styles.statRow}>
                <span style={styles.statName}>{district}</span>
                <div style={styles.statBarWrap}>
                  <div style={styles.statBarBg}>
                    <div style={{...styles.statBarFill, width: `${(count / farmers.length) * 100}%`}} />
                  </div>
                </div>
                <span style={styles.statCount}>{count}</span>
              </div>
            ))}
            {Object.keys(districtBreakdown).length === 0 && <p style={styles.empty}>No farmer data yet.</p>}
          </div>
        </div>

        <div style={styles.panel}>
          <h2 style={styles.panelTitle}>📅 Monthly Intake Volume</h2>
          <div style={styles.monthGrid}>
            {Object.entries(monthlyIntakes).map(([month, data]) => (
              <div key={month} style={styles.monthCard}>
                <span style={styles.monthName}>{month}</span>
                <span style={styles.monthCount}>{data.count} receipts</span>
                <span style={styles.monthValue}>SLL {data.value.toLocaleString()}</span>
              </div>
            ))}
            {Object.keys(monthlyIntakes).length === 0 && <p style={styles.empty}>No monthly data yet.</p>}
          </div>
        </div>

        <div style={styles.panel}>
          <h2 style={styles.panelTitle}>📊 Key Metrics Summary</h2>
          <div style={styles.metricsGrid}>
            <div style={styles.metricCard}>
              <span style={styles.metricValue}>{intakes.length}</span>
              <span style={styles.metricLabel}>Total Intakes</span>
            </div>
            <div style={styles.metricCard}>
              <span style={styles.metricValue}>{farmers.length}</span>
              <span style={styles.metricLabel}>Registered Farmers</span>
            </div>
            <div style={styles.metricCard}>
              <span style={styles.metricValue}>{warehouses.length}</span>
              <span style={styles.metricLabel}>Warehouses</span>
            </div>
            <div style={styles.metricCard}>
              <span style={styles.metricValue}>{intakes.reduce((s, i) => s + (parseFloat(i.net_weight_kg) || 0), 0).toLocaleString()} kg</span>
              <span style={styles.metricLabel}>Total Volume</span>
            </div>
            <div style={styles.metricCard}>
              <span style={styles.metricValue}>SLL {intakes.reduce((s, i) => s + (parseFloat(i.gross_value) || 0), 0).toLocaleString()}</span>
              <span style={styles.metricLabel}>Total Value</span>
            </div>
            <div style={styles.metricCard}>
              <span style={styles.metricValue}>SLL {intakes.reduce((s, i) => s + (parseFloat(i.advance_amount) || 0), 0).toLocaleString()}</span>
              <span style={styles.metricLabel}>Total Disbursed</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

const styles = {
  container: { display: 'flex', minHeight: '100vh' },
  main: { flex: 1, padding: '24px', overflowY: 'auto' },
  loading: { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontSize: '20px', color: '#4caf50' },
  grid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' },
  panel: { background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' },
  panelTitle: { margin: '0 0 16px', fontSize: '18px', color: '#333' },
  barRow: { marginBottom: '14px' },
  barLabel: { display: 'flex', justifyContent: 'space-between', marginBottom: '4px', fontSize: '14px' },
  barName: { fontWeight: '500' },
  barValue: { color: '#888', fontSize: '12px' },
  barBg: { width: '100%', height: '8px', background: '#e0e0e0', borderRadius: '4px' },
  barFill: { height: '100%', borderRadius: '4px' },
  statRow: { display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' },
  statName: { width: '140px', fontSize: '14px', fontWeight: '500' },
  statBarWrap: { flex: 1 },
  statBarBg: { width: '100%', height: '8px', background: '#e0e0e0', borderRadius: '4px' },
  statBarFill: { height: '100%', borderRadius: '4px', background: '#2196f3' },
  statCount: { width: '30px', textAlign: 'right', fontSize: '14px', fontWeight: '600', color: '#555' },
  monthGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '12px' },
  monthCard: { background: '#f8f9fa', padding: '16px', borderRadius: '8px', textAlign: 'center', border: '1px solid #eee' },
  monthName: { display: 'block', fontSize: '14px', fontWeight: '600', color: '#333', marginBottom: '4px' },
  monthCount: { display: 'block', fontSize: '12px', color: '#888' },
  monthValue: { display: 'block', fontSize: '13px', fontWeight: '600', color: '#2e7d32', marginTop: '4px' },
  metricsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '16px' },
  metricCard: { background: '#f8f9fa', padding: '20px', borderRadius: '10px', textAlign: 'center', border: '1px solid #eee' },
  metricValue: { display: 'block', fontSize: '20px', fontWeight: 'bold', color: '#2e7d32' },
  metricLabel: { display: 'block', fontSize: '12px', color: '#888', marginTop: '4px', textTransform: 'uppercase' },
  empty: { textAlign: 'center', padding: '20px', color: '#888' },
}
