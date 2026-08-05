import { fetchIntake } from "@/lib/api";

export default async function InventoryPage() {
  const receipts = await fetchIntake();

  return (
    <div>
      <h2 className="text-3xl font-bold text-gray-800 mb-6">Inventory</h2>
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-emerald-50 text-emerald-900">
              <tr>
                <th className="text-left p-4 font-semibold">Receipt #</th>
                <th className="text-left p-4 font-semibold">Crop</th>
                <th className="text-left p-4 font-semibold">Grade</th>
                <th className="text-right p-4 font-semibold">Gross Wt</th>
                <th className="text-right p-4 font-semibold">Net Wt</th>
                <th className="text-right p-4 font-semibold">Value (SLL)</th>
                <th className="text-left p-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {receipts.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-gray-500">No intake receipts found.</td></tr>
              ) : (
                receipts.map((r: any) => (
                  <tr key={r.uuid || r.id} className="border-t hover:bg-gray-50">
                    <td className="p-4 font-mono text-xs">{r.receipt_number}</td>
                    <td className="p-4">{r.crop_type_code}</td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        r.grade_name?.includes('A') ? 'bg-emerald-100 text-emerald-800' :
                        r.grade_name?.includes('B') ? 'bg-blue-100 text-blue-800' :
                        r.grade_name?.includes('C') ? 'bg-amber-100 text-amber-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {r.grade_name}
                      </span>
                    </td>
                    <td className="p-4 text-right">{Number(r.gross_weight_kg).toLocaleString()} kg</td>
                    <td className="p-4 text-right font-semibold">{Number(r.net_weight_kg).toLocaleString()} kg</td>
                    <td className="p-4 text-right">{Number(r.gross_value).toLocaleString()}</td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        r.status === 'STORED' ? 'bg-emerald-100 text-emerald-800' :
                        r.status === 'DISPATCHED' ? 'bg-blue-100 text-blue-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
