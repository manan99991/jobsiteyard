/**
 * In-app review prompt rules (pure, unit tested).
 *
 * After the user's 3rd completed calculation the app asks the store's own review API
 * (Google Play In-App Review / Apple SKStoreReviewController) to show its rating sheet.
 * There is no "do you like the app?" question and no filtering of who is asked, so every
 * user is treated the same (store policies forbid gating reviews).
 * The request is made once per install; the stores themselves also limit how often the
 * sheet actually appears.
 */

export const REVIEW_KEY = "jsy.review.v1";
export const REVIEW_AFTER_CALCULATIONS = 3;

export interface ReviewState {
  /** Completed calculations so far (a calculator visit that produced a result the user worked out). */
  completed: number;
  /** When the store review sheet was requested (ms), or null if never. */
  requestedAt: number | null;
}

export const EMPTY_REVIEW_STATE: ReviewState = { completed: 0, requestedAt: null };

export function parseReviewState(raw: string | null | undefined): ReviewState {
  if (!raw) return { ...EMPTY_REVIEW_STATE };
  try {
    const v = JSON.parse(raw) as Partial<ReviewState>;
    const completed = Number.isFinite(v.completed) && (v.completed as number) >= 0 ? Math.floor(v.completed as number) : 0;
    const requestedAt = typeof v.requestedAt === "number" && Number.isFinite(v.requestedAt) ? v.requestedAt : null;
    return { completed, requestedAt };
  } catch {
    return { ...EMPTY_REVIEW_STATE };
  }
}

export function withCompletedCalculation(state: ReviewState): ReviewState {
  // Stop counting once requested so the stored number stays small.
  if (state.requestedAt !== null) return state;
  return { ...state, completed: Math.min(state.completed + 1, REVIEW_AFTER_CALCULATIONS) };
}

/** Ask only on a native phone app, only once, and only after enough completed calculations. */
export function shouldRequestReview(state: ReviewState, native: boolean): boolean {
  return native && state.requestedAt === null && state.completed >= REVIEW_AFTER_CALCULATIONS;
}

export function withRequested(state: ReviewState, at: number): ReviewState {
  return { ...state, requestedAt: at };
}
