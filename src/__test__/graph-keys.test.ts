import { IntervalOverlap } from "..";

describe("IDs that match object properties", () => {
  test.each(["__proto__", "constructor", "toString", "hasOwnProperty", "0"])("supports %s in every query", (id) => {
    const a = { id, begin: 1, end: 3 };
    const b = { id: "other", begin: 2, end: 4 };
    const overlap = new IntervalOverlap([a, b]);
    expect(overlap.findIntervalsInRange(1, 5)).toEqual([a, b]);
    expect(overlap.findOverlappingIntervals(id)).toEqual([a, b]);
    expect(overlap.getIntervalGroups()).toEqual([[a, b]]);
    overlap.updateInterval({ ...a, begin: 10, end: 12 });
    expect(overlap.getIntervalGroups()).toEqual([[{ ...a, begin: 10, end: 12 }], [b]]);
    overlap.removeInterval(id);
    expect(overlap.values()).toEqual([b]);
  });
});
