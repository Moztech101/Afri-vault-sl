import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator,
} from 'react-native';
import { getFarmers } from '../api';

export default function FarmerScreen() {
  const [farmers, setFarmers] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    loadFarmers();
  }, []);

  async function loadFarmers() {
    try {
      const data = await getFarmers();
      setFarmers(data);
      setFiltered(data);
    } catch (e) {
      console.log('Farmer load error', e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const term = search.toLowerCase();
    setFiltered(farmers.filter(f =>
      (f.firstName + ' ' + f.lastName).toLowerCase().includes(term) ||
      (f.phoneNumber || '').toLowerCase().includes(term) ||
      (f.village || '').toLowerCase().includes(term)
    ));
  }, [search, farmers]);

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#16a34a" />
      </View>
    );
  }

  if (selected) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setSelected(null)}>
            <Text style={styles.backBtn}>‹ Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Farmer Profile</Text>
          <View style={{ width: 50 }} />
        </View>
        <View style={styles.card}>
          <Text style={styles.profileName}>{selected.firstName} {selected.lastName}</Text>
          <DetailRow icon="🆔" label="National ID" value={selected.nationalId} />
          <DetailRow icon="📞" label="Phone" value={selected.phoneNumber} />
          <DetailRow icon="📍" label="District" value={selected.district} />
          <DetailRow icon="🏘️" label="Chiefdom" value={selected.chiefdom} />
          <DetailRow icon="🏠" label="Village" value={selected.village} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Farmers</Text>
        <Text style={styles.headerSub}>{filtered.length} registered</Text>
      </View>

      <TextInput
        style={styles.searchInput}
        placeholder="Search by name, phone, or village..."
        value={search}
        onChangeText={setSearch}
      />

      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        contentContainerStyle={{ paddingBottom: 24 }}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.listItem} onPress={() => setSelected(item)}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{(item.firstName || '')[0]}{(item.lastName || '')[0]}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.listName}>{item.firstName} {item.lastName}</Text>
              <Text style={styles.listSub}>{item.village}, {item.district} • {item.phoneNumber}</Text>
            </View>
            <Text style={styles.listArrow}>›</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', marginTop: 40 }}>
            <Text style={{ fontSize: 40 }}>🔍</Text>
            <Text style={{ color: '#9ca3af', marginTop: 8 }}>No farmers found</Text>
          </View>
        }
      />
    </View>
  );
}

function DetailRow({ icon, label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={{ fontSize: 16, marginRight: 10 }}>{icon}</Text>
      <View>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value || 'N/A'}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  header: { backgroundColor: '#16a34a', padding: 20, paddingTop: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  headerSub: { fontSize: 13, color: '#dcfce7' },
  backBtn: { color: '#fff', fontSize: 16 },
  searchInput: {
    backgroundColor: '#fff', margin: 12, borderRadius: 12, padding: 12, fontSize: 15,
    borderWidth: 1, borderColor: '#e5e7eb',
  },
  listItem: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    marginHorizontal: 12, marginVertical: 4, padding: 14, borderRadius: 12,
    shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 3, elevation: 1,
  },
  avatar: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: '#dcfce7',
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  avatarText: { fontSize: 16, fontWeight: 'bold', color: '#16a34a' },
  listName: { fontSize: 15, fontWeight: '600', color: '#111827' },
  listSub: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  listArrow: { fontSize: 20, color: '#d1d5db' },
  card: { backgroundColor: '#fff', margin: 12, borderRadius: 16, padding: 20, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  profileName: { fontSize: 22, fontWeight: 'bold', color: '#111827', marginBottom: 16 },
  detailRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  detailLabel: { fontSize: 12, color: '#9ca3af' },
  detailValue: { fontSize: 15, color: '#111827', fontWeight: '500', marginTop: 2 },
});
