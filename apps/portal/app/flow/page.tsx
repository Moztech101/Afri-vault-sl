'use client';

import React, { useState } from 'react';

const STEPS = [
  {
    id: 'farmer',
    icon: '👨‍🌾',
    title: 'Farmer Registration',
    desc: 'Farmers register with National ID, phone, and location. Upload ID card for verification.',
    actors: 'Farmer',
    system: 'Portal / PWA',
    outputs: 'Farmer profile, ID verification record',
  },
  {
    id: 'delivery',
    icon: '🚜',
    title: 'Intake Delivery',
    desc: 'Field agent captures delivery at warehouse. Weighs produce, records quality metrics.',
    actors: 'Field Agent + Farmer',
    system: 'Mobile PWA',
    outputs: 'Intake receipt with gross/net weight',
  },
  {
    id: 'grading',
    icon: '🏆',
    title: 'Quality Grading',
    desc: 'System auto-calculates Grade A/B/C/Reject based on moisture, broken grains, foreign matter.',
    actors: 'System (Auto)',
    system: 'Grade Calculator API',
    outputs: 'Grade + price per kg',
  },
  {
    id: 'storage',
    icon: '🏭',
    title: 'Warehouse Storage',
    desc: 'Admin verifies receipt and approves storage. Stock is tracked by warehouse and grade.',
    actors: 'Warehouse Admin',
    system: 'Admin Portal',
    outputs: 'Verified receipt, updated inventory',
  },
  {
    id: 'marketplace',
    icon: '🛒',
    title: 'Buyer Marketplace',
    desc: 'Buyers browse available inventory by crop, grade, and district. Submit inquiries.',
    actors: 'Buyer / Investor',
    system: 'Public Marketplace',
    outputs: 'Purchase inquiry, bid',
  },
  {
    id: 'sale',
    icon: '📋',
    title: 'Sale & Export',
    desc: 'Admin approves sale. Stock is marked as sold. Export certificate generated if needed.',
    actors: 'Admin + Buyer',
    system: 'Admin Portal',
    outputs: 'Sale record, export docs',
  },
  {
    id: 'payout',
    icon: '💰',
    title: 'Farmer Payout',
    desc: 'System calculates farmer share. Disbursement via Mobile Money or bank transfer.',
    actors: 'Finance Admin',
    system: 'MoMo Integration',
    outputs: 'Payment confirmation, SMS to farmer',
  },
  {
    id: 'tracking',
    icon: '📱',
    title: 'Farmer Tracking',
    desc: 'Farmers login to see their stock, receipts, grades, and payment status in real-time.',
    actors: 'Farmer',
    system: 'Farmer Portal',
    outputs: 'Transparency, trust',
  },
];

export default function FlowPage() {
  const [activeStep, setActiveStep] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-r from-green-600 to-emerald-700 text-white px-6 py-12">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-3xl font-bold">How AgriVault SL Works</h1>
          <p className="text-green-100 mt-2">From farm to market — every step tracked and transparent</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-6">
        {/* Timeline */}
        <div className="relative">
          <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-green-200"></div>

          {STEPS.map((step, idx) => (
            <div key={step.id} className="relative flex gap-4 mb-6">
              <button
                onClick={() => setActiveStep(activeStep === step.id ? null : step.id)}
                className={`relative z-10 w-12 h-12 rounded-full flex items-center justify-center text-xl shadow-md transition-all ${
                  activeStep === step.id ? 'bg-green-600 text-white scale-110' : 'bg-white text-gray-700 hover:bg-green-50'
                }`}
              >
                {step.icon}
              </button>

              <div className="flex-1 bg-white rounded-xl shadow-sm border border-gray-100 p-5 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setActiveStep(activeStep === step.id ? null : step.id)}>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-medium text-green-600">Step {idx + 1}</span>
                    <h3 className="text-lg font-semibold text-gray-900">{step.title}</h3>
                  </div>
                  <span className="text-gray-400 text-xl">{activeStep === step.id ? '▼' : '▶'}</span>
                </div>

                {activeStep === step.id && (
                  <div className="mt-4 space-y-3 text-sm">
                    <p className="text-gray-600">{step.desc}</p>
                    <div className="grid grid-cols-3 gap-3 mt-3">
                      <div className="bg-gray-50 rounded-lg p-3">
                        <div className="text-xs text-gray-500 uppercase tracking-wide">Who</div>
                        <div className="font-medium text-gray-900">{step.actors}</div>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-3">
                        <div className="text-xs text-gray-500 uppercase tracking-wide">System</div>
                        <div className="font-medium text-gray-900">{step.system}</div>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-3">
                        <div className="text-xs text-gray-500 uppercase tracking-wide">Output</div>
                        <div className="font-medium text-gray-900">{step.outputs}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="bg-green-50 rounded-xl p-6 mt-8 border border-green-100">
          <h3 className="font-semibold text-green-900 mb-2">🎯 Key Benefits</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="flex items-start gap-2">
              <span className="text-green-600 font-bold">✓</span>
              <span className="text-green-800">Farmers know exactly how much stock they have and what it is worth</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-green-600 font-bold">✓</span>
              <span className="text-green-800">Buyers see real-time inventory by grade and district</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-green-600 font-bold">✓</span>
              <span className="text-green-800">Admins control every verification, sale, and payout</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
