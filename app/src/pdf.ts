/** Tiny single-page PDF writer (Helvetica, WinAnsi) for sharing a calculation as a PDF. */

const MAP: Record<string, string> = {
  "′": "'", "″": '"', "⅛": " 1/8", "⅜": " 3/8", "⅝": " 5/8", "⅞": " 7/8", "≈": "~", "→": "->", "−": "-",
};
const WIN: Record<string, number> = { "–": 0x96, "—": 0x97, "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "•": 0x95, "…": 0x85, "€": 0x80, "™": 0x99 };

function bytesOf(text: string): number[] {
  const out: number[] = [];
  for (const ch0 of text) {
    const ch = MAP[ch0] ?? ch0;
    for (const ch2 of ch) {
      const c = ch2.charCodeAt(0);
      if (WIN[ch2] !== undefined) out.push(WIN[ch2]);
      else if (c < 256) out.push(c);
      else out.push(63);
    }
  }
  return out;
}

function pdfStr(text: string): string {
  return bytesOf(text)
    .map((b) => {
      const c = String.fromCharCode(b);
      if (c === "(" || c === ")" || c === "\\") return "\\" + c;
      if (b < 32 || b > 126) return "\\" + b.toString(8).padStart(3, "0");
      return c;
    })
    .join("");
}

export interface PdfLine {
  text: string;
  size?: number;
  bold?: boolean;
  gap?: number;
  color?: [number, number, number];
}

export function makePdf(lines: PdfLine[]): Uint8Array {
  const W = 612;
  const H = 792;
  let y = H - 64;
  const ops: string[] = [];
  ops.push("1 0.42 0.1 rg 0 " + (H - 14) + " " + W + " 14 re f");
  for (const l of lines) {
    const size = l.size ?? 12;
    y -= l.gap ?? Math.round(size * 1.5);
    if (y < 48) break;
    const [r, g, b] = l.color ?? [0.08, 0.09, 0.11];
    ops.push(`BT ${r} ${g} ${b} rg /${l.bold ? "F2" : "F1"} ${size} Tf 56 ${y} Td (${pdfStr(l.text)}) Tj ET`);
  }
  const stream = ops.join("\n");
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) out += String(off).padStart(10, "0") + " 00000 n \n";
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 0xff;
  return bytes;
}

export function toBase64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
