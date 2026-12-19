export default function Footer() {
  return (
    <footer className="mt-8 border-t border-white/15 pt-8 text-frost-200">
      <p className="text-xl font-semibold text-frost-50">Not medical advice. Contact your care team.</p>
      <p className="mt-3">
        Privacy: your side effects and plan are saved only in this browser, never on a server. The only
        requests we make are to Open-Meteo for weather and city search, with a place&apos;s coordinates and
        no personal details. The one thing that leaves your device is a caregiver link, if you choose to
        share one: it carries only the status, checklist wording and a time, and we do not store it.
      </p>
    </footer>
  );
}
