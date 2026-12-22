import { IntervalOverlap } from "..";

describe("public API contract", () => {
  test("supports adding numeric intervals to an inferred empty collection", () => {
    const overlap = new IntervalOverlap([]);
    overlap.addInterval({ id: "a", begin: 1, end: 2 });
    expect(overlap.values()).toEqual([{ id: "a", begin: 1, end: 2 }]);
  });

  test("rejects duplicate IDs in constructor input", () => {
    expect(() => new IntervalOverlap([
      { id: "a", begin: 1, end: 2 }, { id: "a", begin: 3, end: 4 },
    ])).toThrow('Interval with id "a" already exists.');
  });

  test("exposes connected groups explicitly and keeps the existing alias", () => {
    const a = { id: "a", begin: 0, end: 2 };
    const b = { id: "b", begin: 1, end: 4 };
    const c = { id: "c", begin: 3, end: 5 };
    const overlap = new IntervalOverlap([a, b, c]);
    expect(overlap.findConnectedIntervals("a")).toEqual([a, b, c]);
    expect(overlap.findOverlappingIntervals("a")).toEqual(overlap.findConnectedIntervals("a"));
    expect(overlap.findIntervalsInRange(a.begin, a.end)).toEqual([a, b]);
    expect(() => overlap.findConnectedIntervals("missing")).toThrow('Interval with id "missing" does not exist.');
  });

  test("preserves insertion order across queries, updates, and reinsertion", () => {
    const a = { id: "a", begin: 2, end: 4 };
    const b = { id: "b", begin: 0, end: 3 };
    const c = { id: "c", begin: 1, end: 2 };
    const overlap = new IntervalOverlap([a, b, c]);
    expect(overlap.findConnectedIntervals("c")).toEqual([a, b, c]);
    overlap.updateInterval({ ...a });
    expect(overlap.findIntervalsInRange(0, 5)).toEqual([a, b, c]);
    overlap.removeInterval("a");
    overlap.addInterval(a);
    expect(overlap.getIntervalGroups()).toEqual([[b, c, a]]);
  });
});
