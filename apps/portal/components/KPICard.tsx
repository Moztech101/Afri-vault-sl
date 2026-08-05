export default function KPICard({ title, value, icon, color }) {
  return (
    <div style={{...styles.card, borderLeft: `4px solid ${color}`}}>
      <div style={styles.header}>
        <span style={styles.icon}>{icon}</span>
        <span style={{...styles.badge, background: color + '20', color}}>{title}</span>
      </div>
      <p style={styles.value}>{value}</p>
    </div>
  )
}

const styles = {
  card: { background: 'white', borderRadius: '12px', padding: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' },
  header: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' },
  icon: { fontSize: '20px' },
  badge: { fontSize: '11px', padding: '4px 10px', borderRadius: '12px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' },
  value: { margin: 0, fontSize: '24px', fontWeight: 'bold', color: '#333' },
}
