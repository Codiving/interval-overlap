import { IntervalOverlap } from "..";

describe("interval ownership", () => {
  test.each(["constructor", "add", "update"])("copies %s input", (operation) => {
    const input = { id: "a", begin: 1, end: 3 };
    const other = { id: "b", begin: 2, end: 4 };
    const overlap = new IntervalOverlap(operation === "constructor" ? [input, other] : [other]);
    if (operation === "add") overlap.addInterval(input);
    if (operation === "update") {
      overlap.addInterval({ ...input, begin: 10, end: 12 });
      overlap.updateInterval(input);
    }
    input.id = "changed";
    input.begin = 10;
    input.end = 12;
    expect(overlap.findOverlappingIntervals("a").map(x => x.id).sort()).toEqual(["a", "b"]);
    expect(overlap.findIntervalsInRange(1, 2)).toEqual([{ id: "a", begin: 1, end: 3 }]);
  });

  test.each(["values", "overlaps", "range", "groups"])("copies %s output", (method) => {
    const original = { id: "a", begin: 1, end: 3 };
    const overlap = new IntervalOverlap([original]);
    const results = method === "values" ? overlap.values()
      : method === "overlaps" ? overlap.findOverlappingIntervals("a")
      : method === "range" ? overlap.findIntervalsInRange(1, 2)
      : overlap.getIntervalGroups()[0];
    results[0].id = "changed";
    results[0].begin = 10;
    results[0].end = 12;
    results.length = 0;
    expect(overlap.values()).toEqual([original]);
    expect(overlap.findOverlappingIntervals("a")).toEqual([original]);
  });

  test("copies Date endpoints on input and every query output", () => {
    const input = { id: "a", begin: new Date(1000), end: new Date(3000) };
    const overlap = new IntervalOverlap([input]);
    input.begin.setTime(10000);
    input.end.setTime(12000);
    const outputs = [overlap.values(), overlap.findOverlappingIntervals("a"),
      overlap.findIntervalsInRange(new Date(1000), new Date(2000)), overlap.getIntervalGroups()[0]];
    for (const result of outputs) {
      expect(result[0].begin.getTime()).toBe(1000);
      result[0].begin.setTime(20000);
      result[0].end.setTime(22000);
    }
    expect(overlap.values()).toEqual([{ id: "a", begin: new Date(1000), end: new Date(3000) }]);
  });

  test("preserves additional fields without cloning application objects", () => {
    const metadata = { label: "meeting", callback: () => "ok" };
    const overlap = new IntervalOverlap([{ id: "a", begin: 1, end: 3, metadata }]);
    expect(overlap.values()[0].metadata).toBe(metadata);
    expect(overlap.values()[0].metadata.callback()).toBe("ok");
  });
});
