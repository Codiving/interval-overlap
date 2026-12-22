import { IntervalOverlap } from "..";

describe("empty interval IDs", () => {
  const empty = { id: "", begin: 0, end: 2 };
  const bridge = { id: "bridge", begin: 1, end: 4 };
  const last = { id: "last", begin: 3, end: 5 };

  test("groups intervals when the first ID is empty", () => {
    const overlap = new IntervalOverlap([empty, bridge, last]);
    expect(overlap.getIntervalGroups()).toEqual([[empty, bridge, last]]);
  });

  test("traverses an empty ID from either end of a connected group", () => {
    const overlap = new IntervalOverlap([empty, bridge, last]);
    expect(overlap.findOverlappingIntervals("")).toEqual([empty, bridge, last]);
    expect(overlap.findOverlappingIntervals("last")).toEqual([empty, bridge, last]);
  });

  test("includes empty IDs in range queries", () => {
    const overlap = new IntervalOverlap([empty, bridge]);
    expect(overlap.findIntervalsInRange(0, 1)).toEqual([empty]);
  });

  test("throws when an empty ID does not exist", () => {
    expect(() => new IntervalOverlap([]).findOverlappingIntervals(""))
      .toThrow('Interval with id "" does not exist.');
  });

  test("updates and removes intervals with empty IDs", () => {
    const overlap = new IntervalOverlap([empty, bridge]);
    const updated = { ...empty, begin: 10, end: 12 };
    overlap.updateInterval(updated);
    expect(overlap.getIntervalGroups()).toEqual([[updated], [bridge]]);
    overlap.removeInterval("");
    expect(overlap.getIntervalGroups()).toEqual([[bridge]]);
  });
});
