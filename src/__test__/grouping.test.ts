import { IntervalOverlap } from "..";

describe("sorted interval grouping", () => {
  test("uses the greatest end in the group for nested intervals", () => {
    const outer = { id: "outer", begin: 0, end: 20 };
    const inner = { id: "inner", begin: 1, end: 2 };
    const tail = { id: "tail", begin: 10, end: 21 };
    const overlap = new IntervalOverlap([tail, outer, inner]);
    expect(overlap.getIntervalGroups()).toEqual([[tail, outer, inner]]);
    expect(overlap.findOverlappingIntervals("inner")).toEqual([tail, outer, inner]);
  });

  test("merges and splits groups after every kind of mutation", () => {
    const a = { id: "a", begin: 0, end: 2 };
    const b = { id: "b", begin: 4, end: 6 };
    const bridge = { id: "bridge", begin: 1, end: 5 };
    const overlap = new IntervalOverlap([a, b]);
    expect(overlap.getIntervalGroups()).toEqual([[a], [b]]);
    expect(overlap.getIntervalGroups()).toEqual([[a], [b]]);
    overlap.addInterval(bridge);
    expect(overlap.getIntervalGroups()).toEqual([[a, b, bridge]]);
    overlap.updateInterval({ ...bridge, begin: 10, end: 12 });
    expect(overlap.getIntervalGroups()).toEqual([[a], [b], [{ ...bridge, begin: 10, end: 12 }]]);
    overlap.updateInterval(bridge);
    expect(overlap.findOverlappingIntervals("a")).toEqual([a, b, bridge]);
    overlap.removeInterval("bridge");
    expect(overlap.getIntervalGroups()).toEqual([[a], [b]]);
  });

  test("keeps touching groups separate and excludes indirect range matches", () => {
    const a = { id: "a", begin: 0, end: 2 };
    const b = { id: "b", begin: 1, end: 4 };
    const c = { id: "c", begin: 3, end: 5 };
    const d = { id: "d", begin: 5, end: 6 };
    const overlap = new IntervalOverlap([a, b, c, d]);
    expect(overlap.getIntervalGroups()).toEqual([[a, b, c], [d]]);
    expect(overlap.findIntervalsInRange(0, 1)).toEqual([a]);
  });

  test("handles thousands of dense and disjoint intervals", () => {
    const intervals = Array.from({ length: 5000 }, (_, i) => ({ id: String(i), begin: i * 2, end: i * 2 + 1 }));
    const disjoint = new IntervalOverlap(intervals);
    expect(disjoint.getIntervalGroups()).toHaveLength(5000);
    expect(disjoint.findIntervalsInRange(200, 201)).toEqual([intervals[100]]);
    const dense = new IntervalOverlap(intervals.map(x => ({ ...x, begin: 0, end: 1 })));
    expect(dense.getIntervalGroups()).toHaveLength(1);
    expect(dense.findOverlappingIntervals("0")).toHaveLength(5000);
  });

  test("handles an empty collection before and after mutation", () => {
    const overlap = new IntervalOverlap<number>([]);
    expect(overlap.getIntervalGroups()).toEqual([]);
    overlap.addInterval({ id: "a", begin: 0, end: 1 });
    expect(overlap.getIntervalGroups()).toHaveLength(1);
    overlap.removeInterval("a");
    expect(overlap.getIntervalGroups()).toEqual([]);
  });
});
