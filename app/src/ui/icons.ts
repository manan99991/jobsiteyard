const svg = (d: string) =>
  `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

export const ICONS: Record<string, string> = {
  tools: svg('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
  saved: svg('<path d="M7 4h10a1 1 0 0 1 1 1v15l-6-3.5L6 20V5a1 1 0 0 1 1-1z"/>'),
  recent: svg('<circle cx="12" cy="12" r="8"/><path d="M12 8v5l3 2"/>'),
  settings: svg('<circle cx="12" cy="12" r="3"/><path d="M12 3v2M12 19v2M4.9 6.5l1.5 1.5M17.6 16l1.5 1.5M3 12h2M19 12h2M4.9 17.5l1.5-1.5M17.6 8l1.5-1.5"/>'),
  back: svg('<path d="M15 5 8 12l7 7"/>'),
  share: svg('<path d="M12 4v10"/><path d="m8 8 4-4 4 4"/><path d="M5 14v5h14v-5"/>'),
  save: svg('<path d="M5 5h11l3 3v11H5z"/><path d="M8 5v5h8"/>'),
  concrete: svg('<path d="M4 18h16v2H4z"/><path d="M6 18V9l6-4 6 4v9"/>'),
  gravel: svg('<circle cx="8" cy="15" r="2.2"/><circle cx="13" cy="16" r="1.8"/><circle cx="16.5" cy="14" r="2"/><path d="M4 19h16"/>'),
  asphalt: svg('<path d="M3 16h18"/><path d="M5 16 8 8h8l3 8"/><path d="M9 12h6"/>'),
  dirt: svg('<path d="M3 16c3-6 6-6 9 0 3-6 6-6 9 0"/><path d="M3 19h18"/>'),
  mulch: svg('<path d="M12 20V10"/><path d="M12 12c-4-1-6-4-6-7 4 0 6 2 6 7z"/><path d="M12 13c4-1 6-4 6-7-4 0-6 2-6 7z"/>'),
  stairs: svg('<path d="M4 19h4v-4h4v-4h4V7h4"/>'),
  roof: svg('<path d="M3 12 12 5l9 7"/><path d="M6 11v8h12v-8"/>'),
  boardfoot: svg('<path d="M4 8h16v3H4z"/><path d="M4 13h16v3H4z"/>'),
  solar: svg('<circle cx="12" cy="12" r="3.5"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>'),
  software: svg('<rect x="4" y="5" width="16" height="12" rx="2"/><path d="M8 19h8"/><path d="M12 17v2"/>'),
  trash: svg('<path d="M5 7h14"/><path d="M9 7V5h6v2"/><path d="M7 7l1 13h8l1-13"/>'),
  edit: svg('<path d="M4 20h4L19 9l-4-4L4 16v4z"/>'),
};
