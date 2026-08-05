export default function PageHeader({ title, subtitle }) {
  return (
    <header style={styles.header}>
      <h1 style={styles.title}>{title}</h1>
      <p style={styles.subtitle}>{subtitle}</p>
    </header>
  )
}

const styles = {
  header: { marginBottom: '24px' },
  title: { margin: 0, fontSize: '28px', color: '#2e7d32' },
  subtitle: { margin: '4px 0 0', color: '#666', fontSize: '14px' },
}
