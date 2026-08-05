import { fetchWarehouses } from "@/lib/api";

export default async function WarehousesPage() {
  const warehouses = await fetchWarehouses();

  return (
    <div>
      <h2 className="text-3xl font-bold text-gray-800 mb-6">Warehouses</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {warehouses.length === 0 ? (
          <p className="text-gray-500 col-span-full">No warehouses registered yet.</p>
        ) : (
          warehouses.map((w: any) => {
            const pct = w.capacity_kg > 0 ? ((w.current_occupancy_kg || 0) / w.capacity_kg) * 100 : 0;
            return (
              <div key={w.id} className="bg-white rounded-xl shadow p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-bold text-lg">{w.warehouse_name}</h3>
                    <p className="text-sm text-gray-500">{w.warehouse_code}</p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    w.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-800'
                  }`}>
                    {w.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mb-3">📍 {w.village}, {w.chiefdom}, {w.district}</p>
                <div className="mb-1 flex justify-between text-sm">
                  <span>Capacity Used</span>
                  <span className="font-semibold">{pct.toFixed(1)}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className={`h-3 rounded-full ${pct > 90 ? 'bg-red-500' : pct > 70 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  {(w.current_occupancy_kg || 0).toLocaleString()} / {Number(w.capacity_kg).toLocaleString()} kg
                </p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
