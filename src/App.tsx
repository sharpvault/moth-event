import React, { useState } from 'react';
import { ArrowUpRight, Check, Volume2, VolumeX } from 'lucide-react';
import { MothScene } from './components/MothScene';
import { PosterField } from './components/PosterField';
import { ComingSoon } from './components/ComingSoon';

export function App() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [ambientHum, setAmbientHum] = useState(false);

  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || sending) return;
    setSubmitted(false);
    setError('');

    // Set VITE_FORM_ENDPOINT in a .env file (e.g. a Formspree form URL)
    const endpoint = import.meta.env.VITE_FORM_ENDPOINT;
    if (!endpoint) {
      setError('SIGNUPS ARE NOT OPEN YET.');
      return;
    }

    setSending(true);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setSubmitted(true);
      setEmail('');
    } catch {
      setError('SIGNAL FAILED. PLEASE TRY AGAIN.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-[#F2F0EB] relative">
      {/* Subtle analog grain */}
      <div className="grain-layer" />

      {/* Top Navigation */}
      <header className="fixed top-0 inset-x-0 z-40 border-b border-[#F2F0EB]/15 bg-[#050505]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <a href="#" className="flex items-center gap-3 group whitespace-nowrap">
            <img
              src={`${import.meta.env.BASE_URL}logo.svg`}
              alt="Moth Live — Moth Collective"
              className="h-11 w-auto opacity-95 group-hover:opacity-100 transition-opacity"
            />
          </a>

          <nav className="hidden md:flex items-center gap-8 font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#8E8B84]">
            <a href="#field" className="hover:text-[#F2F0EB] transition-colors">
              00 / Field
            </a>
            <a href="#ethos" className="hover:text-[#F2F0EB] transition-colors">
              01 / Ethos
            </a>
            <a href="#transmission" className="hover:text-[#F2F0EB] transition-colors">
              02 / Transmission 001
            </a>
            <a href="#protocol" className="hover:text-[#F2F0EB] transition-colors">
              03 / Door Protocol
            </a>
            <a href="#access" className="hover:text-[#F2F0EB] transition-colors">
              04 / Access
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setAmbientHum((prev) => !prev)}
              aria-label="Toggle frequency indicator"
              className="hidden sm:flex border border-[#F2F0EB]/15 px-3 py-1.5 font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#8E8B84] hover:text-[#F2F0EB] hover:border-[#F2F0EB]/40 transition-colors items-center gap-2"
            >
              {ambientHum ? (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-[#E59A24]" />
                  <span className="text-[#F2F0EB]">60HZ ACTIVE</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5" />
                  <span>SIGNAL MUTED</span>
                </>
              )}
            </button>

            <a
              href="#access"
              className="whitespace-nowrap border border-[#F2F0EB]/25 px-3.5 py-1.5 font-mono-tech text-[11px] uppercase tracking-[0.2em] hover:bg-[#F2F0EB] hover:text-[#050505] transition-colors"
            >
              Request Entry
            </a>
          </div>
        </div>
      </header>

      {/* Coming soon: swarm of moths drawn to the light */}
      <ComingSoon />

      {/* Hero + Interactive R3F Stage */}
      <section className="relative pt-24 pb-12 px-5 sm:px-8 max-w-7xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F2F0EB]/15 pb-3.5 font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#8E8B84]">
          <div className="flex items-center gap-2.5">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#E59A24]" />
            <span>TRANSMISSION // 001 PENDING</span>
          </div>
          <div>HIP-HOP // ELECTRONIC</div>
          <div>DEBUT // DEC 2026</div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-10 lg:py-14">
          <div className="lg:col-span-6 space-y-6">
            <p className="font-mono-tech text-xs uppercase tracking-[0.25em] text-[#8E8B84]">
              SOUND, SPACE &amp; NOCTURNAL CURATION
            </p>

            <h1 className="text-5xl sm:text-7xl xl:text-[5.5rem] font-medium uppercase tracking-[-0.04em] leading-[0.9]">
              MOTH
              <br />
              COLLECTIVE
            </h1>

            <p className="text-lg sm:text-xl font-light text-[#F2F0EB]/85 max-w-xl leading-relaxed">
              Drawn to the sound.{' '}
              <span className="font-editorial italic text-[#E59A24] text-2xl sm:text-3xl">
                One light in the dark
              </span>
              —engineered for heavy low-end, architectural rooms, and zero spectators.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <a
                href="#access"
                className="inline-flex items-center gap-2 bg-[#F2F0EB] text-[#050505] font-mono-tech text-xs font-bold uppercase tracking-[0.2em] px-6 py-3.5 hover:bg-[#E59A24] transition-colors"
              >
                <span>Join Dispatch</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
              <a
                href="#ethos"
                className="inline-flex items-center gap-2 border border-[#F2F0EB]/20 text-[#F2F0EB] font-mono-tech text-xs uppercase tracking-[0.2em] px-6 py-3.5 hover:border-[#F2F0EB]/60 transition-colors"
              >
                <span>Read Manifesto</span>
              </a>
            </div>

            <div className="pt-4 border-t border-[#F2F0EB]/10 font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#8E8B84] flex flex-wrap gap-x-6 gap-y-2">
              <span>BUILT FOR THE NIGHT.</span>
              <span>INVISIBLE BY DAY.</span>
              <span className="text-[#F2F0EB]">NO PHONE SCREENS</span>
            </div>
          </div>

          {/* 3D R3F Viewport */}
          <div className="lg:col-span-6">
            <div className="relative h-[420px] sm:h-[520px] w-full border border-[#F2F0EB]/15 bg-[#0C0C0C] overflow-hidden">
              <div className="absolute top-3.5 left-3.5 z-10 font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#8E8B84]">
                FIELD // 3D TUNGSTEN STUDY
              </div>
              <div className="absolute bottom-3.5 right-3.5 z-10 font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#8E8B84]">
                MOVE POINTER TO STEER
              </div>
              <MothScene />
            </div>
          </div>
        </div>
      </section>

      {/* Interactive poster field */}
      <PosterField />

      {/* 01 / Ethos */}
      <section
        id="ethos"
        className="border-t border-[#F2F0EB]/15 py-24 px-5 sm:px-8 max-w-7xl mx-auto"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-4">
            <span className="font-mono-tech text-xs uppercase tracking-[0.22em] text-[#E59A24]">
              01 // BRAND ETHOS
            </span>
            <h2 className="mt-3 text-3xl sm:text-5xl font-medium uppercase tracking-[-0.03em] leading-[0.98]">
              Anti-Hype.
              <br />
              Pure Gravity.
            </h2>
          </div>

          <div className="lg:col-span-8 space-y-8">
            <p className="text-lg text-[#F2F0EB]/85 font-light leading-relaxed">
              A moth does not chase daylight or crowd noise; it moves instinctively toward a single
              source of warmth and frequency in pitch darkness.{' '}
              <strong className="font-medium text-[#F2F0EB]">MT // C</strong> treats every
              gathering as a controlled environment—unhurried, intentional, and acoustically heavy.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 border-t border-l border-[#F2F0EB]/15">
              <div className="p-6 border-r border-b border-[#F2F0EB]/15 bg-[#0C0C0C]/60">
                <span className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#8E8B84]">
                  01 / ACOUSTICS
                </span>
                <h3 className="mt-3 text-lg font-medium uppercase tracking-tight">
                  Sub-Bass First
                </h3>
                <p className="mt-2 text-sm text-[#8E8B84] leading-relaxed">
                  Curated Hip-Hop and Electronic selections built for tactile room pressure rather than
                  background chatter.
                </p>
              </div>

              <div className="p-6 border-r border-b border-[#F2F0EB]/15 bg-[#0C0C0C]/60">
                <span className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#8E8B84]">
                  02 / SPATIAL
                </span>
                <h3 className="mt-3 text-lg font-medium uppercase tracking-tight">
                  360° Proximity
                </h3>
                <p className="mt-2 text-sm text-[#8E8B84] leading-relaxed">
                  No elevated ego stages or roped-off bottle sections. The sound sits at the center of
                  the room.
                </p>
              </div>

              <div className="p-6 border-r border-b border-[#F2F0EB]/15 bg-[#0C0C0C]/60">
                <span className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#8E8B84]">
                  03 / PRESENCE
                </span>
                <h3 className="mt-3 text-lg font-medium uppercase tracking-tight">
                  No Phone Screens
                </h3>
                <p className="mt-2 text-sm text-[#8E8B84] leading-relaxed">
                  What happens inside stays inside. No flash photography, no endless vertical
                  recording—just the room.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 02 / Transmission 001 */}
      <section
        id="transmission"
        className="border-t border-[#F2F0EB]/15 py-24 px-5 sm:px-8 max-w-7xl mx-auto"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <span className="font-mono-tech text-xs uppercase tracking-[0.22em] text-[#E59A24]">
              02 // DEBUT ROLLOUT
            </span>
            <h2 className="mt-3 text-3xl sm:text-5xl font-medium uppercase tracking-[-0.03em]">
              Transmission 001
            </h2>
          </div>
          <p className="font-mono-tech text-xs uppercase tracking-[0.2em] text-[#8E8B84]">
            FIRST EDITION // DECEMBER 2026
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 border border-[#F2F0EB]/15 bg-[#0C0C0C] divide-y md:divide-y-0 md:divide-x divide-[#F2F0EB]/15">
          <div className="p-7 sm:p-9 space-y-6">
            <div>
              <div className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#8E8B84]">
                WINDOW
              </div>
              <div className="mt-1.5 text-lg font-medium uppercase">
                December 2026 // After Dark
              </div>
            </div>
            <div>
              <div className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#8E8B84]">
                FREQUENCY
              </div>
              <div className="mt-1.5 text-base text-[#F2F0EB]/90">
                Hip-Hop, heavy electronic, late-night bass &amp; curated selectors
              </div>
            </div>
          </div>

          <div className="p-7 sm:p-9 space-y-6">
            <div>
              <div className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#8E8B84]">
                LOCATION
              </div>
              <div className="mt-1.5 font-mono-tech text-sm text-[#8E8B84]">
                Disclosed solely to confirmed list holders prior to doors
              </div>
            </div>
            <div>
              <div className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#8E8B84]">
                ATTIRE
              </div>
              <div className="mt-1.5 text-base text-[#F2F0EB]/90">
                Monochrome, dark tailoring, architectural silhouettes, movement-ready
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 03 / Door Protocol */}
      <section
        id="protocol"
        className="border-t border-[#F2F0EB]/15 py-24 px-5 sm:px-8 max-w-7xl mx-auto"
      >
        <div className="max-w-2xl mb-12">
          <span className="font-mono-tech text-xs uppercase tracking-[0.22em] text-[#E59A24]">
            03 // DOOR PROTOCOL
          </span>
          <h2 className="mt-3 text-3xl sm:text-5xl font-medium uppercase tracking-[-0.03em]">
            Don&apos;t Kill The Glow.
          </h2>
          <p className="mt-4 text-[#8E8B84] text-base leading-relaxed">
            Reverse psychology starts at the threshold. If you are coming to perform for a camera or
            stand on the edges watching, sit this one out.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            {
              rule: 'RULE // 01',
              title: 'Screens Stay Down',
              desc: 'Bright screens ruin low-light rooms and pull people out of the moment. Keep your lens away from the floor and the booth.',
            },
            {
              rule: 'RULE // 02',
              title: 'Capacity Is Final',
              desc: 'Once the room reaches its intended density, entry closes. Being on a list is a request—confirmation is final.',
            },
            {
              rule: 'RULE // 03',
              title: 'Respect The Space & Crowd',
              desc: 'Zero tolerance for creepiness, aggressive behavior, or ego. Move with awareness; leave space for the music and the room.',
            },
            {
              rule: 'RULE // 04',
              title: 'Probably Not For You',
              desc: "If you need bottle sparklers, bright club lights, or constant updates—this isn't built for you. If you feel the pull, you already know.",
            },
          ].map((item) => (
            <div
              key={item.rule}
              className="border border-[#F2F0EB]/15 p-7 bg-[#0C0C0C]/50"
            >
              <div className="font-mono-tech text-xs uppercase tracking-[0.2em] text-[#E59A24]">
                {item.rule}
              </div>
              <h3 className="mt-2 text-xl font-medium uppercase">{item.title}</h3>
              <p className="mt-2 text-sm text-[#8E8B84] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 04 / Access */}
      <section
        id="access"
        className="border-t border-[#F2F0EB]/15 py-24 px-5 sm:px-8 max-w-7xl mx-auto"
      >
        <div className="border border-[#F2F0EB]/15 bg-[#0C0C0C] p-8 sm:p-14">
          <div className="max-w-2xl">
            <span className="font-mono-tech text-xs uppercase tracking-[0.22em] text-[#E59A24]">
              04 // ACCESS &amp; DISPATCH
            </span>
            <h2 className="mt-3 text-3xl sm:text-5xl font-medium uppercase tracking-[-0.03em]">
              Enter The Frequency
            </h2>
            <p className="mt-4 text-[#8E8B84] text-sm sm:text-base leading-relaxed">
              Leave your email for <span className="text-[#F2F0EB]">TRANSMISSION // 001</span>{' '}
              dispatches, private RSVP windows, and location coordinates. No spam. Only signal.
            </p>

            <form onSubmit={handleSubmit} className="mt-8 flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="YOUR@EMAIL.COM"
                className="flex-1 bg-[#050505] border border-[#F2F0EB]/20 px-4 py-3.5 font-mono-tech text-xs tracking-[0.16em] text-[#F2F0EB] placeholder:text-[#8E8B84]/60 focus:outline-none focus:border-[#F2F0EB]"
              />
              <button
                type="submit"
                className="bg-[#F2F0EB] text-[#050505] font-mono-tech text-xs font-bold uppercase tracking-[0.2em] px-7 py-3.5 hover:bg-[#E59A24] transition-colors flex items-center justify-center gap-2"
              >
                <span>Join Dispatch</span>
              </button>
            </form>

            {error && (
              <div role="alert" className="mt-4 font-mono-tech text-xs text-[#E59A24]">
                {error}
              </div>
            )}

            {submitted && (
              <div className="mt-4 inline-flex items-center gap-2 font-mono-tech text-xs text-[#E59A24]">
                <Check className="w-4 h-4" />
                <span>SIGNAL LOGGED. YOU WILL BE CONTACTED WHEN TRANSMISSION // 001 OPENS.</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#F2F0EB]/15 py-10 px-5 sm:px-8 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#8E8B84]">
          <div className="flex items-center gap-4">
            <img
              src={`${import.meta.env.BASE_URL}logo.svg`}
              alt="Moth Live"
              className="h-20 w-auto"
            />
            <span>MOTH COLLECTIVE // MT // C</span>
          </div>
          <div className="flex items-center gap-6">
            <a
              href="https://www.instagram.com/moth.liive/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#F2F0EB] transition-colors"
            >
              @MOTH.LIIVE
            </a>
            <span>DEC 2026</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;