import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';
import { useAppTheme } from '../hooks/useAppTheme';

const translations = {
  English: {
    eyebrow: 'Academic & Engineering Platform · Ghana',
    heroTitle: (
      <>
        Learn better in <span className="underline decoration-zinc-300 dark:decoration-zinc-700 underline-offset-4">English</span> and Ghanaian languages.
      </>
    ),
    heroSub:
      'SukuuPath GH pairs academic translation, structured study tools, and an English–Twi code-switching Python IDE so university students can reason through technical material without language friction.',
    getStarted: 'Get Started',
    signIn: 'Sign In',
    featureHeading: 'Built for Ghanaian university coursework.',
    featureSub:
      'Focused academic tooling across translation, concept simplification, exam preparation, and software engineering practice.',
    feature1Title: 'Code-Switching IDE',
    feature1Desc:
      'Write and test Python in the browser while debugging naturally in English, Twi, or fluid English–Twi code-switching.',
    feature2Title: 'Academic Translation',
    feature2Desc:
      'Translate lecture notes and technical definitions accurately between English, Twi, Ewe, Ga, and Fante.',
    feature3Title: 'Concept Simplifier',
    feature3Desc:
      'Break down dense textbook passages into clear, structured explanations without losing technical precision.',
    feature4Title: 'Practice Quizzes & Notes',
    feature4Desc:
      'Generate MCQs, short-answer drills, and revision summaries directly from your uploaded course documents.',
    trustedBy: 'Used by students across',
  },
  Twi: {
    eyebrow: 'Adesua ne Mfididwuma Platform · Ghana',
    heroTitle: (
      <>
        Sua adeɛ yie wɔ <span className="underline decoration-zinc-300 dark:decoration-zinc-700 underline-offset-4">Borɔfo</span> ne Ghana kasa ahorow mu.
      </>
    ),
    heroSub:
      'SukuuPath GH ka kasa nkyerɛaseɛ, adesua nnwinnadeɛ, ne Python Code Lab a ɛte Borɔfo ne Twi code-switching ase bom ma suapɔn asukuufoɔ.',
    getStarted: 'Hyɛ Aseɛ',
    signIn: 'Kɔ Mu',
    featureHeading: 'Wɔahyehyɛ ama Ghana suapɔn adesua.',
    featureSub:
      'Adesua nnwinnadeɛ a ɛboa kasa nkyerɛaseɛ, nsɛm a emu yɛ den nkyerɛkyerɛmu, nsɔhwɛ ahoboa, ne kɔmputa so dwumadi.',
    feature1Title: 'Code-Switching IDE',
    feature1Desc:
      'Twerɛ na sɔ Python code hwɛ wɔ browser mu bere a wode Borɔfo ne Twi bɔ nkɔmmɔ siesie mfomsoɔ.',
    feature2Title: 'Adesua Nkyerɛaseɛ',
    feature2Desc:
      'Kyerɛ adesua krataa ne nsɛmfua ase pɛpɛɛpɛ wɔ Borɔfo, Twi, Ewe, Ga, ne Fante mu.',
    feature3Title: 'Ma Nsɛmfua Nyɛ Mmerɛ',
    feature3Desc:
      'Kyerɛkyerɛ adesua mu nsɛm a emu yɛ den mu ma no mu nna hɔ yie.',
    feature4Title: 'Sɔ Wo Ho Hwɛ & Notes',
    feature4Desc:
      'Yɛ nsɔhwɛ nsɛmmisa ne adesua nsɛm tiawa firi wo krataa a wode aba no mu.',
    trustedBy: 'Asukuufoɔ a wɔde di dwuma wɔ',
  },
  Ewe: {
    eyebrow: 'Nusɔsrɔ̃ kple Mɔ̃ɖaŋu Platform · Ghana',
    heroTitle: (
      <>
        Srɔ̃ nu nyuie le <span className="underline decoration-zinc-300 dark:decoration-zinc-700 underline-offset-4">Eŋlisigbe</span> kple Ghana gbewo me.
      </>
    ),
    heroSub:
      'SukuuPath GH tsɔ gbegɔmeɖeɖe, nusɔsrɔ̃ ƒe dɔwɔnuwo, kple Python Code Lab kpe ɖe enu na yunivɛsiti sukuviwo.',
    getStarted: 'Dze Egɔme',
    signIn: 'Ge Ðe Eme',
    featureHeading: 'Wotu na Ghana yunivɛsiti nusɔsrɔ̃.',
    featureSub:
      'Nusɔsrɔ̃ ƒe dɔwɔnu siwo kpena ɖe gbegɔmeɖeɖe, nya sesẽwo ɖeɖe, dodokpɔ dzadzraɖo, kple coding ŋu.',
    feature1Title: 'Code-Switching IDE',
    feature1Desc:
      'Ŋlɔ eye nàdo Python code kpɔ le browser me esime nèle gbe sia gbe zãm tsɔ le kuxiwo gbɔ kpɔm.',
    feature2Title: 'Nusɔsrɔ̃ Gbegɔmeɖeɖe',
    feature2Desc:
      'Ðe agbalẽwo kple nusɔsrɔ̃ ƒe nyawo gɔme le Eŋlisigbe, Twi, Ewe, Ga, kple Fante me.',
    feature3Title: 'Na Nyawo Nanya Se',
    feature3Desc:
      'Ðe nusɔsrɔ̃ ƒe nya sesẽwo me kɔtɛ be woase wo gɔme bɔbɔe.',
    feature4Title: 'Dodokpɔwo kple Notes',
    feature4Desc:
      'Wɔ dodokpɔ biabiawo kple nuxexlẽ kpuie tso wò agbalẽwo me.',
    trustedBy: 'Sukuviwo le ezãm le',
  },
  Ga: {
    eyebrow: 'Nikasemɔ kɛ Engineering Platform · Ghana',
    heroTitle: (
      <>
        Kasemɔ nɔ kpakpa yɛ <span className="underline decoration-zinc-300 dark:decoration-zinc-700 underline-offset-4">Bɔfo</span> kɛ Ghana wiemɔi amli.
      </>
    ),
    heroSub:
      'SukuuPath GH kɛ shishitsɔɔmɔ, nikasemɔ dɛŋdadei, kɛ Python Code Lab ekpe kɛ ye ebua skulbii yɛ Ghana.',
    getStarted: 'Jee Shishi',
    signIn: 'Bote Mli',
    featureHeading: 'Ato he gbɛjianɔ hã Ghana yunivɛsiti nikasemɔ.',
    featureSub:
      'Nikasemɔ dɛŋdadei kɛhã wiemɔ shishitsɔɔmɔ, nɔ ni mli wa mlitsɔɔmɔ, kɛ coding nikasemɔ.',
    feature1Title: 'Code-Switching IDE',
    feature1Desc:
      'Ŋmaa ni oka Python code okwɛ yɛ browser mli ni okɛ Bɔfo kɛ Twi atsu nii.',
    feature2Title: 'Wiemɔ Shishitsɔɔmɔ',
    feature2Desc:
      'Tsɔɔ nikasemɔ woji ashishi yɛ Bɔfo, Twi, Ewe, Ga, kɛ Fante mli.',
    feature3Title: 'Hã Wiemɔi Ayɛ Mlamla',
    feature3Desc:
      'Tsɔɔ nikasemɔ wiemɔi ni mli wa mli faŋŋ koni anu shishi oya.',
    feature4Title: 'Dodokpɔi kɛ Notes',
    feature4Desc:
      'Bɔ dodokpɔ sanebimɔi kɛ woji amli kukuji kɛjɛ onikasemɔ woji amli.',
    trustedBy: 'Skulbii kɛtsuɔ nii yɛ',
  },
  Fante: {
    eyebrow: 'Adzesua na Engineering Platform · Ghana',
    heroTitle: (
      <>
        Sua adze yie wɔ <span className="underline decoration-zinc-300 dark:decoration-zinc-700 underline-offset-4">Borɔfo</span> nna Ghana kasa hɔn mu.
      </>
    ),
    heroSub:
      'SukuuPath GH dze kasa nkyerɛase, adzesua ndwinnadze, na Python Code Lab abom dze aboa suapɔn asukuufo.',
    getStarted: 'Hyɛ Ase',
    signIn: 'Kɔ Mu',
    featureHeading: 'Wɔahyehyɛ ama Ghana suapɔn adzesua.',
    featureSub:
      'Adzesua ndwinnadze a ɔboa kasa nkyerɛase, nsɛm a emu yɛ dzen nkyerɛkyerɛmu, na coding.',
    feature1Title: 'Code-Switching IDE',
    feature1Desc:
      'Kyerɛw na sɔ Python code hwɛ wɔ browser mu ber a edze Borɔfo na Twi dzi dwuma.',
    feature2Title: 'Adzesua Nkyerɛase',
    feature2Desc:
      'Kyerɛ adzesua nwoma na nsɛmfua ase wɔ Borɔfo, Twi, Ewe, Ga, na Fante mu.',
    feature3Title: 'Ma Nsɛmfua Nyɛ Mberɛw',
    feature3Desc:
      'Kyerɛkyerɛ nsɛm a emu yɛ dzen mu ma no mu nda hɔ yie.',
    feature4Title: 'Sɔ Wo Ho Hwɛ & Notes',
    feature4Desc:
      'Yɛ nsɔhwɛ nsɛmbisa na adzesua nsɛm tsiawa fi wo nwoma mu.',
    trustedBy: 'Asukuufo a wɔdze dzi dwuma wɔ',
  },
};

