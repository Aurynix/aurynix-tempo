import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { MARK_FROM, MARK_PATH, MARK_TO } from "@/brand";

// Tempo's share card, in the layout of the brand kit's social/og-default card.
export const alt = "Aurynix Tempo: fast thinking vs slow thinking, side by side";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function loadFonts(): Promise<[Uint8Array, Uint8Array]> {
  "use cache"; // read once at build time, so the image can be prerendered
  const read = (w: number) =>
    readFile(join(process.cwd(), `node_modules/@fontsource/inter/files/inter-latin-${w}-normal.woff`));
  const [a, b] = await Promise.all([read(500), read(800)]);
  return [new Uint8Array(a), new Uint8Array(b)];
}

export default async function Image() {
  const [inter500, inter800] = await loadFonts();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(160deg, #fbfaff 55%, #ede9fe 100%)",
          fontFamily: "Inter",
          color: "#15122b",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="64" height="64" viewBox="0 0 32 32">
            <defs>
              <linearGradient id="m" x1="0" y1="0" x2="0.5" y2="1">
                <stop offset="0" stopColor={MARK_FROM} />
                <stop offset="1" stopColor={MARK_TO} />
              </linearGradient>
            </defs>
            <rect width="32" height="32" rx="8" fill="url(#m)" />
            <path fill="#fff" fillRule="evenodd" d={MARK_PATH} />
          </svg>
          <div style={{ display: "flex", fontSize: 40, fontWeight: 800, letterSpacing: "-0.025em" }}>
            Aurynix <span style={{ color: "#4b36d9", marginLeft: 12 }}>Tempo</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 92,
              fontWeight: 800,
              lineHeight: 1.02,
              letterSpacing: "-0.045em",
            }}
          >
            <span>Fast thinking vs</span>
            <span>
              slow thinking. <span style={{ color: "#5b46e2", marginLeft: 20 }}>Live.</span>
            </span>
          </div>
          <div style={{ display: "flex", fontSize: 30, fontWeight: 500, color: "#4a4570", maxWidth: 900 }}>
            A System 1 decision model and a System 2 LLM answer the same input. Compare speed, cost and reliability.
          </div>
        </div>

        <div style={{ display: "flex", fontSize: 30, fontWeight: 800, color: "#4b36d9" }}>tempo.aurynix.dev</div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Inter", data: inter500.buffer as ArrayBuffer, weight: 500, style: "normal" },
        { name: "Inter", data: inter800.buffer as ArrayBuffer, weight: 800, style: "normal" },
      ],
    },
  );
}
