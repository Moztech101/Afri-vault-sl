import { fetchFarmers } from "@/lib/api";

export default async function FarmersPage() {
  const farmers = await fetchFarmers();

  return (
    <div>
      <h2 className="text-3xl font-bold text-gray-800 mb-6">Farmers</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {farmers.length === 0 ? (
          <p className="text-gray-500 col-span-full">No farmers registered yet.</p>
        ) : (
          farmers.map((f: any) => (
            <div key={f.id} className="bg-white rounded-xl shadow p-5">
              <div className="flex items-center gap-4 mb-3">
                <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center text-xl">
                  👨‍🌾
                </div>
                <div>
                  <h3 className="font-bold text-lg">{f.first_name} {f.last_name}</h3>
                  <p className="text-sm text-gray-500">ID: {f.national_id}</p>
                </div>
              </div>
              <div className="space-y-1 text-sm text-gray-600">
                <p>📞 {f.phone_number}</p>
                <p>📍 {f.village}, {f.chiefdom}, {f.district}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