const SplashWelcome = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useAppTheme();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [currentLang, setCurrentLang] = useState('English');

  const availableLangs = ['English', 'Twi', 'Ewe', 'Ga', 'Fante'];
  const t = translations[currentLang];

  const scrollTo = (id) => {
    setIsMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0B0F17] text-zinc-900 dark:text-zinc-100 font-body antialiased transition-colors duration-200">
      {/* Top Navigation */}
      <header className="sticky top-0 z-50 h-14 border-b border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-[#0F1521]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between">
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 focus:outline-none"
          >
            <div className="w-7 h-7 rounded-md bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center font-mono font-bold text-xs tracking-tighter">
              SP
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[15px] font-headline font-bold tracking-tight text-zinc-900 dark:text-white">
                SukuuPath
              </span>
              <span className="text-[11px] font-mono font-medium text-zinc-500 dark:text-zinc-400">GH</span>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium text-zinc-600 dark:text-zinc-400">
            <button onClick={() => scrollTo('features')} className="hover:text-zinc-900 dark:hover:text-white transition-colors">
              Features
            </button>
            <button onClick={() => navigate('/code-lab')} className="hover:text-zinc-900 dark:hover:text-white transition-colors">
              Code Lab
            </button>
            <button onClick={() => scrollTo('partners')} className="hover:text-zinc-900 dark:hover:text-white transition-colors">
              Universities
            </button>
            <button onClick={() => scrollTo('about')} className="hover:text-zinc-900 dark:hover:text-white transition-colors">
              About
            </button>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <ThemeToggle theme={theme} onToggle={toggleTheme} compact />
            <button
              onClick={() => navigate('/login')}
              className="h-8 px-3 rounded-md text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              {t.signIn}
            </button>
            <button
              onClick={() => navigate('/onboarding')}
              className="h-8 px-3.5 rounded-md bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-xs font-semibold transition-colors"
            >
              {t.getStarted}
            </button>
          </div>

          <div className="flex md:hidden items-center gap-2">
            <ThemeToggle theme={theme} onToggle={toggleTheme} compact />
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="p-1.5 rounded-md text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              aria-label="Open menu"
            >
              <span className="material-symbols-outlined text-[22px]">menu</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-[100] md:hidden">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => setIsMobileMenuOpen(false)} />
          <div className="absolute top-0 right-0 w-72 h-full bg-white dark:bg-[#0F1521] border-l border-zinc-200 dark:border-zinc-800 p-5 flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
              <span className="font-headline font-bold text-sm text-zinc-900 dark:text-white">SukuuPath GH</span>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-1 text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <nav className="py-5 flex flex-col gap-2 text-sm font-medium">
              <button onClick={() => scrollTo('features')} className="text-left px-2.5 py-2 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800">
                Features
              </button>
              <button onClick={() => { setIsMobileMenuOpen(false); navigate('/code-lab'); }} className="text-left px-2.5 py-2 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800">
                Code Lab IDE
              </button>
              <button onClick={() => scrollTo('partners')} className="text-left px-2.5 py-2 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800">
                Universities
              </button>
              <button onClick={() => scrollTo('about')} className="text-left px-2.5 py-2 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800">
                About
              </button>
            </nav>
            <div className="mt-auto space-y-2 pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <button
                onClick={() => { setIsMobileMenuOpen(false); navigate('/login'); }}
                className="w-full h-10 rounded-md border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200"
              >
                {t.signIn}
              </button>
              <button
                onClick={() => { setIsMobileMenuOpen(false); navigate('/onboarding'); }}
                className="w-full h-10 rounded-md bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold"
              >
                {t.getStarted}
              </button>
            </div>
          </div>
        </div>
      )}

      <main>
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-20 lg:pt-20 lg:pb-24">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left Column */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0F1521] text-[11px] font-mono text-zinc-600 dark:text-zinc-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>{t.eyebrow}</span>
              </div>

              <h1 className="font-headline text-4xl sm:text-5xl font-extrabold tracking-tight text-zinc-900 dark:text-white leading-[1.1]">
                {t.heroTitle}
              </h1>

              <p className="text-[15px] sm:text-base text-zinc-600 dark:text-zinc-400 max-w-xl leading-relaxed">
                {t.heroSub}
              </p>

              {/* Segmented Language Switcher */}
              <div className="pt-1">
                <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0F1521]">
                  {availableLangs.map((lang) => {
                    const active = currentLang === lang;
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setCurrentLang(lang)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          active
                            ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 font-semibold'
                            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                        }`}
                      >
                        {lang}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Primary CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onClick={() => navigate('/onboarding')}
                  className="h-11 px-6 rounded-md bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 font-semibold text-sm inline-flex items-center gap-2 transition-colors"
                >
                  <span>{t.getStarted}</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>
                <button
                  onClick={() => navigate('/login')}
                  className="h-11 px-5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0F1521] hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-medium text-sm transition-colors"
                >
                  {t.signIn}
                </button>
              </div>
            </div>

            {/* Right Column: Clean Interactive-Style Product Preview */}
            <div className="lg:col-span-6">
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0F1521] shadow-sm overflow-hidden">
                {/* Window Chrome */}
                <div className="h-9 px-3.5 border-b border-zinc-200 dark:border-zinc-800 bg-[#FAFAFA] dark:bg-[#131A28] flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-mono text-zinc-600 dark:text-zinc-400">
                    <span className="w-2 h-2 rounded-full bg-sky-500" />
                    <span>main.py</span>
                    <span className="text-zinc-300 dark:text-zinc-700">|</span>
                    <span className="text-[11px]">SukuuPath Code Lab</span>
                  </div>
                  <span className="px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-mono text-[10px] font-medium">
                    EN ↔ TWI
                  </span>
                </div>

                {/* Code Snippet */}
                <div className="p-4 bg-[#0D1117] text-zinc-200 font-mono text-xs leading-relaxed border-b border-zinc-200 dark:border-zinc-800 overflow-x-auto">
                  <div>
                    <span className="text-zinc-500 select-none mr-3">1</span>
                    <span className="text-sky-400">def</span> <span className="text-amber-300">analyze_grades</span>(scores, pass_mark=<span className="text-emerald-300">50</span>):
                  </div>
                  <div>
                    <span className="text-zinc-500 select-none mr-3">2</span>
                    {'    '}<span className="text-sky-400">for</span> i <span className="text-sky-400">in</span> <span className="text-amber-300">range</span>(<span className="text-amber-300">len</span>(scores) - <span className="text-emerald-300">1</span>):
                    <span className="text-red-400 ml-2"># off-by-one</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 select-none mr-3">3</span>
                    {'        '}<span className="text-sky-400">if</span> scores[i] {'>'} pass_mark: passed += <span className="text-emerald-300">1</span>
                  </div>
                </div>

                {/* Code-Switching Tutor Exchange */}
                <div className="p-4 space-y-3 text-xs">
                  <div className="flex justify-end">
                    <div className="max-w-[85%] rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 px-3 py-2 leading-relaxed">
                      Adɛn nti na me <code className="font-mono opacity-80">for</code> loop no gya last score no wɔ <code className="font-mono opacity-80">scores</code> list no mu?
                    </div>
                  </div>
                  <div className="flex justify-start">
                    <div className="max-w-[90%] rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FAFAFA] dark:bg-[#141B29] text-zinc-700 dark:text-zinc-300 px-3 py-2.5 leading-relaxed">
                      Hwɛ line 2: <code className="font-mono text-zinc-900 dark:text-white bg-zinc-200/70 dark:bg-zinc-800 px-1 rounded">range(len(scores) - 1)</code> bɛgya last index no wɔ akyi. Sesa no yɛ <code className="font-mono text-zinc-900 dark:text-white bg-zinc-200/70 dark:bg-zinc-800 px-1 rounded">range(len(scores))</code>, na sesa <code className="font-mono text-zinc-900 dark:text-white bg-zinc-200/70 dark:bg-zinc-800 px-1 rounded">{'>'}</code> kɔ <code className="font-mono text-zinc-900 dark:text-white bg-zinc-200/70 dark:bg-zinc-800 px-1 rounded">{'>='}</code>.
                    </div>
                  </div>
                </div>

                {/* Footer Strip */}
                <div className="px-4 py-2.5 border-t border-zinc-200 dark:border-zinc-800 bg-[#FAFAFA] dark:bg-[#131A28] flex items-center justify-between text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                  <span>Pyodide Python 3.12 · 4/4 tests</span>
                  <button
                    onClick={() => navigate('/code-lab')}
                    className="text-zinc-900 dark:text-white font-semibold hover:underline"
                  >
                    Open Code Lab →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0F1521] py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-12">
              <h2 className="font-headline text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
                {t.featureHeading}
              </h2>
              <p className="mt-3 text-[15px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {t.featureSub}
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { icon: 'terminal', title: t.feature1Title, desc: t.feature1Desc },
                { icon: 'translate', title: t.feature2Title, desc: t.feature2Desc },
                { icon: 'short_text', title: t.feature3Title, desc: t.feature3Desc },
                { icon: 'quiz', title: t.feature4Title, desc: t.feature4Desc },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FAFAFA] dark:bg-[#0B0F17] p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="w-9 h-9 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0F1521] flex items-center justify-center text-zinc-800 dark:text-zinc-200 mb-4">
                      <span className="material-symbols-outlined text-[19px]">{item.icon}</span>
                    </div>
                    <h3 className="font-headline font-bold text-[15px] text-zinc-900 dark:text-white mb-2">
                      {item.title}
                    </h3>
                    <p className="text-[13px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* University Trust Strip */}
        <section id="partners" className="border-t border-zinc-200 dark:border-zinc-800 py-12">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col items-center gap-6">
            <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-zinc-500 dark:text-zinc-400">
              {t.trustedBy}
            </span>
            <div className="flex flex-wrap justify-center gap-x-10 gap-y-3 text-sm font-headline font-bold tracking-wider text-zinc-400 dark:text-zinc-500">
              <span>UENR</span>
              <span>LEGON</span>
              <span>KNUST</span>
              <span>UCC</span>
              <span>UPSA</span>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer id="about" className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0F1521]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center font-mono font-bold text-[10px]">
              SP
            </div>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              © 2026 SukuuPath GH · Academic Intelligence & Linguistic Justice for Ghana
            </span>
          </div>

          <div className="flex items-center gap-6 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <button onClick={() => navigate('/ide-research')} className="hover:text-zinc-900 dark:hover:text-white transition-colors">
              Research Telemetry
            </button>
            <button onClick={() => alert('Privacy policy is maintained by the SukuuPath GH team.')} className="hover:text-zinc-900 dark:hover:text-white transition-colors">
              Privacy
            </button>
            <button onClick={() => alert('Contact: Jephthah Lanor & Nicholas Baffoe (UENR)')} className="hover:text-zinc-900 dark:hover:text-white transition-colors">
              Contact
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default SplashWelcome;
