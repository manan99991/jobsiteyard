import { describe, expect, it } from "vitest";
import { fracIn, ftInFrac, parseLength } from "../../app/src/math/length";

describe("parseLength", () => {
  it("reads plain numbers in the field unit", () => {
    expect(parseLength("12", "ft")).toBe(12);
    expect(parseLength("7.5", "in")).toBe(7.5);
    expect(parseLength("", "ft")).toBeNull();
  });
  it("reads feet, inches and fractions", () => {
    expect(parseLength("10' 6\"", "ft")).toBeCloseTo(10.5);
    expect(parseLength("10′ 6½″", "ft")).toBeCloseTo(10 + 6.5 / 12);
    expect(parseLength("10' 6 1/2\"", "ft")).toBeCloseTo(10 + 6.5 / 12);
    expect(parseLength("10' 6", "ft")).toBeCloseTo(10.5);
    expect(parseLength("7½", "in")).toBe(7.5);
    expect(parseLength("7 3/8", "in")).toBeCloseTo(7.375);
    expect(parseLength("1' 2\"", "in")).toBe(14);
    expect(parseLength("12ft 3in", "ft")).toBeCloseTo(12.25);
    expect(parseLength("¾", "in")).toBe(0.75);
  });
  it("rejects nonsense", () => {
    expect(parseLength("abc", "ft")).toBeNull();
    expect(parseLength("6 7", "in")).toBeNull();
    expect(parseLength("1/0", "in")).toBeNull();
    expect(parseLength("''", "ft")).toBeNull();
  });
});

describe("fraction formatting", () => {
  it("rounds to sixteenths with glyphs", () => {
    expect(fracIn(7.5)).toBe("7½");
    expect(fracIn(11.125)).toBe("11⅛");
    expect(fracIn(3.1875)).toBe("3 3/16");
    expect(fracIn(0.25)).toBe("¼");
    expect(fracIn(5.999)).toBe("6");
    expect(ftInFrac(167.125)).toBe("13′ 11⅛″");
    expect(ftInFrac(143.99)).toBe("12′ 0″");
  });
});
