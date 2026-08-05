import { fetchFarmers, fetchWarehouses, fetchIntake } from "@/lib/api";

export default async function ReportsPage() {
  const farmers = await fetchFarmers();
  const warehouses = await fetchWarehouses();
  const receipts = await fetchIntake();

  const cropTotals: Record<string, number> = {};
  receipts.forEach((r: any) => {
    const c = r.crop_type_code || 'Unknown';
    cropTotals[c] = (cropTotals[c] || 0) + (Number(r.net_weight_kg) || 0);
  });

  const districtTotals: Record<string, number> = {};
  warehouses.forEach((w: any) => {
    const d = w.district || 'Unknown';
    districtTotals[d] = (districtTotals[d] || 0) + (Number(w.current_occupancy_kg) || 0);
  });

  const totalCapacity = warehouses.reduce((s: number, w: any) => s + (Number(w.capacity_kg) || 0), 0);
  const totalUsed = warehouses.reduce((s: number, w: any) => s + (Number(w.current_occupancy_kg) || 0), 0);

  return (
    <div>
      <h2 className="text-3xl font-bold text-gray-800 mb-6">Reports</h2>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-xl shadow p-5 text-center">
          <p className="text-3xl font-bold text-emerald-700">{farmers.length}</p>
          <p className="text-sm text-gray-500 mt-1">Registered Farmers</p>
        </div>
        <div className="bg-white rounded-xl shadow p-5 text-center">
          <p className="text-3xl font-bold text-blue-700">{warehouses.length}</p>
          <p className="text-sm text-gray-500 mt-1">Active Warehouses</p>
        </div>
        <div className="bg-white rounded-xl shadow p-5 text-center">
          <p className="text-3xl font-bold text-amber-700">{receipts.length}</p>
          <p className="text-sm text-gray-500 mt-1">Intake Receipts</p>
        </div>
        <div className="bg-white rounded-xl shadow p-5 text-center">
          <p className="text-3xl font-bold text-purple-700">{totalCapacity > 0 ? ((totalUsed / totalCapacity) * 100).toFixed(1) : 0}%</p>
          <p className="text-sm text-gray-500 mt-1">Network Capacity Used</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Volume by Crop Type</h3>
          {Object.keys(cropTotals).length === 0 ? (
            <p className="text-gray-500">No crop data available.</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(cropTotals).map(([crop, weight]) => (
                <div key={crop} className="flex items-center justify-between">
                  <span className="font-medium w-24">{crop}</span>
                  <div className="flex-1 mx-4 bg-gray-200 rounded-full h-4 overflow-hidden">
                    <div className="bg-emerald-500 h-full rounded-full" style={{ width: '100%' }} />
                  </div>
                  <span className="text-sm text-gray-600 w-24 text-right">{weight.toLocaleString()} kg</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Warehouse Occupancy by District</h3>
          {Object.keys(districtTotals).length === 0 ? (
            <p className="text-gray-500">No district data available.</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(districtTotals).map(([district, weight]) => (
                <div key={district} className="flex items-center justify-between">
                  <span className="font-medium w-32">{district}</span>
                  <div className="flex-1 mx-4 bg-gray-200 rounded-full h-4 overflow-hidden">
                    <div className="bg-blue-500 h-full rounded-full" style={{ width: '100%' }} />
                  </div>
                  <span className="text-sm text-gray-600 w-24 text-right">{weight.toLocaleString()} kg</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
