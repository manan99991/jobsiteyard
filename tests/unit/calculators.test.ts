import { describe, expect, it } from "vitest";
import { asphalt, boardfoot, concrete, dirt, gravel, mulch, roof, stairs } from "../../app/src/math/calculators";
import { solar } from "../../app/src/math/solar";
import { matchSoftware } from "../../app/src/math/software";

describe("concrete", () => {
  it("matches the website slab example with 10% waste", () => {
    const r = concrete({
      shape: "slab",
      length: 20,
      width: 10,
      depth: 4,
      dia: 0,
      height: 0,
      qty: 1,
      steps: 0,
      riser: 0,
      tread: 0,
      platform: 0,
      waste: 10,
      price: 160,
    });
    expect(r.cf).toBeCloseTo(20 * 10 * (4 / 12) * 1.1, 8);
    expect(r.cy).toBeCloseTo(r.cf / 27, 8);
    expect(r.bags80).toBe(Math.ceil(r.cf / 0.6 - 1e-9));
    expect(r.bags60).toBe(Math.ceil(r.cf / 0.45 - 1e-9));
    expect(r.cost).toBeCloseTo(r.cy * 160, 8);
  });

  it("uses the cylinder formula for columns", () => {
    const r = concrete({
      shape: "column",
      length: 0,
      width: 0,
      depth: 0,
      dia: 12,
      height: 4,
      qty: 6,
      steps: 0,
      riser: 0,
      tread: 0,
      platform: 0,
      waste: 0,
      price: 0,
    });
    const radius = 0.5;
    expect(r.cf).toBeCloseTo(Math.PI * radius * radius * 4 * 6, 8);
  });
});

describe("gravel", () => {
  it("adds compaction then converts to tons", () => {
    const r = gravel({ length: 30, width: 12, depth: 4, density: 1.4, compact: 10, price: 45 });
    const cy = (30 * 12 * (4 / 12)) / 27;
    expect(r.cy).toBeCloseTo(cy, 8);
    expect(r.order).toBeCloseTo(cy * 1.1, 8);
    expect(r.tons).toBeCloseTo(cy * 1.1 * 1.4, 8);
    expect(r.cost).toBeCloseTo(r.tons * 45, 8);
  });
});

describe("asphalt", () => {
  it("computes tons from area, thickness and density", () => {
    const r = asphalt({ length: 40, width: 12, depth: 3, density: 145, waste: 5, low: 3, high: 7 });
    const area = 480;
    const tons = ((area * (3 / 12) * 145) / 2000) * 1.05;
    expect(r.area).toBe(area);
    expect(r.tons).toBeCloseTo(tons, 8);
    expect(r.low).toBe(1440);
    expect(r.high).toBe(3360);
  });
});

describe("mulch", () => {
  it("converts bed volume to yards and bags", () => {
    const r = mulch({ length: 20, width: 8, depth: 3, waste: 0 });
    const cf = 20 * 8 * 0.25;
    expect(r.cf).toBeCloseTo(cf, 8);
    expect(r.cy).toBeCloseTo(cf / 27, 8);
    expect(r.bags2).toBe(Math.ceil(cf / 2 - 1e-9));
    expect(r.bags3).toBe(Math.ceil(cf / 3 - 1e-9));
  });
});

describe("boardfoot", () => {
  it("uses thickness × width × length / 12 × qty", () => {
    const r = boardfoot({ thick: 2, width: 6, length: 96, qty: 10, price: 4.5 });
    expect(r.bf).toBeCloseTo(2 * 6 * (96 / 12) * 10, 8);
    expect(r.cost).toBeCloseTo(r.bf * 4.5, 8);
    expect(r.linFt).toBeCloseTo(80, 8);
  });
});

describe("stairs", () => {
  it("rounds risers and computes stringer length", () => {
    const r = stairs({ rise: 105, riser: 7.5, tread: 10 });
    expect(r.risers).toBe(Math.round(105 / 7.5));
    expect(r.riserH).toBeCloseTo(105 / r.risers, 8);
    expect(r.treads).toBe(r.risers - 1);
    expect(r.run).toBe(r.treads * 10);
    expect(r.stringer).toBeCloseTo(Math.sqrt(105 * 105 + r.run * r.run), 8);
  });
});

describe("roof", () => {
  it("computes 6:12 pitch from 72 rise and 144 run", () => {
    const r = roof({ rise: 72, run: 144, overhang: 12, footprint: 1500 });
    expect(r.pitch).toBeCloseTo(6, 8);
    expect(r.angle).toBeCloseTo((Math.atan(0.5) * 180) / Math.PI, 8);
    expect(r.common).toBeCloseTo(Math.sqrt(144 * 144 + 72 * 72), 8);
    expect(r.mult).toBeCloseTo(Math.sqrt(1.25), 8);
    expect(r.roofArea).toBeCloseTo(1500 * r.mult, 8);
    expect(r.slopeClass).toBe("Conventional slope");
  });
});

describe("dirt", () => {
  it("applies swell for excavation", () => {
    const r = dirt({
      mode: "excavation",
      length: 30,
      width: 20,
      depth: 24,
      factor: 25,
      swell: 20,
      density: 1.3,
      truck: 12,
    });
    const bank = (30 * 20 * 2) / 27;
    expect(r.bank).toBeCloseTo(bank, 8);
    expect(r.loose).toBeCloseTo(bank * 1.25, 8);
    expect(r.needed).toBeCloseTo(bank, 8);
    expect(r.loads).toBe(Math.ceil(r.loose / 12 - 1e-9));
  });

  it("applies shrinkage for fill", () => {
    const r = dirt({
      mode: "fill",
      length: 30,
      width: 20,
      depth: 24,
      factor: 15,
      swell: 20,
      density: 1.3,
      truck: 12,
    });
    const bank = (30 * 20 * 2) / 27;
    expect(r.needed).toBeCloseTo(bank / 0.85, 8);
    expect(r.loose).toBeCloseTo(r.needed * 1.2, 8);
  });
});

describe("solar", () => {
  it("divides used watt-hours by 0.85 and picks the smallest fitting unit", () => {
    const r = solar([
      { id: "led", name: "LED", watts: 60, hours: 8, qty: 1, on: true },
      { id: "phone", name: "Phone", watts: 20, hours: 3, qty: 1, on: true },
    ]);
    expect(r.usedWh).toBe(60 * 8 + 20 * 3);
    expect(r.needWh).toBeCloseTo(r.usedWh / 0.85, 8);
    expect(r.peakW).toBe(80);
    expect(r.best?.name).toBe("EcoFlow DELTA 2");
  });
});

describe("software", () => {
  it("ranks Jobber first for a solo crew that wants quoting and invoicing", () => {
    const ranked = matchSoftware({ trade: "plumbing", crew: "solo", need: "invoice" });
    expect(ranked[0].option.name).toBe("Jobber");
    expect(ranked).toHaveLength(4);
  });

  it("ranks ServiceTitan first for a large crew that wants all-in-one", () => {
    const ranked = matchSoftware({ trade: "hvac", crew: "large", need: "allinone" });
    expect(ranked[0].option.name).toBe("ServiceTitan");
  });
});
