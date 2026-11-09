"use client";

// Update these with the real agent contact details
const AGENT_PHONE = "+232729878";
const AGENT_EMAIL = "lordmoturay@gmail.com";

export default function RegisterPage() {
  const phoneDigits = AGENT_PHONE.replace(/[^\d]/g, "");

  return (
    <div className="max-w-lg mx-auto">
      <div className="bg-white rounded-xl shadow p-8 text-center">
        <div className="text-5xl mb-3">🌾</div>
        <h2 className="text-3xl font-bold text-gray-800">Farmer Registration</h2>
        <p className="text-gray-500 mt-3">
          To keep every account verified, farmers are registered by an AgriVault agent.
          Visit your nearest agent or contact us, and we will register you.
        </p>

        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 mt-6 text-left">
          <p className="text-sm font-semibold text-emerald-800 mb-2">Please bring with you:</p>
          <ul className="text-sm text-gray-700 space-y-1 list-disc list-inside">
            <li>Your National ID card</li>
            <li>Your phone number</li>
            <li>Your village, chiefdom and district</li>
          </ul>
        </div>

        <div className="mt-6 space-y-3">
          <a
            href={`tel:+${phoneDigits}`}
            className="block w-full bg-emerald-600 text-white font-semibold py-3 rounded-lg hover:bg-emerald-700 transition"
          >
            📞 Call {AGENT_PHONE}
          </a>
          <a
            href={`https://wa.me/${phoneDigits}`}
            className="block w-full bg-white border border-emerald-600 text-emerald-700 font-semibold py-3 rounded-lg hover:bg-emerald-50 transition"
          >
            💬 WhatsApp us
          </a>
          <a
            href={`mailto:${AGENT_EMAIL}`}
            className="block w-full bg-white border border-gray-300 text-gray-700 font-semibold py-3 rounded-lg hover:bg-gray-50 transition"
          >
            ✉️ {AGENT_EMAIL}
          </a>
        </div>

        <p className="text-sm text-gray-500 mt-6">
          Already registered?{" "}
          <a href="/farmer/login" className="text-emerald-600 font-medium">
            Sign in
          </a>
        </p>
      </div>
    </div>
  );
}
