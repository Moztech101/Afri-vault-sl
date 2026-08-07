'use client';

import React, { useState } from 'react';

const PLANTING_CALENDAR = [
  { month: 'March', crop: 'Rice', activity: 'Land preparation & planting', condition: 'Start of rains' },
  { month: 'April', crop: 'Rice', activity: 'Transplanting', condition: 'Heavy rains' },
  { month: 'May', crop: 'Rice', activity: 'Fertilizer application', condition: 'Wet season' },
  { month: 'June', crop: 'Rice', activity: 'Weeding & pest control', condition: 'Peak rains' },
  { month: 'July', crop: 'Rice', activity: 'Monitor for blast disease', condition: 'Humid, wet' },
  { month: 'August', crop: 'Rice', activity: 'Pre-harvest drying', condition: 'Rain tapering' },
  { month: 'September', crop: 'Rice', activity: 'Harvesting', condition: 'Dry season starts' },
  { month: 'October', crop: 'Rice', activity: 'Post-harvest storage', condition: 'Dry' },
];

const PEST_ALERTS = [
  { pest: 'Rice Blast', trigger: 'High humidity + temp 24-28°C', season: 'July-August', action: 'Apply fungicide, improve drainage' },
  { pest: 'Stem Borer', trigger: 'Warm weather + standing water', season: 'May-July', action: 'Remove infected stems, use resistant varieties' },
  { pest: 'Bird Damage', trigger: 'Maturity stage', season: 'August-September', action: 'Scare devices, early morning harvest' },
  { pest: 'African Rice Gall Midge', trigger: 'Early planting season', season: 'April-May', action: 'Delayed planting, resistant varieties' },
];

export default function AdvisoryPage() {
  const [district, setDistrict] = useState('Western Area');
  const [showSetup, setShowSetup] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-r from-blue-600 to-cyan-600 text-white px-6 py-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold">🌦️ Agricultural Advisory</h1>
          <p className="text-blue-100 mt-1">Weather alerts, pest warnings & planting guidance</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-6 space-y-6">
        {/* Weather Widget Placeholder */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Current Weather</h2>
            <select className="px-3 py-1 border border-gray-200 rounded-lg text-sm" value={district} onChange={e => setDistrict(e.target.value)}>
              <option>Western Area</option>
              <option>Northern</option>
              <option>Southern</option>
              <option>Eastern</option>
              <option>North West</option>
            </select>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <span className="text-2xl">⚠️</span>
              <div>
                <p className="font-medium text-amber-900">Weather API Not Connected</p>
                <p className="text-sm text-amber-700 mt-1">
                  To show live weather and automated alerts, you need an API key from OpenWeatherMap or the Sierra Leone Meteorological Department.
                </p>
                <button onClick={() => setShowSetup(!showSetup)} className="text-sm text-amber-800 underline mt-2">
                  {showSetup ? 'Hide setup instructions' : 'How to connect'}
                </button>
              </div>
            </div>

            {showSetup && (
              <div className="mt-4 bg-white rounded-lg p-4 text-sm space-y-2">
                <p className="font-medium text-gray-900">Setup Steps:</p>
                <ol className="list-decimal list-inside space-y-1 text-gray-600">
                  <li>Go to <a href="https://openweathermap.org/api" target="_blank" className="text-blue-600 underline">openweathermap.org</a> and create a free account</li>
                  <li>Copy your API key</li>
                  <li>Add it to Vercel Environment Variables as <code className="bg-gray-100 px-1 rounded">NEXT_PUBLIC_WEATHER_API_KEY</code></li>
                  <li>For SMS alerts, sign up at <a href="https://twilio.com" target="_blank" className="text-blue-600 underline">Twilio</a> for farmer notifications</li>
                </ol>
              </div>
            )}
          </div>
        </div>

        {/* Planting Calendar */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900">📅 Rice Planting Calendar</h2>
            <p className="text-sm text-gray-500">Best practices for Sierra Leone</p>
          </div>
          <div className="divide-y divide-gray-50">
            {PLANTING_CALENDAR.map((item, idx) => (
              <div key={idx} className="px-6 py-3 flex items-center gap-4 hover:bg-gray-50">
                <div className="w-20 font-medium text-gray-900">{item.month}</div>
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-900">{item.activity}</div>
                  <div className="text-xs text-gray-500">{item.condition}</div>
                </div>
                <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">{item.crop}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Pest Alerts */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900">🐛 Common Pest & Disease Alerts</h2>
            <p className="text-sm text-gray-500">When to watch out and what to do</p>
          </div>
          <div className="divide-y divide-gray-50">
            {PEST_ALERTS.map((alert, idx) => (
              <div key={idx} className="px-6 py-4 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-900">{alert.pest}</span>
                  <span className="text-xs text-gray-500">{alert.season}</span>
                </div>
                <div className="mt-1 text-sm text-gray-600">
                  <span className="font-medium">Trigger:</span> {alert.trigger}
                </div>
                <div className="mt-1 text-sm text-green-700">
                  <span className="font-medium">Action:</span> {alert.action}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Notification Preferences */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">🔔 Notification Preferences</h2>
          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" className="w-5 h-5 text-green-600 rounded" defaultChecked />
              <span className="text-sm text-gray-700">Weather alerts (rain, drought warnings)</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" className="w-5 h-5 text-green-600 rounded" defaultChecked />
              <span className="text-sm text-gray-700">Pest & disease outbreak warnings</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" className="w-5 h-5 text-green-600 rounded" />
              <span className="text-sm text-gray-700">Best planting season reminders</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" className="w-5 h-5 text-green-600 rounded" defaultChecked />
              <span className="text-sm text-gray-700">Market price updates</span>
            </label>
          </div>
          <p className="text-xs text-gray-500 mt-4">
            💡 To activate SMS notifications, connect Twilio in the admin settings.
          </p>
        </div>
      </div>
    </div>
  );
}
