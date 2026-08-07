import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { getFarmers, getWarehouses, getIntakeReceipts } from '../api';
import { getPendingRecords } from '../storage';

export default function HomeScreen({ navigation }) {
  const [stats, setStats] = useState({ farmers: 0, warehouses: 0, receipts: 0, pending: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  async function loadStats() {
    try {
      const [farmers, warehouses, receipts, pending] = await Promise.all([
        getFarmers().catch(() => []),
        getWarehouses().catch(() => []),
        getIntakeReceipts().catch(() => []),
        getPendingRecords(),
      ]);
      setStats({
        farmers: farmers.length || 0,
        warehouses: warehouses.length || 0,
        receipts: receipts.length || 0,
        pending: pending.length || 0,
      });
    } catch (e) {
      console.log('Stats load error', e);
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>AgriVault SL</Text>
        <Text style={styles.headerSub}>Field Agent Dashboard</Text>
      </View>

      <View style={styles.statsRow}>
        <StatCard label="Farmers" value={stats.farmers} color="#16a34a" />
        <StatCard label="Warehouses" value={stats.warehouses} color="#2563eb" />
      </View>
      <View style={styles.statsRow}>
        <StatCard label="Receipts" value={stats.receipts} color="#d97706" />
        <StatCard label="Pending" value={stats.pending} color="#dc2626" />
      </View>

      <Text style={styles.sectionTitle}>Quick Actions</Text>

      <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('Intake')}>
        <Text style={styles.actionIcon}>📷</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.actionTitle}>New Intake Receipt</Text>
          <Text style={styles.actionDesc}>Capture farmer delivery & calculate grade</Text>
        </View>
        <Text style={styles.actionArrow}>›</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('Farmers')}>
        <Text style={styles.actionIcon}>👨‍🌾</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.actionTitle}>Find Farmer</Text>
          <Text style={styles.actionDesc}>Search registered farmers</Text>
        </View>
        <Text style={styles.actionArrow}>›</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('Sync')}>
        <Text style={styles.actionIcon}>📡</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.actionTitle}>Sync Data</Text>
          <Text style={styles.actionDesc}>{stats.pending} records waiting to upload</Text>
        </View>
        <Text style={styles.actionArrow}>›</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function StatCard({ label, value, color }) {
  return (
    <View style={[styles.statCard, { borderLeftColor: color, borderLeftWidth: 4 }]}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  header: { backgroundColor: '#16a34a', padding: 24, paddingTop: 48 },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
  headerSub: { fontSize: 14, color: '#dcfce7', marginTop: 4 },
  statsRow: { flexDirection: 'row', paddingHorizontal: 12, marginTop: 12 },
  statCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 16, marginHorizontal: 6,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  statValue: { fontSize: 28, fontWeight: 'bold' },
  statLabel: { fontSize: 12, color: '#6b7280', marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '600', marginHorizontal: 18, marginTop: 24, marginBottom: 8, color: '#374151' },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12,
    marginHorizontal: 12, marginVertical: 6, padding: 16,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  actionIcon: { fontSize: 24, marginRight: 14 },
  actionTitle: { fontSize: 15, fontWeight: '600', color: '#111827' },
  actionDesc: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  actionArrow: { fontSize: 22, color: '#9ca3af', fontWeight: '300' },
});
