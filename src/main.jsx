import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  ArrowRight,
  Download,
  Check,
  ChevronDown,
  ShieldCheck,
  Shield,
  Power,
  SlidersHorizontal,
  Globe,
  Lock,
  Code2,
  Zap,
  Sun,
  Moon,
  X,
  Menu,
  ExternalLink,
  CheckCheck,
  EyeOff,
  Monitor,
  Smartphone,
  Plus,
  Minus,
} from "lucide-react";
import "./style.css";
function usePageMotion() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const elements = [
      ...document.querySelectorAll(
        ".section-heading, .feature-card, .center-heading, .steps article, .privacy-copy, .privacy-emblem, .faq-section > div, .final-cta",
      ),
    ];
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -35px 0px" },
    );
    elements.forEach((el, i) => {
      el.classList.add("reveal");
      el.style.setProperty(
        "--reveal-delay",
        `${el.classList.contains("feature-card") ? (i % 3) * 60 : 0}ms`,
      );
      observer.observe(el);
    });
    const activate = (e) => {
      const el = e.target.closest("button,a,summary");
      if (!el) return;
      el.getAnimations()
        .filter((a) => a.id === "press")
        .forEach((a) => a.cancel());
      const a = el.animate([{ scale: 1 }, { scale: 0.96 }, { scale: 1 }], {
        duration: 230,
        easing: "cubic-bezier(.2,.8,.2,1)",
      });
      a.id = "press";
    };
    document.addEventListener("click", activate);
    return () => {
      observer.disconnect();
      document.removeEventListener("click", activate);
    };
  }, []);
}
function Github({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 19c-4 1-4-2-6-2m12 5v-4c0-1 .2-2-.5-2.6 3.2-.4 6.5-1.6 6.5-6.4 0-1.4-.5-2.8-1.5-3.8.2-.6.6-2-.2-3.2 0 0-1.2-.4-4 1.4a14 14 0 0 0-6.6 0C5.9 1.6 4.7 2 4.7 2c-.8 1.2-.4 2.6-.2 3.2A5.5 5.5 0 0 0 3 9c0 4.8 3.3 6 6.5 6.4-.7.6-.6 1.6-.5 2.6v4" />
    </svg>
  );
}
const rootRepo = "https://github.com/sdlksdsf/AdBlocker";
const repo = rootRepo + "/tree/arena/a79b75b3-adblocker";
function Logo() {
  return (
    <a className="brand" href="#" aria-label="Hush home">
      <img src="/brand/hush-mark.png" alt="" />
      hush
    </a>
  );
}
function BrowserIcon({ name }) {
  return (
    <img
      className="browser-icon"
      src={`/brands/${name.toLowerCase()}.svg`}
      alt=""
      width="28"
      height="28"
    />
  );
}
function Demo() {
  const [on, setOn] = useState(true);
  const [track, setTrack] = useState(true);
  const [guard, setGuard] = useState(false);
  return (
    <div className={"demo " + (!on ? "paused" : "")}>
      <div className="demo-top">
        <span className="mini-brand">
          <img src="/brand/hush-mark.png" alt="" />
          hush
        </span>
        <span className="demo-label">LIVE DEMO</span>
        <SlidersHorizontal size={16} />
      </div>
      <div className="demo-site">
        <Globe size={14} /> theeveryday.example <span>⌄</span>
      </div>
      <div className="power-wrap">
        <button
          className="power"
          aria-label={on ? "Pause demo protection" : "Enable demo protection"}
          onClick={() => setOn(!on)}
        >
          <Power size={32} />
        </button>
      </div>
      <h3>{on ? "A quieter corner of the web." : "Take a little pause."}</h3>
      <div className="status">
        <i />
        {on ? "Protection is on" : "Protection is paused"}
      </div>
      <div className="demo-stats">
        <div>
          <strong>{on ? "24" : "0"}</strong>
          <span>Ad requests</span>
        </div>
        <div>
          <strong>{track ? "8" : "0"}</strong>
          <span>Tracker requests</span>
        </div>
      </div>
      <div className="demo-row">
        <span>
          <ShieldCheck size={16} />
          Block ads on this site
        </span>
        <button
          className={"switch " + (on ? "on" : "")}
          role="switch"
          aria-checked={on}
          aria-label="Demo ad blocking"
          onClick={() => setOn(!on)}
        />
      </div>
      <div className="demo-row">
        <span>
          <EyeOff size={16} />
          Block known trackers
        </span>
        <button
          className={"switch " + (track ? "on" : "")}
          role="switch"
          aria-checked={track}
          aria-label="Demo tracker blocking"
          onClick={() => setTrack(!track)}
        />
      </div>
      <div className="demo-row">
        <span>
          <Lock size={16} />
          Privacy Guard
        </span>
        <button
          className={"switch " + (guard ? "on" : "")}
          role="switch"
          aria-checked={guard}
          aria-label="Demo Privacy Guard"
          onClick={() => setGuard(!guard)}
        />
      </div>
      <div className="demo-foot">
        <Lock size={11} /> Your activity stays on your device.<span>v0.2</span>
      </div>
    </div>
  );
}
function App() {
  usePageMotion();
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("hush-theme") || "dark";
    } catch {
      return "dark";
    }
  });
  const [modal, setModal] = useState(null);
  const [browser, setBrowser] = useState("Chrome");
  const [mobile, setMobile] = useState(false);
  const dialog = useRef(null);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("hush-theme", theme);
    } catch {}
  }, [theme]);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  const closeModal = () => {
    if (
      !dialog.current ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setModal(null);
      return;
    }
    dialog.current.classList.add("closing");
    window.setTimeout(() => {
      setModal(null);
      dialog.current?.classList.remove("closing");
    }, 160);
  };
  const download = () => setModal("download");
  return (
    <>
      <div className="announcement">
        <span className="new-tag">HELLO, HUSH</span>
        <span>Hush 0.2 · More control. Less noise.</span>
        <a href="#how-it-works">
          Meet your new ad blocker <ArrowRight size={13} />
        </a>
      </div>
      <header className="nav-shell">
        <nav className="nav container">
          <Logo />
          <div className={"nav-links " + (mobile ? "open" : "")}>
            <a href="#features" onClick={() => setMobile(false)}>
              Features
            </a>
            <a href="#how-it-works" onClick={() => setMobile(false)}>
              How it works
            </a>
            <a href="#privacy" onClick={() => setMobile(false)}>
              Privacy
            </a>
            <a href={repo} target="_blank" rel="noreferrer">
              Open source <ArrowUpRight size={12} />
            </a>
          </div>
          <div className="nav-actions">
            <button
              className="theme-btn"
              aria-label="Toggle color theme"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button className="button small" onClick={download}>
              Get Hush <ArrowUpRight size={15} />
            </button>
            <button
              className="mobile-menu"
              aria-label="Toggle navigation"
              onClick={() => setMobile(!mobile)}
            >
              <Menu />
            </button>
          </div>
        </nav>
      </header>
      <main>
        <section className="hero container">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="green-dot" /> LESS NOISE. MORE SPACE.
            </div>
            <h1>
              The internet.
              <br />
              Without the
              <br />
              <span>interruptions.</span>
            </h1>
            <p>
              Keep the good stuff. Leave the ads behind.
              <br className="desktop" /> A free, open-source ad blocker that
              quietly
              <br className="desktop" /> puts you back in control.
            </p>
            <div className="hero-actions">
              <button className="button primary" onClick={download}>
                <Download size={17} /> Get Hush — it’s free{" "}
                <ArrowUpRight size={17} />
              </button>
              <a
                className="text-link"
                href={repo}
                target="_blank"
                rel="noreferrer"
              >
                <Github size={17} />
                View source
              </a>
            </div>
            <div className="hero-checks">
              <span>
                <Check size={13} /> No account
              </span>
              <span>
                <Check size={13} /> No tracking
              </span>
              <span>
                <Check size={13} /> No catch
              </span>
            </div>
          </div>
          <div className="hero-art">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="orb">
              <div className="orb-shine" />
            </div>
            <div className="floating-label label-one">
              <span className="small-icon">
                <ShieldCheck size={18} />
              </span>
              <div>
                Out of sight.<small>Out of your way.</small>
              </div>
              <Check size={14} />
            </div>
            <Demo />
            <div className="floating-label label-two">
              <i className="green-dot" /> Built for a lighter browser{" "}
              <Zap size={14} />
            </div>
            <span className="demo-caption">
              REAL CONTROLS. EXAMPLE NUMBERS. GIVE IT A TRY. <span>↗</span>
            </span>
          </div>
        </section>
        <section className="compat container">
          <span>
            A little peace.
            <br />
            <b>In your favorite browser.</b>
          </span>
          <div className="browser-list">
            {["Chrome", "Edge", "Brave", "Opera"].map((n) => (
              <button
                key={n}
                onClick={() => {
                  setBrowser(n);
                  download();
                }}
              >
                <BrowserIcon name={n} />
                {n}
              </button>
            ))}
          </div>
          <span className="os-note">
            Windows, macOS & Linux
            <br />
            <span>Chromium browsers · Manifest V3</span>
          </span>
        </section>
        <section className="features container section" id="features">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                SMALL EXTENSION. THOUGHTFUL DETAILS.
              </div>
              <h2>
                Less in your way.
                <br />
                <span>More on your terms.</span>
              </h2>
            </div>
            <p>
              Everything you need for a calmer browser.
              <br />
              Nothing you’ll need to get rid of.
            </p>
          </div>
          <div className="feature-grid">
            <article className="feature-card wide">
              <div className="feature-copy">
                <div className="icon-box">
                  <ShieldCheck size={21} />
                </div>
                <h3>
                  The page you came for.
                  <br />
                  Not the ads around it.
                </h3>
                <p>
                  Block ad requests and known trackers with community-maintained
                  filter lists. Get back to what caught your attention.
                </p>
                <span className="tiny-tag">
                  <i className="green-dot" /> Native browser filtering
                </span>
              </div>
              <div className="mini-page">
                <div className="mini-browser">
                  <i />
                  <i />
                  <i />
                  <span>the daily read</span>
                  <Lock size={9} />
                </div>
                <div className="mini-content">
                  <div className="article-line" />
                  <div className="article-line short" />
                  <div className="mini-landscape">
                    <div />
                  </div>
                  <div className="article-lines">
                    {[1, 2, 3].map((i) => (
                      <i key={i} />
                    ))}
                  </div>
                  <div className="removed-ad">
                    <ShieldCheck size={14} /> A little more room to read.
                  </div>
                </div>
                <span className="clean-badge">
                  <CheckCheck size={13} /> Distractions, removed
                </span>
              </div>
            </article>
            <article className="feature-card">
              <div className="icon-box">
                <SlidersHorizontal size={21} />
              </div>
              <h3>Your sites. Your rules.</h3>
              <p>
                Keep blocking on, or make an exception for a site you love. One
                switch. You decide.
              </p>
              <div className="site-list">
                <div>
                  <span className="site-avatar">n</span>news.example
                  <span className="mini-switch" />
                </div>
                <div>
                  <span className="site-avatar rose">j</span>journal.example
                  <span className="mini-switch off" />
                </div>
                <div>
                  <span className="site-avatar violet">p</span>photos.example
                  <span className="mini-switch" />
                </div>
              </div>
            </article>
            <article className="feature-card">
              <div className="icon-box">
                <Zap size={21} />
              </div>
              <h3>Quiet by design.</h3>
              <p>
                Your browser does the blocking. No always-running background
                page. No unnecessary noise.
              </p>
              <div className="waveform">
                {Array.from({ length: 42 }, (_, i) => (
                  <i
                    key={i}
                    style={{ height: (Math.sin(i * 0.6) + 1) * 16 + 5 + "px" }}
                  />
                ))}
              </div>
              <div className="card-note">
                <span className="green-dot" /> Event-driven. Not always-on.
              </div>
            </article>
            <article className="feature-card">
              <div className="icon-box">
                <Lock size={21} />
              </div>
              <h3>Private. Not personal.</h3>
              <p>
                No analytics in the extension. No browsing activity sent to us.
                Your settings stay right on your device.
              </p>
              <div className="privacy-visual">
                <div>
                  <Lock size={28} />
                </div>
                <span>YOUR DEVICE</span>
                <i />
                <span className="crossed">OUR SERVERS</span>
              </div>
            </article>
            <article className="feature-card">
              <div className="icon-box">
                <Code2 size={21} />
              </div>
              <h3>Open from the start.</h3>
              <p>
                Free to use. Free to inspect. Built in the open, because trust
                shouldn’t be a guessing game.
              </p>
              <a
                className="source-link"
                href={repo}
                target="_blank"
                rel="noreferrer"
              >
                <Github size={17} /> Explore the code <ArrowUpRight size={15} />
              </a>
              <span className="license-note">
                GPL-3.0 licensed · Community-powered
              </span>
            </article>
          </div>
        </section>
        <section className="how-section" id="how-it-works">
          <div className="container">
            <div className="center-heading">
              <div className="eyebrow">A MOMENT TO SET UP. THEN, NOTHING.</div>
              <h2>Make yourself at home.</h2>
              <p>Good tools don’t ask for your attention. They give it back.</p>
            </div>
            <div className="steps">
              {[
                [
                  Download,
                  "Add Hush to your browser",
                  "Download the extension, load it into your browser, and pin it to your toolbar.",
                ],
                [
                  Power,
                  "Let it do the quiet work",
                  "Ad and tracker filtering starts automatically. No signup. No complicated setup.",
                ],
                [
                  SlidersHorizontal,
                  "Make it yours",
                  "Pause on any website, manage your exceptions, or check what’s been blocked.",
                ],
              ].map(([Icon, title, text], i) => (
                <article key={title}>
                  <div className="step-top">
                    <span>0{i + 1}</span>
                    <Icon size={21} />
                  </div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>
            <button className="text-link install-link" onClick={download}>
              See the installation guide <ArrowRight size={16} />
            </button>
          </div>
        </section>
        <section className="privacy-section container section" id="privacy">
          <div className="privacy-emblem">
            <div className="privacy-ring">
              <ShieldCheck size={64} strokeWidth={1} />
            </div>
            <span>
              <Lock size={12} /> LOCAL BY DEFAULT
            </span>
          </div>
          <div className="privacy-copy">
            <div className="eyebrow">YOUR BROWSER IS YOUR BUSINESS.</div>
            <h2>
              We don’t need your data.
              <br />
              <span>Neither does Hush.</span>
            </h2>
            <p>
              Blocking ads shouldn’t mean trading away your privacy. Hush works
              on your device, without an account, remote analytics, or a server
              watching over your shoulder. Optional Privacy Guard blocks
              sensitive permissions and limits WebRTC exposure. It does not hide
              your public IP.
            </p>
            <div className="privacy-points">
              <span>
                <Check size={15} /> No browsing activity sent to us
              </span>
              <span>
                <Check size={15} /> No paid “acceptable ads”
              </span>
              <span>
                <Check size={15} /> No data sold. Ever.
              </span>
              <span>
                <Check size={15} /> No nagging notifications
              </span>
            </div>
            <button className="text-link" onClick={() => setModal("privacy")}>
              Read our privacy policy <ArrowUpRight size={16} />
            </button>
          </div>
        </section>
        <section className="faq-section container section" id="faq">
          <div>
            <div className="eyebrow">GOOD QUESTIONS.</div>
            <h2>A little clarity.</h2>
            <p>Something else on your mind?</p>
            <a
              className="text-link"
              href={rootRepo + "/issues"}
              target="_blank"
              rel="noreferrer"
            >
              Ask us on GitHub <ArrowUpRight size={15} />
            </a>
          </div>
          <div className="faq-list">
            {[
              [
                "Is Hush really free?",
                "Yes. Hush is free and open source under GPL-3.0-or-later. There is no subscription, account, paid upgrade, or paid advertising allowlist.",
              ],
              [
                "Which browsers and devices are supported?",
                "Hush targets Chrome 121+ and compatible Chromium browsers, including Edge, Brave, and Opera on Windows, macOS, and Linux. Android support requires a browser that supports loading Manifest V3 extensions; Chrome for Android does not. Safari, Firefox, and iOS are not supported by this build.",
              ],
              [
                "Will it block every ad?",
                "No blocker can promise that. Hush uses EasyList and EasyPrivacy network rules plus dynamic cosmetic filtering. YouTube Assist hides known sponsored containers and presses available skip buttons; it does not remove all in-stream ads. First-party ads, video ads, and anti-adblock walls can still appear. We do not promise undetectability or bypass paywalls.",
              ],
              [
                "Can I allow ads on a specific website?",
                "Absolutely. Open Hush and turn off blocking for that website, or add its hostname in Settings. Exceptions include subdomains. You can also pause all protection at any time. Reload the page after changing protection.",
              ],
              [
                "Does Hush slow down my browser?",
                "Network filtering runs in the browser’s native engine, not a JavaScript request loop. Cosmetic filtering uses CSS and batched checks of changed elements, rather than repeated full-page scans. Actual resource use varies by browser and site; we do not claim zero overhead.",
              ],
              [
                "How do I install and update it?",
                "This is an early, unpacked release, not yet a browser-store listing. Download and extract the ZIP, enable Developer mode on your browser’s extensions page, and select Load unpacked. For updates, replace the files in the same folder and click Reload.",
              ],
            ].map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <Plus size={17} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="final-cta container">
          <div className="eyebrow">
            <span className="green-dot" /> LESS NOISE STARTS HERE.
          </div>
          <h2>
            A little quieter.
            <br />A lot more yours.
          </h2>
          <button className="button primary" onClick={download}>
            <Download size={17} /> Get Hush — it’s free{" "}
            <ArrowUpRight size={17} />
          </button>
          <p>No accounts. No subscriptions. Just a better place to browse.</p>
          <div className="cta-orbit" />
        </section>
      </main>
      <footer className="container">
        <div className="footer-top">
          <div>
            <Logo />
            <p>A quieter kind of internet.</p>
          </div>
          <div className="footer-links">
            <a href="#features">Features</a>
            <a href="#faq">FAQ</a>
            <a href={repo} target="_blank" rel="noreferrer">
              GitHub <ArrowUpRight size={12} />
            </a>
            <button onClick={() => setModal("privacy")}>Privacy policy</button>
            <button onClick={() => setModal("terms")}>License & terms</button>
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} Hush contributors. Open source, always.
          </span>
          <span>
            Made for the web we want to browse.{" "}
            <span className="footer-flower">✳</span>
          </span>
        </div>
      </footer>
      <dialog
        ref={dialog}
        onCancel={(e) => {
          e.preventDefault();
          closeModal();
        }}
        onClick={(e) => {
          if (e.target === dialog.current) closeModal();
        }}
      >
        <button
          className="close"
          aria-label="Close dialog"
          onClick={closeModal}
        >
          <X size={22} />
        </button>
        {modal === "download" ? (
          <>
            <div className="eyebrow">WELCOME TO A QUIETER BROWSER</div>
            <h2>Get Hush.</h2>
            <p>Version 0.2.1 · Free, open-source early release</p>
            <div className="browser-tabs">
              {["Chrome", "Edge", "Brave", "Opera"].map((n) => (
                <button
                  className={browser === n ? "selected" : ""}
                  onClick={() => setBrowser(n)}
                  key={n}
                >
                  <BrowserIcon name={n} />
                  {n}
                </button>
              ))}
            </div>
            <div className="release-note">
              <Monitor size={20} />
              <span>
                For Windows, macOS & Linux. This release installs manually, not
                from a browser store.
              </span>
            </div>
            <ol className="install-steps">
              <li>
                <b>Download & extract</b>
                <span>
                  Save the ZIP below and extract it to a permanent folder.
                </span>
              </li>
              <li>
                <b>Open {browser} extensions</b>
                <code>{browser.toLowerCase()}://extensions</code>
                <span>
                  Paste this address in your browser. Turn on Developer mode.
                </span>
              </li>
              <li>
                <b>Load unpacked</b>
                <span>
                  Select the extracted folder containing manifest.json. Pin
                  Hush, reload your tabs, and you’re ready.
                </span>
              </li>
            </ol>
            <a
              className="button primary download-button"
              href="/downloads/hush-0.2.1.zip"
              download
            >
              <Download size={17} /> Download Hush .zip <ArrowDownIcon />
            </a>
            <p className="modal-small">
              <Smartphone size={14} /> Android requires an MV3-compatible
              extension browser. Not supported in Chrome for Android, Safari, or
              iOS.
            </p>
            <details className="screenshot-detail">
              <summary>
                See the actual extension interface <Plus size={15} />
              </summary>
              <img
                src="/extension-screenshot.png"
                alt="Hush popup interface showing site protection controls and zero counters on an example site"
                width="360"
                height="568"
              />
              <p>
                Actual popup interface rendered with example-site data. Your
                counts depend on the sites you visit.
              </p>
            </details>
            <a
              className="text-link"
              href={repo}
              target="_blank"
              rel="noreferrer"
            >
              Review source & release notes <ArrowUpRight size={14} />
            </a>
          </>
        ) : modal === "privacy" ? (
          <>
            <div className="eyebrow">NOTHING TO HIDE</div>
            <h2>Privacy policy</h2>
            <p>Effective December 6, 2026 · Hush 0.2.1</p>
            <h3>The extension</h3>
            <p>
              Hush does not send browsing activity, page contents, URLs, or
              personal data to us. There are no accounts, advertising SDKs,
              analytics, or telemetry. It makes no remote filter-update
              requests; filter lists ship with each release.
            </p>
            <h3>Optional Privacy Guard</h3>
            <p>
              When enabled, Hush requests browser permission to block location,
              camera, microphone and notification access on regular-profile
              websites, including previously granted access. This applies
              independently of ad-blocking exceptions. It also restricts
              non-proxied WebRTC UDP and disables hyperlink auditing; calls may
              be affected. Turning it off removes Hush’s permission rules;
              reload open tabs to remove its API guards. Existing camera or
              microphone streams may need to be stopped by closing the page.
            </p>
            <p>
              The optional activity log stores up to 100 recent page-reported
              permission attempts in memory for this browser session, with a
              hostname and timestamp. Page scripts can evade or imitate these
              reports. They are not a complete security audit. No location
              coordinates, media, or full URLs are stored. Clear the log in
              Settings. Hush does not hide your IP address, prevent all
              fingerprinting, or provide anonymity.
            </p>
            <h3>What stays on your device</h3>
            <p>
              Browser local storage holds your site exceptions, protection
              preferences, and a count of cosmetically hidden elements
              (including dynamically added containers). The browser also
              displays a native count of matched blocking rules on the toolbar.
              Local data is not synchronized by Hush. Reset counters in
              Settings; remove exceptions there or uninstall Hush to remove its
              stored data.
            </p>
            <h3>Permissions, explained</h3>
            <p>
              Optional contentSettings, scripting and privacy permissions enable
              Privacy Guard only after consent. Network-rule permission lets the
              browser filter requests. Website access lets Hush hide ad
              containers and apply per-site exceptions. Storage saves your
              choices. Active-tab access identifies the current site when you
              open the popup. Hush does not read passwords or form fields.
            </p>
            <h3>This website & third parties</h3>
            <p>
              This website stores only your theme preference in local storage
              and includes no analytics or third-party fonts. The hosting
              provider, Vercel, may process ordinary request metadata such as IP
              addresses for delivery and security. GitHub handles its own data
              when you follow source or issue links. Their policies apply on
              their services.
            </p>
            <h3>Contact & changes</h3>
            <p>
              Questions can be raised in the repository’s Issues section. Do not
              post sensitive browsing information in a public issue. Material
              changes to this policy will be documented in the repository before
              a new release.
            </p>
            <a className="text-link" href={rootRepo + "/issues"}>
              Contact the maintainers <ArrowUpRight size={15} />
            </a>
          </>
        ) : (
          <>
            <div className="eyebrow">OPEN SOURCE, ALWAYS</div>
            <h2>License & terms</h2>
            <p>
              Hush is distributed under the GNU General Public License, version
              3 or later. You may use, study, modify, and redistribute it under
              that license. Redistribution must retain applicable notices and
              provide corresponding source.
            </p>
            <h3>No warranty</h3>
            <p>
              Hush is provided “as is”, without warranties of merchantability or
              fitness for a particular purpose. Blocking is not guaranteed on
              every website. Sites may change or stop working; disable
              protection when needed. Hush is not an antivirus or a security
              guarantee.
            </p>
            <h3>Community filter lists</h3>
            <p>
              Bundled network rules originate from uBlock Origin Lite’s compiled
              EasyList and EasyPrivacy rules. Their provenance and licensing are
              recorded in THIRD_PARTY_NOTICES.md. Hush is an independent
              project, not affiliated with those maintainers or browser vendors.
            </p>
            <a
              className="text-link"
              href={rootRepo + "/blob/arena/a79b75b3-adblocker/LICENSE"}
            >
              Read the full license <ArrowUpRight size={15} />
            </a>
          </>
        )}
      </dialog>
    </>
  );
}
function ArrowDownIcon() {
  return <span aria-hidden="true">↓</span>;
}
createRoot(document.getElementById("root")).render(<App />);
