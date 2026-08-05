import { fetchFarmers, fetchWarehouses, fetchIntake } from "@/lib/api";
import KPICard from "@/components/KPICard";

export default async function DashboardPage() {
  const farmers = await fetchFarmers();
  const warehouses = await fetchWarehouses();
  const receipts = await fetchIntake();

  const totalWeight = receipts.reduce((sum: number, r: any) => sum + (Number(r.net_weight_kg) || 0), 0);
  const totalValue = receipts.reduce((sum: number, r: any) => sum + (Number(r.gross_value) || 0), 0);
  const totalAdvances = receipts.reduce((sum: number, r: any) => sum + (Number(r.advance_amount) || 0), 0);

  const gradeCounts: Record<string, number> = {};
  receipts.forEach((r: any) => {
    const g = r.grade_name || "Unknown";
    gradeCounts[g] = (gradeCounts[g] || 0) + (Number(r.net_weight_kg) || 0);
  });

  return (
    <div>
      <h2 className="text-3xl font-bold text-gray-800 mb-6">Dashboard</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        <KPICard title="Farmers" value={farmers.length} color="bg-emerald-600" />
        <KPICard title="Warehouses" value={warehouses.length} color="bg-blue-600" />
        <KPICard title="Inventory (kg)" value={totalWeight.toLocaleString()} color="bg-amber-600" />
        <KPICard title="Gross Value (SLL)" value={totalValue.toLocaleString()} color="bg-purple-600" />
        <KPICard title="Advances (SLL)" value={totalAdvances.toLocaleString()} color="bg-rose-600" />
        <KPICard title="Receipts" value={receipts.length} color="bg-cyan-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Inventory by Grade</h3>
          {Object.keys(gradeCounts).length === 0 ? (
            <p className="text-gray-500">No intake data yet.</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(gradeCounts).map(([grade, weight]) => (
                <div key={grade} className="flex items-center justify-between">
                  <span className="font-medium">{grade}</span>
                  <div className="flex-1 mx-4 bg-gray-200 rounded-full h-4 overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full rounded-full"
                      style={{ width: `${Math.min(100, (weight / totalWeight) * 100)}%` }}
                    />
                  </div>
                  <span className="text-sm text-gray-600">{weight.toLocaleString()} kg</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Recent Intake Receipts</h3>
          {receipts.length === 0 ? (
            <p className="text-gray-500">No receipts yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left p-3">Receipt</th>
                    <th className="text-left p-3">Crop</th>
                    <th className="text-left p-3">Grade</th>
                    <th className="text-right p-3">Net Wt</th>
                  </tr>
                </thead>
                <tbody>
                  {receipts.slice(0, 5).map((r: any) => (
                    <tr key={r.uuid || r.id} className="border-t">
                      <td className="p-3 font-mono text-xs">{r.receipt_number}</td>
                      <td className="p-3">{r.crop_type_code}</td>
                      <td className="p-3">
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                          {r.grade_name}
                        </span>
                      </td>
                      <td className="p-3 text-right">{Number(r.net_weight_kg).toLocaleString()} kg</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 bg-white rounded-xl shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Warehouse Status</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {warehouses.length === 0 ? (
            <p className="text-gray-500">No warehouses registered.</p>
          ) : (
            warehouses.map((w: any) => {
              const pct = w.capacity_kg > 0 ? ((w.current_occupancy_kg || 0) / w.capacity_kg) * 100 : 0;
              return (
                <div key={w.id} className="border rounded-lg p-4">
                  <div className="flex justify-between mb-2">
                    <span className="font-semibold">{w.warehouse_name}</span>
                    <span className="text-sm text-gray-600">{w.district}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div
                      className={`h-3 rounded-full ${pct > 90 ? 'bg-red-500' : pct > 70 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {(w.current_occupancy_kg || 0).toLocaleString()} / {Number(w.capacity_kg).toLocaleString()} kg ({pct.toFixed(1)}%)
                  </p>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
