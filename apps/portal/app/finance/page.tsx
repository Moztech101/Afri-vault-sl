import { fetchIntake } from "@/lib/api";

export default async function FinancePage() {
  const receipts = await fetchIntake();

  const totalGross = receipts.reduce((s: number, r: any) => s + (Number(r.gross_value) || 0), 0);
  const totalAdvance = receipts.reduce((s: number, r: any) => s + (Number(r.advance_amount) || 0), 0);
  const totalBalance = receipts.reduce((s: number, r: any) => s + (Number(r.balance_amount) || 0), 0);

  return (
    <div>
      <h2 className="text-3xl font-bold text-gray-800 mb-6">Finance</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-xl shadow p-5 border-l-4 border-emerald-500">
          <p className="text-sm text-gray-500">Total Gross Value</p>
          <p className="text-2xl font-bold text-emerald-700">SLL {totalGross.toLocaleString()}</p>
        </div>
        <div className="bg-white rounded-xl shadow p-5 border-l-4 border-blue-500">
          <p className="text-sm text-gray-500">Total Advances Paid</p>
          <p className="text-2xl font-bold text-blue-700">SLL {totalAdvance.toLocaleString()}</p>
        </div>
        <div className="bg-white rounded-xl shadow p-5 border-l-4 border-amber-500">
          <p className="text-sm text-gray-500">Total Balance Owed</p>
          <p className="text-2xl font-bold text-amber-700">SLL {totalBalance.toLocaleString()}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <h3 className="text-lg font-semibold p-6 pb-0">Payout Summary by Receipt</h3>
        <div className="overflow-x-auto p-6">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left p-3">Receipt</th>
                <th className="text-right p-3">Gross Value</th>
                <th className="text-right p-3">Advance</th>
                <th className="text-right p-3">Balance</th>
                <th className="text-right p-3">Advance %</th>
              </tr>
            </thead>
            <tbody>
              {receipts.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-gray-500">No financial data yet.</td></tr>
              ) : (
                receipts.map((r: any) => {
                  const advPct = r.gross_value > 0 ? ((r.advance_amount / r.gross_value) * 100).toFixed(1) : '0';
                  return (
                    <tr key={r.uuid || r.id} className="border-t hover:bg-gray-50">
                      <td className="p-3 font-mono text-xs">{r.receipt_number}</td>
                      <td className="p-3 text-right">{Number(r.gross_value).toLocaleString()}</td>
                      <td className="p-3 text-right text-blue-600">{Number(r.advance_amount).toLocaleString()}</td>
                      <td className="p-3 text-right text-amber-600">{Number(r.balance_amount).toLocaleString()}</td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 bg-gray-200 rounded-full h-2">
                            <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${Math.min(100, Number(advPct))}%` }} />
                          </div>
                          <span className="text-xs">{advPct}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
