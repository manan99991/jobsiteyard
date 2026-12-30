import { Capacitor, registerPlugin } from "@capacitor/core";
import {
  REVIEW_KEY,
  parseReviewState,
  shouldRequestReview,
  withCompletedCalculation,
  withRequested,
  type ReviewState,
} from "../review-core";

interface InAppReviewPlugin {
  requestReview(): Promise<void>;
}
const InAppReview = registerPlugin<InAppReviewPlugin>("InAppReview");

function load(): ReviewState {
  try {
    return parseReviewState(localStorage.getItem(REVIEW_KEY));
  } catch {
    return parseReviewState(null);
  }
}

function save(state: ReviewState): void {
  try {
    localStorage.setItem(REVIEW_KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable: skip */
  }
}

/** Count one completed calculation (stored on this phone only). */
export function noteCompletedCalculation(): void {
  save(withCompletedCalculation(load()));
}

/**
 * Ask the store to show its review sheet if the rules allow it. Marks the request as made
 * before calling the plugin, so it is never asked twice even if the store shows nothing
 * (both stores cap how often the sheet appears).
 */
export async function maybeRequestReview(): Promise<boolean> {
  const state = load();
  if (!shouldRequestReview(state, Capacitor.isNativePlatform())) return false;
  save(withRequested(state, Date.now()));
  try {
    await InAppReview.requestReview();
  } catch {
    /* the store may decline to show the sheet; nothing to do */
  }
  return true;
}
