import { Capacitor } from "@capacitor/core";
import { Keyboard } from "@capacitor/keyboard";

type Listener = (open: boolean) => void;

let open = false;
const listeners: Listener[] = [];
let baseHeight = 0;
let lastWidth = -1;

function isTextInput(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === "TEXTAREA") return true;
  if (tag !== "INPUT") return false;
  const type = (el as HTMLInputElement).type;
  return !["checkbox", "radio", "button", "submit", "range", "color", "file"].includes(type);
}

function set(next: boolean): void {
  if (next === open) return;
  open = next;
  document.documentElement.classList.toggle("kb-open", open);
  for (const l of listeners) l(open);
  if (open) revealFocused();
}

export function isKeyboardOpen(): boolean {
  return open;
}

export function onKeyboardChange(l: Listener): void {
  listeners.push(l);
}

/** Scroll the focused field into the middle of its scroll area once the keyboard has settled. */
export function revealFocused(): void {
  window.setTimeout(() => {
    const el = document.activeElement as HTMLElement | null;
    if (el && isTextInput(el)) el.scrollIntoView({ block: "center", behavior: "smooth" });
  }, 60);
}

// Fallback that works without the native plugin: the WebView (Android, adjustResize / our inset
// handler) or the visual viewport (iOS Safari-style) shrinks while the keyboard is up.
function measure(): void {
  // The keyboard changes the height but never the width, so a width change (rotation, split view)
  // starts a new baseline.
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (w !== lastWidth) {
    lastWidth = w;
    baseHeight = h;
  }
  baseHeight = Math.max(baseHeight, h);
  const vv = window.visualViewport;
  const vvShrunk = vv ? vv.height < h * 0.78 : false;
  const shrunk = baseHeight > 0 && h < baseHeight * 0.78;
  const focused = isTextInput(document.activeElement);
  if ((shrunk || vvShrunk) && focused) set(true);
  else if (!shrunk && !vvShrunk) set(false);
}

export function initKeyboardWatch(): void {
  measure();
  window.addEventListener("resize", measure);
  window.visualViewport?.addEventListener("resize", measure);
  window.addEventListener("orientationchange", () => {
    lastWidth = -1;
    window.setTimeout(measure, 300);
  });
  document.addEventListener("focusout", () => window.setTimeout(measure, 120));
  document.addEventListener("focusin", (e) => {
    if (isTextInput(e.target as Element)) window.setTimeout(measure, 350);
  });
  if (Capacitor.isNativePlatform()) {
    try {
      Keyboard.addListener("keyboardWillShow", () => set(true));
      Keyboard.addListener("keyboardDidShow", () => {
        set(true);
        revealFocused();
      });
      Keyboard.addListener("keyboardWillHide", () => set(false));
      Keyboard.addListener("keyboardDidHide", () => set(false));
    } catch {
      /* plugin unavailable: resize fallback still applies */
    }
  }
}
