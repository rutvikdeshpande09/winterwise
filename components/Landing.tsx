const STEPS = [
  { n: "1", t: "Tell us your side effects", d: "Tick what applies, like numb fingers or a weak immune system. It stays on this device. No account." },
  { n: "2", t: "Pick where you are", d: "We read live weather for your place and the next week from Open-Meteo. No key, no tracking." },
  { n: "3", t: "Get your plan", d: "A GO, CAUTION or STAY IN status, a short checklist, the best hour to go out, and a link for a caregiver." },
];
const GAPS = [
  { t: "A weather app shows a number", d: "A temperature does not say what it means for numb feet or a low blood count." },
  { t: "Advice is one size fits all", d: "Winter tips online rarely change with your side effects or the hour of the day." },
  { t: "Caregivers are left guessing", d: "Family often wants to know if today is a good day to go out, without a phone call." },
];

const FACTS = [
  { t: "Numb hands and feet", d: "Cancer-care guidance says people with neuropathy should wear gloves and warm socks in winter and check feet and shoes for sores they may not feel.", src: "OncoLink, Peripheral Neuropathy", href: "https://www.oncolink.org/support/side-effects/neurological-side-effects/peripheral-neuropathy-nerve-damage/peripheral-neuropathy-nerve-damage" },
  { t: "A weakened immune system", d: "A temperature of 100.4°F (38.0°C) or higher during low blood counts needs a call to the care team right away, and crowds are worth avoiding.", src: "OncoLink, Neutropenic Fever", href: "https://www.oncolink.org/cancer-treatment/hospital-helpers/oncologic-emergencies/neutropenic-fever" },
  { t: "Falls", d: "The National Cancer Institute tells people with treatment nerve problems to take care to prevent falls and to wear shoes inside and out.", src: "NCI, Nerve Problems", href: "https://www.cancer.gov/about-cancer/treatment/side-effects/nerve-problems" },
];

/** First-visit story: the problem, how it works, and an honest note about the tips. Original copy. */
export default function Landing() {
  return (
    <div className="grid gap-12">
      <section className="rise glass brackets mx-auto w-full max-w-3xl p-6 text-center sm:p-12">
        <p className="font-mono text-base uppercase tracking-widest text-ice">Patient experience and support</p>
        <h1 className="mt-3 text-4xl font-semibold leading-tight sm:text-6xl">Is today a good day to go outside?</h1>
        <p className="mx-auto mt-5 max-w-2xl text-xl text-frost-100">
          WinterWise turns live weather into a winter safety plan for people in cancer treatment, shaped by the side effects they actually have.
        </p>
        <a href="#start" className="btn mt-8 inline-flex">Build my winter plan</a>
        <p className="mt-4 text-base text-frost-300">About one minute. Saved only in your browser.</p>
      </section>

      <section aria-labelledby="gap-h" className="glass mx-auto w-full max-w-5xl p-6 sm:p-10">
        <h2 id="gap-h" className="text-2xl font-semibold sm:text-3xl">The gap we are closing</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-3">
          {GAPS.map((g) => (
            <li key={g.t} className="rounded-2xl border border-white/15 bg-white/5 p-5">
              <h3 className="text-xl font-semibold">{g.t}</h3>
              <p className="mt-2 text-frost-200">{g.d}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="facts-h" className="glass mx-auto w-full max-w-5xl p-6 sm:p-10">
        <h2 id="facts-h" className="text-2xl font-semibold sm:text-3xl">What cancer-care guidance already says</h2>
        <p className="mt-2 text-frost-200">Winter makes these real. We link the pages so you can read them yourself.</p>
        <ul className="mt-6 grid gap-4 sm:grid-cols-3">
          {FACTS.map((f) => (
            <li key={f.t} className="rounded-2xl border border-white/15 bg-white/5 p-5">
              <h3 className="text-xl font-semibold">{f.t}</h3>
              <p className="mt-2 text-frost-200">{f.d}</p>
              <a className="mt-3 inline-block text-ice underline underline-offset-2" href={f.href} target="_blank" rel="noopener noreferrer">{f.src}</a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how-h" className="glass mx-auto w-full max-w-5xl p-6 sm:p-10">
        <h2 id="how-h" className="text-2xl font-semibold sm:text-3xl">How it works</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n} className="rounded-2xl border border-white/15 bg-white/5 p-5">
              <p className="font-display text-3xl font-semibold text-ice">{s.n}</p>
              <h3 className="mt-1 text-xl font-semibold">{s.t}</h3>
              <p className="mt-2 text-frost-200">{s.d}</p>
            </li>
          ))}
        </ol>
        <p className="mt-6 rounded-2xl border border-ice/40 bg-ice/10 p-4 text-frost-100">
          <span className="font-bold">Honest by design.</span> Tips link to the OncoLink page they came from when we have checked one. The rest are marked as still being reviewed. Bhavesh Adivi, CTO of CodeTheCure, looked over the wording and cut-offs. WinterWise has not been reviewed by a clinician and is not medical advice. Call your care team with any concern.
        </p>
      </section>
    </div>
  );
}
