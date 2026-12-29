export function fmt(n: number, dp: number): string {
  if (!isFinite(n)) n = 0;
  return n.toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp });
}

export function money(n: number): string {
  return "$" + Math.round(n).toLocaleString("en-US");
}

export function ftin(inches: number): string {
  const ft = Math.floor(inches / 12);
  const inch = inches - ft * 12;
  return ft + "' " + fmt(inch, 1) + '"';
}

export function pitchLabel(pitch: number): string {
  return fmt(pitch, 2).replace(/\.00$/, "");
}
