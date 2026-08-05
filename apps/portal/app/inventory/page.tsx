'use client'

import { useEffect, useState } from 'react'
import { API_URL } from '@/lib/api'
import Sidebar from '@/components/Sidebar'
import PageHeader from '@/components/PageHeader'

export default function InventoryPage() {
  const [intakes, setIntakes] = useState([])
  const [filter, setFilter] = useState('')
  const [cropFilter, setCropFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const data = await fetch(`${API_URL}/intake`).then(r => r.json())
        setIntakes(data)
      } catch (e) { console.error(e) }
      finally { setLoading(false) }
    }
    load()
  }, [])

  const crops = ['ALL', ...new Set(intakes.map(i => i.crop_type_code))]

  const filtered = intakes.filter(i => {
    const matchesSearch = !filter || 
      i.receipt_number?.toLowerCase().includes(filter.toLowerCase()) ||
      i.grade_name?.toLowerCase().includes(filter.toLowerCase())
    const matchesCrop = cropFilter === 'ALL' || i.crop_type_code === cropFilter
    return matchesSearch && matchesCrop
  })

  const totalValue = filtered.reduce((s, r) => s + (parseFloat(r.gross_value) || 0), 0)
  const totalWeight = filtered.reduce((s, r) => s + (parseFloat(r.net_weight_kg) || 0), 0)
  const totalAdvance = filtered.reduce((s, r) => s + (parseFloat(r.advance_amount) || 0), 0)

  const gradeColors = { 'Grade A': '#4caf50', 'Grade B': '#ff9800', 'Grade C': '#f44336', 'REJECTED': '#9e9e9e' }

  if (loading) return <div style={styles.loading}>Loading inventory...</div>

  return (
    <div style={styles.container}>
      <Sidebar />
      <main style={styles.main}>
        <PageHeader title="📦 Inventory Management" subtitle="All warehouse intake receipts and collateral" />

        <div style={styles.summaryBar}>
          <div style={styles.summaryItem}>
            <span style={styles.summaryLabel}>Total Lots</span>
            <span style={styles.summaryValue}>{filtered.length}</span>
          </div>
          <div style={styles.summaryItem}>
            <span style={styles.summaryLabel}>Net Weight</span>
            <span style={styles.summaryValue}>{totalWeight.toLocaleString()} kg</span>
          </div>
          <div style={styles.summaryItem}>
            <span style={styles.summaryLabel}>Gross Value</span>
            <span style={styles.summaryValue}>SLL {totalValue.toLocaleString()}</span>
          </div>
          <div style={styles.summaryItem}>
            <span style={styles.summaryLabel}>Advances</span>
            <span style={styles.summaryValue}>SLL {totalAdvance.toLocaleString()}</span>
          </div>
        </div>

        <div style={styles.filterBar}>
          <input 
            type="text" 
            placeholder="Search receipts or grades..." 
            value={filter}
            onChange={e => setFilter(e.target.value)}
            style={styles.searchInput}
          />
          <select value={cropFilter} onChange={e => setCropFilter(e.target.value)} style={styles.select}>
            {crops.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div style={styles.tablePanel}>
          <table style={styles.table}>
            <thead>
              <tr style={styles.headerRow}>
                <th style={styles.th}>Receipt #</th>
                <th style={styles.th}>Crop</th>
                <th style={styles.th}>Grade</th>
                <th style={styles.th}>Net Wt (kg)</th>
                <th style={styles.th}>Gross Value</th>
                <th style={styles.th}>Advance</th>
                <th style={styles.th}>Balance</th>
                <th style={styles.th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(r => (
                <tr key={r.uuid} style={styles.row}>
                  <td style={styles.td}><code style={styles.code}>{r.receipt_number}</code></td>
                  <td style={styles.td}>{r.crop_type_code}</td>
                  <td style={styles.td}>
                    <span style={{...styles.badge, background: (gradeColors[r.grade_name] || '#666') + '20', color: gradeColors[r.grade_name] || '#666'}}>
                      {r.grade_name}
                    </span>
                  </td>
                  <td style={styles.td}>{parseFloat(r.net_weight_kg).toLocaleString()}</td>
                  <td style={styles.td}>SLL {parseFloat(r.gross_value).toLocaleString()}</td>
                  <td style={styles.td}>SLL {parseFloat(r.advance_amount).toLocaleString()}</td>
                  <td style={styles.td}>SLL {parseFloat(r.balance_amount).toLocaleString()}</td>
                  <td style={styles.td}>
                    <span style={{...styles.statusBadge, background: r.status === 'STORED' ? '#e8f5e9' : '#fff3e0', color: r.status === 'STORED' ? '#2e7d32' : '#e65100'}}>
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <p style={styles.empty}>No receipts match your filters.</p>}
        </div>
      </main>
    </div>
  )
}

const styles = {
  container: { display: 'flex', minHeight: '100vh' },
  main: { flex: 1, padding: '24px', overflowY: 'auto' },
  loading: { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontSize: '20px', color: '#4caf50' },
  summaryBar: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '20px' },
  summaryItem: { background: 'white', padding: '16px', borderRadius: '10px', boxShadow: '0 1px 3px rgba(0,0,0,0.08)', textAlign: 'center' },
  summaryLabel: { display: 'block', fontSize: '12px', color: '#888', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' },
  summaryValue: { display: 'block', fontSize: '22px', fontWeight: 'bold', color: '#333' },
  filterBar: { display: 'flex', gap: '12px', marginBottom: '20px' },
  searchInput: { flex: 1, padding: '10px 14px', border: '1px solid #ddd', borderRadius: '8px', fontSize: '14px' },
  select: { padding: '10px 14px', border: '1px solid #ddd', borderRadius: '8px', fontSize: '14px', background: 'white', minWidth: '120px' },
  tablePanel: { background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', overflowX: 'auto' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: '13px' },
  headerRow: { background: '#f5f5f5', textAlign: 'left' },
  th: { padding: '12px', fontWeight: '600', color: '#555', borderBottom: '2px solid #e0e0e0', whiteSpace: 'nowrap' },
  row: { borderBottom: '1px solid #f0f0f0' },
  td: { padding: '12px', color: '#444' },
  code: { background: '#f5f5f5', padding: '3px 8px', borderRadius: '4px', fontSize: '12px', fontFamily: 'monospace' },
  badge: { padding: '4px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: '600' },
  statusBadge: { padding: '4px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: '600' },
  empty: { textAlign: 'center', padding: '40px', color: '#888' },
}
