// Vendored from github.com/Aurynix/aurynix-brand @ v1.0.0 (dist/index.js + brand.json).
// The brand repo is private, so Vercel can't `npm i` it; update by copying again from a new tag.

export const brand = {
  name: "Aurynix",
  tagline: "Production AI systems",
  url: "https://aurynix.dev",
  email: "hello@aurynix.dev",
  github: "https://github.com/Aurynix",
  products: [
    { slug: "pulse", name: "Aurynix Pulse", shortName: "Pulse", tagline: "AI lead qualification", url: "https://pulse.aurynix.dev" },
    { slug: "nexus", name: "Aurynix Nexus", shortName: "Nexus", tagline: "AI business assistant", url: "https://nexus.aurynix.dev" },
    { slug: "apex", name: "Aurynix Apex", shortName: "Apex", tagline: "ML lead scoring", url: "https://aurynix-apex-demo.onrender.com" },
  ],
} as const;

/** This product, following the brand's "Aurynix <Word>" naming. */
export const product = {
  name: "Aurynix Tempo",
  shortName: "Tempo",
  tagline: "Fast thinking vs slow thinking, live",
  url: "https://tempo.aurynix.dev",
  repo: "https://github.com/Aurynix/aurynix-tempo",
} as const;

/** Sets <html data-theme> before paint: a saved choice wins, otherwise the device setting. */
export const themeScript =
  '(function(){var d=document.documentElement;try{var m=localStorage.getItem("theme");d.dataset.theme=m==="dark"||(m!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light"}catch(e){d.dataset.theme="light"}})()';

export const themeColor = [
  { media: "(prefers-color-scheme: light)", color: "#fbfaff" },
  { media: "(prefers-color-scheme: dark)", color: "#0d0b1a" },
];

/** The mark's "A" path (32×32 viewBox) and gradient. */
export const MARK_PATH = "M16 7 L26 25 H6 Z M16 13.6 L18.4 19.4 H13.6 Z M12.4 22.9 H19.6 L21.2 25 H10.8 Z";
export const MARK_FROM = "#8f80ff";
export const MARK_TO = "#5f4fd6";
