'use client'

import { useEffect, useState } from 'react'
import { API_URL } from '@/lib/api'
import Sidebar from '@/components/Sidebar'
import PageHeader from '@/components/PageHeader'

export default function WarehousesPage() {
  const [warehouses, setWarehouses] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const data = await fetch(`${API_URL}/warehouses`).then(r => r.json())
        setWarehouses(data)
      } catch (e) { console.error(e) }
      finally { setLoading(false) }
    }
    load()
  }, [])

  const totalCapacity = warehouses.reduce((s, w) => s + (parseFloat(w.capacity_kg) || 0), 0)
  const totalOccupied = warehouses.reduce((s, w) => s + (parseFloat(w.current_occupancy_kg) || 0), 0)

  if (loading) return <div style={styles.loading}>Loading warehouses...</div>

  return (
    <div style={styles.container}>
      <Sidebar />
      <main style={styles.main}>
        <PageHeader title="🏭 Warehouse Network" subtitle="Storage facilities across Sierra Leone" />

        <div style={styles.overview}>
          <div style={styles.overviewCard}>
            <span style={styles.overviewNum}>{warehouses.length}</span>
            <span style={styles.overviewLabel}>Warehouses</span>
          </div>
          <div style={styles.overviewCard}>
            <span style={styles.overviewNum}>{totalCapacity.toLocaleString()}</span>
            <span style={styles.overviewLabel}>Total Capacity (kg)</span>
          </div>
          <div style={styles.overviewCard}>
            <span style={styles.overviewNum}>{totalOccupied.toLocaleString()}</span>
            <span style={styles.overviewLabel}>Currently Stored (kg)</span>
          </div>
          <div style={styles.overviewCard}>
            <span style={styles.overviewNum}>{((totalOccupied / totalCapacity) * 100).toFixed(1)}%</span>
            <span style={styles.overviewLabel}>Network Utilization</span>
          </div>
        </div>

        <div style={styles.grid}>
          {warehouses.map(w => {
            const pct = w.capacity_kg > 0 ? (w.current_occupancy_kg / w.capacity_kg) * 100 : 0
            const statusColor = pct > 90 ? '#f44336' : pct > 70 ? '#ff9800' : '#4caf50'
            const statusText = pct > 90 ? 'Critical' : pct > 70 ? 'High' : 'Normal'

            return (
              <div key={w.id} style={styles.card}>
                <div style={styles.cardHeader}>
                  <h3 style={styles.name}>{w.warehouse_name}</h3>
                  <span style={{...styles.statusBadge, background: statusColor + '20', color: statusColor}}>{statusText}</span>
                </div>
                <p style={styles.code}>{w.warehouse_code}</p>
                <p style={styles.location}>📍 {w.village}, {w.chiefdom}, {w.district}</p>

                <div style={styles.metricRow}>
                  <div style={styles.metric}>
                    <span style={styles.metricValue}>{w.capacity_kg?.toLocaleString()}</span>
                    <span style={styles.metricLabel}>Capacity (kg)</span>
                  </div>
                  <div style={styles.metric}>
                    <span style={styles.metricValue}>{w.current_occupancy_kg?.toLocaleString()}</span>
                    <span style={styles.metricLabel}>Occupied (kg)</span>
                  </div>
                  <div style={styles.metric}>
                    <span style={styles.metricValue}>{(w.capacity_kg - w.current_occupancy_kg)?.toLocaleString()}</span>
                    <span style={styles.metricLabel}>Available (kg)</span>
                  </div>
                </div>

                <div style={styles.progressWrap}>
                  <div style={styles.progressBar}>
                    <div style={{...styles.progressFill, width: `${Math.min(pct, 100)}%`, background: statusColor}} />
                  </div>
                  <span style={styles.progressText}>{pct.toFixed(1)}%</span>
                </div>

                {w.gps_coordinates && <p style={styles.gps}>🌐 {w.gps_coordinates}</p>}
              </div>
            )
          })}
        </div>
      </main>
    </div>
  )
}

const styles = {
  container: { display: 'flex', minHeight: '100vh' },
  main: { flex: 1, padding: '24px', overflowY: 'auto' },
  loading: { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontSize: '20px', color: '#4caf50' },
  overview: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' },
  overviewCard: { background: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 1px 3px rgba(0,0,0,0.08)', textAlign: 'center' },
  overviewNum: { display: 'block', fontSize: '26px', fontWeight: 'bold', color: '#2e7d32' },
  overviewLabel: { display: 'block', fontSize: '12px', color: '#888', marginTop: '4px', textTransform: 'uppercase' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '20px' },
  card: { background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.08)', border: '1px solid #eee' },
  cardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' },
  name: { margin: 0, fontSize: '18px', color: '#333' },
  statusBadge: { padding: '4px 12px', borderRadius: '12px', fontSize: '12px', fontWeight: '600' },
  code: { margin: '0 0 8px', fontSize: '13px', color: '#888', fontFamily: 'monospace' },
  location: { margin: '0 0 16px', fontSize: '14px', color: '#666' },
  metricRow: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '16px' },
  metric: { textAlign: 'center', padding: '12px', background: '#f8f9fa', borderRadius: '8px' },
  metricValue: { display: 'block', fontSize: '18px', fontWeight: 'bold', color: '#333' },
  metricLabel: { display: 'block', fontSize: '11px', color: '#888', marginTop: '4px' },
  progressWrap: { display: 'flex', alignItems: 'center', gap: '12px' },
  progressBar: { flex: 1, height: '10px', background: '#e0e0e0', borderRadius: '5px' },
  progressFill: { height: '100%', borderRadius: '5px', transition: 'width 0.3s' },
  progressText: { fontSize: '13px', fontWeight: '600', color: '#555', minWidth: '45px', textAlign: 'right' },
  gps: { margin: '12px 0 0', fontSize: '12px', color: '#aaa' },
}
