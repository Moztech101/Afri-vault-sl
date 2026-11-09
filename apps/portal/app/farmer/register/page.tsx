"use client";

// Update these with the real agent contact details
const AGENT_PHONE = "+232 77 000 000";
const AGENT_EMAIL = "agent@agrivault.sl";

export default function FarmerRegisterPage() {
  const phoneDigits = AGENT_PHONE.replace(/[^\d]/g, "");

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 py-8 px-4">
      <div className="max-w-lg mx-auto bg-white rounded-2xl shadow-xl p-8 text-center">
        <div className="text-5xl mb-3">🌾</div>
        <h1 className="text-2xl font-bold text-gray-900">Farmer Registration</h1>
        <p className="text-gray-600 mt-3">
          To keep every farmer account safe and verified, registration is done by an AgriVault agent.
          Please visit your nearest agent or contact us.
        </p>

        <div className="bg-green-50 border border-green-200 rounded-xl p-5 mt-6 text-left">
          <p className="text-sm font-semibold text-green-800 mb-2">Please bring with you:</p>
          <ul className="text-sm text-gray-700 space-y-1 list-disc list-inside">
            <li>Your National ID card</li>
            <li>Your phone number</li>
            <li>Your village, chiefdom and district</li>
          </ul>
        </div>

        <div className="mt-6 space-y-3">
          <a
            href={`tel:+${phoneDigits}`}
            className="block w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition-colors"
          >
            📞 Call {AGENT_PHONE}
          </a>
          <a
            href={`https://wa.me/${phoneDigits}`}
            className="block w-full bg-white border border-green-600 text-green-700 font-semibold py-3 rounded-lg hover:bg-green-50 transition-colors"
          >
            💬 WhatsApp us
          </a>
          <a
            href={`mailto:${AGENT_EMAIL}`}
            className="block w-full bg-white border border-gray-300 text-gray-700 font-semibold py-3 rounded-lg hover:bg-gray-50 transition-colors"
          >
            ✉️ {AGENT_EMAIL}
          </a>
        </div>

        <p className="text-center text-sm text-gray-500 mt-6">
          Already registered?{" "}
          <a href="/farmer/login" className="text-green-600 font-medium">
            Sign in
          </a>
        </p>
        <p className="text-center text-sm mt-2">
          <a href="/" className="text-green-600 hover:underline">
            ← Back to Home
          </a>
        </p>
      </div>
    </div>
  );
}
