import { describe, expect, it } from "vitest";
import {
  EMPTY_REVIEW_STATE,
  REVIEW_AFTER_CALCULATIONS,
  parseReviewState,
  shouldRequestReview,
  withCompletedCalculation,
  withRequested,
} from "../../app/src/review-core";

describe("in-app review rules", () => {
  it("asks after the 3rd completed calculation on a native app", () => {
    expect(REVIEW_AFTER_CALCULATIONS).toBe(3);
    let s = { ...EMPTY_REVIEW_STATE };
    s = withCompletedCalculation(s);
    expect(shouldRequestReview(s, true)).toBe(false);
    s = withCompletedCalculation(s);
    expect(shouldRequestReview(s, true)).toBe(false);
    s = withCompletedCalculation(s);
    expect(s.completed).toBe(3);
    expect(shouldRequestReview(s, true)).toBe(true);
  });

  it("never asks in a web browser preview", () => {
    const s = { completed: 5, requestedAt: null };
    expect(shouldRequestReview(s, false)).toBe(false);
  });

  it("asks only once", () => {
    const asked = withRequested({ completed: 3, requestedAt: null }, 1000);
    expect(shouldRequestReview(asked, true)).toBe(false);
    const later = withCompletedCalculation(asked);
    expect(later.completed).toBe(3);
    expect(shouldRequestReview(later, true)).toBe(false);
  });

  it("reads missing or damaged stored state safely", () => {
    expect(parseReviewState(null)).toEqual(EMPTY_REVIEW_STATE);
    expect(parseReviewState("not json")).toEqual(EMPTY_REVIEW_STATE);
    expect(parseReviewState('{"completed":"x"}')).toEqual(EMPTY_REVIEW_STATE);
    expect(parseReviewState('{"completed":2,"requestedAt":42}')).toEqual({ completed: 2, requestedAt: 42 });
  });
});
