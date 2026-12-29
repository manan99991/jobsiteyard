import type { ToolId } from "../data/tools";

const sv = (w: number, body: string, extra = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"') =>
  `<svg width="${w}" height="${w}" viewBox="0 0 24 24" ${extra} aria-hidden="true">${body}</svg>`;

export const ICONS = {
  back: sv(24, '<path d="M15 5l-7 7 7 7"/>', 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"'),
  chev: sv(18, '<path d="M9 5l7 7-7 7"/>', 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"'),
  star: sv(20, '<path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8 6.8 19.5l1-5.8-4.2-4.1 5.8-.8z"/>'),
  starF: sv(20, '<path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8 6.8 19.5l1-5.8-4.2-4.1 5.8-.8z"/>', 'fill="#FFC72C" stroke="#E8A800" stroke-width="1.6" stroke-linejoin="round"'),
  info: sv(20, '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>'),
  search: sv(20, '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"'),
  tools: sv(24, '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="3.5"/>'),
  toolsF: sv(24, '<rect x="3" y="3" width="8" height="8" rx="2.2"/><rect x="13" y="3" width="8" height="8" rx="2.2"/><rect x="3" y="13" width="8" height="8" rx="2.2"/><rect x="13" y="13" width="8" height="8" rx="4"/>', 'fill="currentColor"'),
  saved: sv(24, '<path d="M6 3.5h12v17l-6-4-6 4z"/>'),
  savedF: sv(24, '<path d="M6 3h12v18l-6-4-6 4z"/>', 'fill="currentColor"'),
  recent: sv(24, '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  recentF: sv(24, '<circle cx="12" cy="12" r="9.5" fill="currentColor" stroke="none"/><path d="M12 7.5V12l3 2" stroke="var(--tab-on-ink, #fff)"/>'),
  settings: sv(24, '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.3"/><circle cx="10" cy="17" r="2.3"/>'),
  share: sv(20, '<path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12.5V19a1.5 1.5 0 001.5 1.5h11A1.5 1.5 0 0019 19v-6.5"/>'),
  pdf: sv(20, '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h4"/>'),
  x: sv(22, '<path d="M6 6l12 12M18 6L6 18"/>', 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"'),
  check: sv(16, '<path d="M5 12.5l4.5 4.5L19 7.5"/>', 'fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"'),
  bell: sv(20, '<path d="M6 16V11a6 6 0 1112 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 004 0"/>'),
  pin: sv(18, '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  shield: sv(18, '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>'),
  plus: sv(18, '<path d="M12 5v14M5 12h14"/>', 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"'),
  folder: sv(18, '<path d="M3.5 6.5A1.5 1.5 0 015 5h4.5l2 2.5H19a1.5 1.5 0 011.5 1.5v8.5A1.5 1.5 0 0119 19H5a1.5 1.5 0 01-1.5-1.5z"/>'),
  more: sv(20, '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>'),
  edit: sv(20, '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
  trash: sv(20, '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/>'),
  units: sv(18, '<path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4M9 9h6v6H9z"/>'),
  moon: sv(18, '<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>', 'fill="currentColor"'),
  pulse: sv(18, '<path d="M3 12h4l2-5 4 10 2-5h6"/>'),
  doc: sv(18, '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h4"/>'),
  mail: sv(18, '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/>'),
  heart: sv(18, '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>'),
  inbox: sv(18, '<path d="M4 13l2.5-8h11L20 13v6H4z"/><path d="M4 13h5l1 2h4l1-2h5"/>'),
  globe: sv(18, '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>'),
  hardhat:
    '<svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M5 22a11 11 0 0122 0z" fill="#FFC72C" stroke="#14171C" stroke-width="2.2" stroke-linejoin="round"/><path d="M13 11.5V8.5h6v3" fill="#FFC72C" stroke="#14171C" stroke-width="2.2" stroke-linejoin="round"/><rect x="3" y="21.5" width="26" height="4" rx="2" fill="#FFC72C" stroke="#14171C" stroke-width="2.2"/><path d="M16 8.5v13" stroke="#14171C" stroke-width="2"/></svg>',
  slab: '<svg width="26" height="20" viewBox="0 0 26 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M2 10l11-5 11 5-11 5z"/><path d="M2 10v3l11 5 11-5v-3"/></svg>',
  footing: '<svg width="26" height="20" viewBox="0 0 26 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 18V8h20v10M3 8l4-5h12l4 5M9 18v-6h8v6"/></svg>',
  column: '<svg width="26" height="20" viewBox="0 0 26 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><ellipse cx="13" cy="4" rx="6" ry="2.4"/><path d="M7 4v12c0 1.3 2.7 2.4 6 2.4s6-1.1 6-2.4V4"/></svg>',
  steps: '<svg width="26" height="20" viewBox="0 0 26 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M2 18h22V2h-6v5h-5v5H8v6"/></svg>',
};

/** Illustrated gradient tile for a calculator (bundled SVG, see app/public/icons). */
export function tile(id: ToolId, size: number, extraClass = ""): string {
  return `<img class="tile ${extraClass}" src="./icons/${id}-tile.svg" width="${size}" height="${size}" alt="" draggable="false" />`;
}

export const LOGO_MARK = '<img class="logo-mark" src="./icons/logo-mark.svg" width="28" height="28" alt="" />';
