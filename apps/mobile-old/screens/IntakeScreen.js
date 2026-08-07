import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import { getFarmers, getWarehouses, calculateGrade, createIntake } from '../api';
import { addPendingRecord } from '../storage';

export default function IntakeScreen() {
  const [step, setStep] = useState(1);
  const [farmers, setFarmers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);

  const [farmerId, setFarmerId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [grossWeight, setGrossWeight] = useState('');
  const [netWeight, setNetWeight] = useState('');
  const [moisture, setMoisture] = useState('');
  const [broken, setBroken] = useState('');
  const [foreign, setForeign] = useState('');
  const [chalky, setChalky] = useState('');
  const [immature, setImmature] = useState('');
  const [gradeResult, setGradeResult] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [f, w] = await Promise.all([getFarmers(), getWarehouses()]);
      setFarmers(f);
      setWarehouses(w);
    } catch (e) {
      Alert.alert('Error', 'Could not load farmers/warehouses. Check internet.');
    } finally {
      setLoading(false);
    }
  }

  async function onCalculate() {
    if (!moisture || !broken || !foreign || !chalky || !immature) {
      Alert.alert('Missing Data', 'Fill all quality fields');
      return;
    }
    try {
      const res = await calculateGrade({
        moisturePct: parseFloat(moisture),
        brokenGrainsPct: parseFloat(broken),
        foreignMatterPct: parseFloat(foreign),
        chalkyGrainsPct: parseFloat(chalky),
        immatureGrainsPct: parseFloat(immature),
      });
      setGradeResult(res);
    } catch (e) {
      Alert.alert('Error', 'Could not calculate grade. Check internet.');
    }
  }

  async function onSave() {
    if (!farmerId || !warehouseId || !grossWeight || !netWeight || !gradeResult) {
      Alert.alert('Missing Data', 'Complete all steps first');
      return;
    }
    const payload = {
      farmerId,
      warehouseId,
      cropTypeCode: 'RICE',
      grossWeightKg: parseFloat(grossWeight),
      netWeightKg: parseFloat(netWeight),
      gradeName: gradeResult.grade,
      moisturePct: parseFloat(moisture),
      brokenGrainsPct: parseFloat(broken),
      foreignMatterPct: parseFloat(foreign),
      chalkyGrainsPct: parseFloat(chalky),
      immatureGrainsPct: parseFloat(immature),
      status: 'PENDING',
    };
    setSaving(true);
    try {
      await createIntake(payload);
      Alert.alert('Success', 'Receipt saved to cloud!');
      resetForm();
    } catch (e) {
      await addPendingRecord(payload);
      Alert.alert('Saved Offline', 'No internet. Receipt saved locally — sync later.');
      resetForm();
    } finally {
      setSaving(false);
    }
  }

  function resetForm() {
    setStep(1);
    setFarmerId('');
    setWarehouseId('');
    setGrossWeight('');
    setNetWeight('');
    setMoisture('');
    setBroken('');
    setForeign('');
    setChalky('');
    setImmature('');
    setGradeResult(null);
  }

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#16a34a" />
        <Text style={{ marginTop: 12, color: '#6b7280' }}>Loading...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 32 }}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>New Intake Receipt</Text>
        <Text style={styles.headerSub}>Step {step} of 3</Text>
      </View>

      {step === 1 && (
        <View style={styles.card}>
          <Text style={styles.label}>Select Farmer</Text>
          {farmers.map(f => (
            <TouchableOpacity
              key={f.id}
              style={[styles.selectRow, farmerId === f.id && styles.selectRowActive]}
              onPress={() => setFarmerId(f.id)}
            >
              <Text style={styles.selectText}>{f.firstName} {f.lastName}</Text>
              <Text style={styles.selectSub}>{f.village}, {f.district}</Text>
            </TouchableOpacity>
          ))}

          <Text style={[styles.label, { marginTop: 16 }]}>Select Warehouse</Text>
          {warehouses.map(w => (
            <TouchableOpacity
              key={w.id}
              style={[styles.selectRow, warehouseId === w.id && styles.selectRowActive]}
              onPress={() => setWarehouseId(w.id)}
            >
              <Text style={styles.selectText}>{w.warehouseName}</Text>
              <Text style={styles.selectSub}>Capacity: {w.capacityKg}kg</Text>
            </TouchableOpacity>
          ))}

          <Text style={[styles.label, { marginTop: 16 }]}>Gross Weight (kg)</Text>
          <TextInput style={styles.input} keyboardType="numeric" value={grossWeight} onChangeText={setGrossWeight} placeholder="e.g. 2000" />

          <Text style={styles.label}>Net Weight (kg)</Text>
          <TextInput style={styles.input} keyboardType="numeric" value={netWeight} onChangeText={setNetWeight} placeholder="e.g. 1950" />

          <TouchableOpacity style={styles.btnPrimary} onPress={() => setStep(2)}>
            <Text style={styles.btnText}>Next: Quality Check ›</Text>
          </TouchableOpacity>
        </View>
      )}

      {step === 2 && (
        <View style={styles.card}>
          <Text style={styles.label}>Moisture Content (%)</Text>
          <TextInput style={styles.input} keyboardType="numeric" value={moisture} onChangeText={setMoisture} placeholder="e.g. 13.5" />

          <Text style={styles.label}>Broken Grains (%)</Text>
          <TextInput style={styles.input} keyboardType="numeric" value={broken} onChangeText={setBroken} placeholder="e.g. 3.2" />

          <Text style={styles.label}>Foreign Matter (%)</Text>
          <TextInput style={styles.input} keyboardType="numeric" value={foreign} onChangeText={setForeign} placeholder="e.g. 0.3" />

          <Text style={styles.label}>Chalky Grains (%)</Text>
          <TextInput style={styles.input} keyboardType="numeric" value={chalky} onChangeText={setChalky} placeholder="e.g. 8.0" />

          <Text style={styles.label}>Immature Grains (%)</Text>
          <TextInput style={styles.input} keyboardType="numeric" value={immature} onChangeText={setImmature} placeholder="e.g. 1.5" />

          <TouchableOpacity style={styles.btnPrimary} onPress={onCalculate}>
            <Text style={styles.btnText}>Calculate Grade</Text>
          </TouchableOpacity>

          {gradeResult && (
            <View style={[styles.gradeBox, { backgroundColor: gradeResult.color || '#f3f4f6' }]}>
              <Text style={styles.gradeTitle}>Grade {gradeResult.grade}</Text>
              <Text style={styles.gradePrice}>Price: Le {gradeResult.pricePerKg?.toLocaleString()}/kg</Text>
              <Text style={styles.gradeDesc}>{gradeResult.description}</Text>
            </View>
          )}

          <TouchableOpacity style={[styles.btnPrimary, { marginTop: 12 }]} onPress={() => setStep(3)} disabled={!gradeResult}>
            <Text style={styles.btnText}>Next: Save Receipt ›</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.btnSecondary} onPress={() => setStep(1)}>
            <Text style={styles.btnSecondaryText}>‹ Back</Text>
          </TouchableOpacity>
        </View>
      )}

      {step === 3 && (
        <View style={styles.card}>
          <Text style={styles.summaryTitle}>Receipt Summary</Text>
          <SummaryRow label="Farmer" value={farmers.find(f => f.id === farmerId)?.firstName + ' ' + farmers.find(f => f.id === farmerId)?.lastName} />
          <SummaryRow label="Warehouse" value={warehouses.find(w => w.id === warehouseId)?.warehouseName} />
          <SummaryRow label="Gross Weight" value={`${grossWeight} kg`} />
          <SummaryRow label="Net Weight" value={`${netWeight} kg`} />
          <SummaryRow label="Grade" value={gradeResult?.grade} highlight />
          <SummaryRow label="Price/kg" value={`Le ${gradeResult?.pricePerKg?.toLocaleString()}`} />

          <TouchableOpacity style={styles.btnPrimary} onPress={onSave} disabled={saving}>
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>💾 Save Receipt</Text>}
          </TouchableOpacity>

          <TouchableOpacity style={styles.btnSecondary} onPress={() => setStep(2)}>
            <Text style={styles.btnSecondaryText}>‹ Back</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

function SummaryRow({ label, value, highlight }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, highlight && { color: '#16a34a', fontWeight: 'bold' }]}>{value || '-'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  header: { backgroundColor: '#16a34a', padding: 20, paddingTop: 48 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  headerSub: { fontSize: 13, color: '#dcfce7', marginTop: 2 },
  card: { backgroundColor: '#fff', margin: 12, borderRadius: 16, padding: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6, marginTop: 10 },
  input: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, padding: 12, fontSize: 15, backgroundColor: '#f9fafb' },
  selectRow: { padding: 12, borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, marginBottom: 8 },
  selectRowActive: { borderColor: '#16a34a', backgroundColor: '#f0fdf4' },
  selectText: { fontSize: 15, fontWeight: '500', color: '#111827' },
  selectSub: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  btnPrimary: { backgroundColor: '#16a34a', borderRadius: 12, padding: 14, alignItems: 'center', marginTop: 16 },
  btnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  btnSecondary: { alignItems: 'center', marginTop: 10, padding: 10 },
  btnSecondaryText: { color: '#6b7280', fontSize: 14 },
  gradeBox: { borderRadius: 12, padding: 16, marginTop: 16 },
  gradeTitle: { fontSize: 22, fontWeight: 'bold', color: '#111827' },
  gradePrice: { fontSize: 16, color: '#374151', marginTop: 4 },
  gradeDesc: { fontSize: 13, color: '#4b5563', marginTop: 6 },
  summaryTitle: { fontSize: 18, fontWeight: 'bold', color: '#111827', marginBottom: 12 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  summaryLabel: { fontSize: 14, color: '#6b7280' },
  summaryValue: { fontSize: 14, color: '#111827', fontWeight: '500' },
});
