"use client";

import { useState } from "react";
import { calculateGrade } from "@/lib/api";

export default function GradeCalculatorPage() {
  const [form, setForm] = useState({
    moisture_percent: 13.5,
    broken_grains_percent: 3,
    foreign_matter_percent: 0.2,
    chalky_grains_percent: 5,
    immature_grains_percent: 1,
  });
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await calculateGrade(form);
    setResult(res);
    setLoading(false);
  }

  const gradeColors: Record<string, string> = {
    "Grade A": "bg-emerald-100 text-emerald-800 border-emerald-300",
    "Grade B": "bg-blue-100 text-blue-800 border-blue-300",
    "Grade C": "bg-amber-100 text-amber-800 border-amber-300",
    "Rejected": "bg-red-100 text-red-800 border-red-300",
  };

  return (
    <div>
      <h2 className="text-3xl font-bold text-gray-800 mb-2">Grade Calculator</h2>
      <p className="text-gray-500 mb-6">Input quality metrics to auto-determine rice grade per SLSB standards.</p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-6 space-y-4">
          {[
            { key: "moisture_percent", label: "Moisture Content (%)", min: 0, max: 30, step: 0.1 },
            { key: "broken_grains_percent", label: "Broken Grains (%)", min: 0, max: 50, step: 0.1 },
            { key: "foreign_matter_percent", label: "Foreign Matter (%)", min: 0, max: 10, step: 0.1 },
            { key: "chalky_grains_percent", label: "Chalky Grains (%)", min: 0, max: 50, step: 0.1 },
            { key: "immature_grains_percent", label: "Immature Grains (%)", min: 0, max: 20, step: 0.1 },
          ].map((field) => (
            <div key={field.key}>
              <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
              <input
                type="number"
                min={field.min}
                max={field.max}
                step={field.step}
                value={form[field.key as keyof typeof form]}
                onChange={(e) => setForm({ ...form, [field.key]: parseFloat(e.target.value) })}
                className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
          ))}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-600 text-white font-semibold py-3 rounded-lg hover:bg-emerald-700 transition disabled:opacity-50"
          >
            {loading ? "Calculating..." : "Calculate Grade"}
          </button>
        </form>

        {result && (
          <div className="bg-white rounded-xl shadow p-6">
            <h3 className="text-lg font-semibold mb-4">Result</h3>
            <div className={`inline-block px-4 py-2 rounded-lg text-2xl font-bold border mb-4 ${gradeColors[result.grade] || "bg-gray-100"}`}>
              {result.grade}
            </div>
            <p className="text-xl text-gray-700 mb-4">
              Price: <span className="font-bold text-emerald-700">SLL {result.price_per_kg.toFixed(2)}</span> / kg
            </p>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between border-b pb-1"><span>Moisture</span><span>{result.moisture_percent}%</span></div>
              <div className="flex justify-between border-b pb-1"><span>Broken Grains</span><span>{result.broken_grains_percent}%</span></div>
              <div className="flex justify-between border-b pb-1"><span>Foreign Matter</span><span>{result.foreign_matter_percent}%</span></div>
              <div className="flex justify-between border-b pb-1"><span>Chalky Grains</span><span>{result.chalky_grains_percent}%</span></div>
              <div className="flex justify-between border-b pb-1"><span>Immature Grains</span><span>{result.immature_grains_percent}%</span></div>
            </div>
            <div className="mt-4 bg-gray-50 rounded-lg p-3 text-sm text-gray-600">
              {result.notes.map((note: string, i: number) => (
                <p key={i}>• {note}</p>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
