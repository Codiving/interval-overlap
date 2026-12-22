import { IntervalOverlap } from "..";

describe("interval validation", () => {
  test.each([
    [2, 2], [3, 1], [NaN, 3], [1, NaN], [-Infinity, 3], [1, Infinity],
  ])("rejects invalid numeric bounds %s, %s without changing state", (begin, end) => {
    const valid = { id: "a", begin: 0, end: 4 };
    const invalid = { id: "a", begin, end };
    const overlap = new IntervalOverlap([valid]);
    const before = overlap.getIntervalGroups();
    expect(() => new IntervalOverlap([invalid])).toThrow(RangeError);
    expect(() => overlap.addInterval({ ...invalid, id: "b" })).toThrow(RangeError);
    expect(() => overlap.updateInterval(invalid)).toThrow(RangeError);
    expect(() => overlap.findIntervalsInRange(begin, end)).toThrow(RangeError);
    expect(overlap.values()).toEqual([valid]);
    expect(overlap.getIntervalGroups()).toEqual(before);
  });

  test.each([
    [new Date(NaN), new Date(3)], [new Date(1), new Date(NaN)],
    [new Date(2), new Date(2)], [new Date(3), new Date(1)],
  ])("rejects invalid date bounds without changing state", (begin, end) => {
    const valid = { id: "a", begin: new Date(0), end: new Date(4) };
    const invalid = { id: "a", begin, end };
    const overlap = new IntervalOverlap([valid]);
    expect(() => new IntervalOverlap([invalid])).toThrow(RangeError);
    expect(() => overlap.addInterval({ ...invalid, id: "b" })).toThrow(RangeError);
    expect(() => overlap.updateInterval(invalid)).toThrow(RangeError);
    expect(() => overlap.findIntervalsInRange(begin, end)).toThrow(RangeError);
    expect(overlap.values()).toEqual([valid]);
  });

  test.each([
    [1, new Date(3)], [new Date(1), 3], ["1", 3], [null, 3], [1, null],
  ])("rejects endpoint type mismatches at runtime", (begin, end) => {
    const overlap = new IntervalOverlap<number>([]);
    const invalid: any = { id: "a", begin, end };
    expect(() => new IntervalOverlap([invalid])).toThrow(TypeError);
    expect(() => overlap.addInterval(invalid)).toThrow(TypeError);
    expect(() => overlap.findIntervalsInRange(begin as any, end as any)).toThrow(TypeError);
    expect(overlap.values()).toEqual([]);
  });

  test("requires the same endpoint type throughout a collection and its queries", () => {
    const number = { id: "a", begin: 1, end: 3 };
    const date = { id: "b", begin: new Date(1), end: new Date(3) };
    const overlap = new IntervalOverlap<number | Date>([number]);
    expect(() => overlap.addInterval(date)).toThrow(TypeError);
    expect(() => overlap.updateInterval({ ...date, id: "a" })).toThrow(TypeError);
    expect(() => overlap.findIntervalsInRange(date.begin, date.end)).toThrow(TypeError);
    expect(() => new IntervalOverlap<number | Date>([number, date])).toThrow(TypeError);
    const dates = new IntervalOverlap<number | Date>([date]);
    expect(() => dates.addInterval(number)).toThrow(TypeError);
    expect(() => dates.findIntervalsInRange(1, 3)).toThrow(TypeError);
    expect(overlap.values()).toEqual([number]);
  });

  test("accepts negative values, fractions, valid dates, and touching endpoints", () => {
    const a = { id: "a", begin: -1.5, end: 0 };
    const b = { id: "b", begin: 0, end: 0.5 };
    const overlap = new IntervalOverlap([a, b]);
    expect(overlap.getIntervalGroups()).toEqual([[a], [b]]);
    expect(overlap.findIntervalsInRange(0, 0.1)).toEqual([b]);
    const date = { id: "date", begin: new Date(-1000), end: new Date(0) };
    expect(new IntervalOverlap([date]).findIntervalsInRange(new Date(-500), new Date(0))).toEqual([date]);
  });

  test("rejects invalid IDs while allowing the empty string", () => {
    const overlap = new IntervalOverlap<number>([]);
    expect(() => overlap.addInterval({ id: 1, begin: 0, end: 1 } as any)).toThrow(TypeError);
    overlap.addInterval({ id: "", begin: 0, end: 1 });
    expect(overlap.getIntervalGroups()).toEqual([[{ id: "", begin: 0, end: 1 }]]);
  });
});
