import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, FlatList, StyleSheet,
  Alert, ActivityIndicator,
} from 'react-native';
import { getPendingRecords, removePendingRecord } from '../storage';
import { createIntake } from '../api';

export default function SyncScreen() {
  const [pending, setPending] = useState([]);
  const [syncing, setSyncing] = useState(false);
  const [results, setResults] = useState([]);

  useEffect(() => {
    loadPending();
  }, []);

  async function loadPending() {
    const records = await getPendingRecords();
    setPending(records);
    setResults([]);
  }

  async function syncAll() {
    if (pending.length === 0) return;
    setSyncing(true);
    const newResults = [];
    for (const record of pending) {
      try {
        await createIntake(record);
        await removePendingRecord(record.id);
        newResults.push({ id: record.id, status: 'success', message: 'Uploaded' });
      } catch (e) {
        newResults.push({ id: record.id, status: 'error', message: e.message });
      }
    }
    setResults(newResults);
    const remaining = await getPendingRecords();
    setPending(remaining);
    setSyncing(false);
    if (remaining.length === 0) {
      Alert.alert('Sync Complete', 'All records uploaded successfully!');
    } else {
      Alert.alert('Sync Partial', `${newResults.filter(r => r.status === 'success').length} uploaded, ${remaining.length} still pending.`);
    }
  }

  async function deleteRecord(id) {
    await removePendingRecord(id);
    const remaining = await getPendingRecords();
    setPending(remaining);
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Sync Data</Text>
        <Text style={styles.headerSub}>{pending.length} records pending</Text>
      </View>

      {pending.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={{ fontSize: 48 }}>✅</Text>
          <Text style={styles.emptyTitle}>All Caught Up!</Text>
          <Text style={styles.emptySub}>No pending records to sync.</Text>
        </View>
      ) : (
        <>
          <TouchableOpacity
            style={[styles.syncBtn, syncing && { opacity: 0.6 }]}
            onPress={syncAll}
            disabled={syncing}
          >
            {syncing ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.syncBtnText}>📡 Upload {pending.length} Record{pending.length > 1 ? 's' : ''}</Text>
            )}
          </TouchableOpacity>

          <FlatList
            data={pending}
            keyExtractor={item => item.id}
            contentContainerStyle={{ paddingBottom: 24 }}
            renderItem={({ item }) => {
              const result = results.find(r => r.id === item.id);
              return (
                <View style={styles.recordCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.recordTitle}>Receipt #{item.id.slice(-6)}</Text>
                    <Text style={styles.recordSub}>
                      {item.cropTypeCode} • {item.netWeightKg}kg • Grade {item.gradeName}
                    </Text>
                    <Text style={styles.recordDate}>{new Date(item.createdAt).toLocaleString()}</Text>
                    {result && (
                      <Text style={[styles.resultText, result.status === 'success' ? styles.resultSuccess : styles.resultError]}>
                        {result.status === 'success' ? '✅ ' : '❌ '}{result.message}
                      </Text>
                    )}
                  </View>
                  <TouchableOpacity onPress={() => deleteRecord(item.id)} style={styles.deleteBtn}>
                    <Text style={styles.deleteText}>🗑️</Text>
                  </TouchableOpacity>
                </View>
              );
            }}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  header: { backgroundColor: '#16a34a', padding: 20, paddingTop: 48 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  headerSub: { fontSize: 13, color: '#dcfce7', marginTop: 2 },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: '#111827', marginTop: 16 },
  emptySub: { fontSize: 14, color: '#6b7280', marginTop: 4 },
  syncBtn: { backgroundColor: '#16a34a', margin: 12, borderRadius: 12, padding: 16, alignItems: 'center' },
  syncBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  recordCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    marginHorizontal: 12, marginVertical: 4, padding: 14, borderRadius: 12,
    shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 3, elevation: 1,
  },
  recordTitle: { fontSize: 15, fontWeight: '600', color: '#111827' },
  recordSub: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  recordDate: { fontSize: 11, color: '#9ca3af', marginTop: 4 },
  resultText: { fontSize: 12, marginTop: 6, fontWeight: '500' },
  resultSuccess: { color: '#16a34a' },
  resultError: { color: '#dc2626' },
  deleteBtn: { padding: 8 },
  deleteText: { fontSize: 18 },
});
