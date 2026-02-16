function PrivacyPolicy() {
  return (
    <section className="space-y-5">
      <div className="ui-panel bg-[linear-gradient(150deg,#ffffff_0%,#edf8f5_100%)] p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
          Legal
        </p>
        <h1 className="mt-1 text-3xl font-semibold text-slate-900">Privacy Policy</h1>
        <p className="mt-2 text-sm text-slate-600">
          We respect your privacy. This page explains what data we collect and how we use it.
        </p>
      </div>

      <div className="ui-panel space-y-5 p-6 text-sm leading-6 text-slate-700">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">1. Information We Collect</h2>
          <p className="mt-1">
            We may collect your name, email, phone number, shipping address, and order details to
            process purchases and provide support.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-slate-900">2. How We Use Your Data</h2>
          <p className="mt-1">
            Your data is used for order processing, delivery updates, account management, and
            improving user experience across our platform.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-slate-900">3. Data Sharing</h2>
          <p className="mt-1">
            We do not sell your personal data. Limited data may be shared with payment, logistics,
            or infrastructure partners strictly to fulfill services.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-slate-900">4. Data Security</h2>
          <p className="mt-1">
            We use technical and operational safeguards to protect personal information. No online
            system is fully risk-free, but we continuously improve security practices.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-slate-900">5. Your Rights</h2>
          <p className="mt-1">
            You can request updates or deletion of account details by contacting support at
            hello@shopper.com.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
          Last updated: February 13, 2026
        </div>
      </div>
    </section>
  );
}

export default PrivacyPolicy;
