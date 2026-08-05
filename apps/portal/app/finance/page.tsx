'use client'

import { useEffect, useState } from 'react'
import { API_URL } from '@/lib/api'
import Sidebar from '@/components/Sidebar'
import PageHeader from '@/components/PageHeader'

export default function FinancePage() {
  const [intakes, setIntakes] = useState([])
  const [farmers, setFarmers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [i, f] = await Promise.all([
          fetch(`${API_URL}/intake`).then(r => r.json()),
          fetch(`${API_URL}/farmers`).then(r => r.json()),
        ])
        setIntakes(i)
        setFarmers(f)
      } catch (e) { console.error(e) }
      finally { setLoading(false) }
    }
    load()
  }, [])

  const totalValue = intakes.reduce((s, r) => s + (parseFloat(r.gross_value) || 0), 0)
  const totalAdvance = intakes.reduce((s, r) => s + (parseFloat(r.advance_amount) || 0), 0)
  const totalBalance = intakes.reduce((s, r) => s + (parseFloat(r.balance_amount) || 0), 0)
  const avgAdvanceRate = totalValue > 0 ? (totalAdvance / totalValue) * 100 : 0

  const farmerMap = {}
  farmers.forEach(f => farmerMap[f.id] = f)

  if (loading) return <div style={styles.loading}>Loading finance data...</div>

  return (
    <div style={styles.container}>
      <Sidebar />
      <main style={styles.main}>
        <PageHeader title="💰 Financial Ledger" subtitle="Advances, payouts, and collateral tracking" />

        <div style={styles.kpiGrid}>
          <div style={styles.kpiCard}>
            <span style={styles.kpiLabel}>Total Collateral Value</span>
            <span style={styles.kpiValue}>SLL {totalValue.toLocaleString()}</span>
          </div>
          <div style={styles.kpiCard}>
            <span style={styles.kpiLabel}>Total Advances Paid</span>
            <span style={styles.kpiValue}>SLL {totalAdvance.toLocaleString()}</span>
          </div>
          <div style={styles.kpiCard}>
            <span style={styles.kpiLabel}>Outstanding Balance</span>
            <span style={styles.kpiValue}>SLL {totalBalance.toLocaleString()}</span>
          </div>
          <div style={styles.kpiCard}>
            <span style={styles.kpiLabel}>Avg Advance Rate</span>
            <span style={styles.kpiValue}>{avgAdvanceRate.toFixed(1)}%</span>
          </div>
        </div>

        <div style={styles.panel}>
          <h2 style={styles.panelTitle}>📋 Farmer Payout Summary</h2>
          <table style={styles.table}>
            <thead>
              <tr style={styles.headerRow}>
                <th style={styles.th}>Receipt</th>
                <th style={styles.th}>Farmer</th>
                <th style={styles.th}>Gross Value</th>
                <th style={styles.th}>Advance</th>
                <th style={styles.th}>Balance</th>
                <th style={styles.th}>Advance %</th>
                <th style={styles.th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {intakes.map(r => {
                const farmer = farmerMap[r.farmer_id]
                const pct = r.gross_value > 0 ? (r.advance_amount / r.gross_value) * 100 : 0
                return (
                  <tr key={r.uuid} style={styles.row}>
                    <td style={styles.td}><code style={styles.code}>{r.receipt_number}</code></td>
                    <td style={styles.td}>{farmer ? `${farmer.first_name} ${farmer.last_name}` : r.farmer_id}</td>
                    <td style={styles.td}>SLL {parseFloat(r.gross_value).toLocaleString()}</td>
                    <td style={styles.td}>SLL {parseFloat(r.advance_amount).toLocaleString()}</td>
                    <td style={styles.td}>SLL {parseFloat(r.balance_amount).toLocaleString()}</td>
                    <td style={styles.td}>
                      <div style={styles.pctBar}>
                        <div style={{...styles.pctFill, width: `${Math.min(pct, 100)}%`}} />
                      </div>
                      <span style={styles.pctText}>{pct.toFixed(0)}%</span>
                    </td>
                    <td style={styles.td}>
                      <span style={{...styles.statusBadge, background: r.status === 'STORED' ? '#e8f5e9' : '#fff3e0', color: r.status === 'STORED' ? '#2e7d32' : '#e65100'}}>
                        {r.status}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  )
}

const styles = {
  container: { display: 'flex', minHeight: '100vh' },
  main: { flex: 1, padding: '24px', overflowY: 'auto' },
  loading: { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontSize: '20px', color: '#4caf50' },
  kpiGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' },
  kpiCard: { background: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 1px 3px rgba(0,0,0,0.08)', textAlign: 'center' },
  kpiLabel: { display: 'block', fontSize: '12px', color: '#888', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' },
  kpiValue: { display: 'block', fontSize: '24px', fontWeight: 'bold', color: '#2e7d32' },
  panel: { background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', overflowX: 'auto' },
  panelTitle: { margin: '0 0 16px', fontSize: '18px', color: '#333' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: '13px' },
  headerRow: { background: '#f5f5f5', textAlign: 'left' },
  th: { padding: '12px', fontWeight: '600', color: '#555', borderBottom: '2px solid #e0e0e0', whiteSpace: 'nowrap' },
  row: { borderBottom: '1px solid #f0f0f0' },
  td: { padding: '12px', color: '#444' },
  code: { background: '#f5f5f5', padding: '3px 8px', borderRadius: '4px', fontSize: '12px', fontFamily: 'monospace' },
  pctBar: { width: '60px', height: '6px', background: '#e0e0e0', borderRadius: '3px', display: 'inline-block', marginRight: '8px', verticalAlign: 'middle' },
  pctFill: { height: '100%', borderRadius: '3px', background: '#4caf50' },
  pctText: { fontSize: '12px', color: '#666' },
  statusBadge: { padding: '4px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: '600' },
}
