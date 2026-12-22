import { Interval, IntervalOverlap } from "..";

function expectedGroups(items: Interval[]): Interval[][] {
  const remaining = new Set(items.map(item => item.id));
  const groups: Interval[][] = [];
  for (const first of items) {
    if (!remaining.has(first.id)) continue;
    const connected = new Set([first.id]);
    const queue = [first];
    remaining.delete(first.id);
    for (let i = 0; i < queue.length; i++) {
      const current = queue[i];
      for (const candidate of items) {
        if (remaining.has(candidate.id) &&
            Math.max(current.begin, candidate.begin) < Math.min(current.end, candidate.end)) {
          remaining.delete(candidate.id);
          connected.add(candidate.id);
          queue.push(candidate);
        }
      }
    }
    groups.push(items.filter(item => connected.has(item.id)));
  }
  return groups;
}

function asDate(item: Interval): Interval<Date> {
  return { ...item, begin: new Date(item.begin), end: new Date(item.end) };
}

describe("mutation regression", () => {
  test.each([42, 12345, 67890])("matches a pairwise model for numeric and Date intervals (seed %s)", (seed) => {
    const random = (limit: number) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed % limit;
    };
    const ids = ["", "__proto__", "constructor", "0", "a", "b", "c", "d", "e", "f"];
    const model = new Map<string, Interval>();
    const numeric = new IntervalOverlap<number>([]);
    const dates = new IntervalOverlap<Date>([]);

    for (let step = 0; step < 200; step++) {
      const id = ids[random(ids.length)];
      const begin = random(50) - 25;
      const item = { id, begin, end: begin + 1 + random(15) };
      const operation = random(3);
      if (operation === 0) {
        if (model.has(id)) {
          expect(() => numeric.addInterval(item)).toThrow();
          expect(() => dates.addInterval(asDate(item))).toThrow();
        } else {
          numeric.addInterval(item);
          dates.addInterval(asDate(item));
          model.set(id, item);
        }
      } else if (operation === 1) {
        if (model.has(id)) {
          numeric.updateInterval(item);
          dates.updateInterval(asDate(item));
          model.set(id, item);
        } else {
          expect(() => numeric.updateInterval(item)).toThrow();
          expect(() => dates.updateInterval(asDate(item))).toThrow();
        }
      } else if (model.has(id)) {
        numeric.removeInterval(id);
        dates.removeInterval(id);
        model.delete(id);
      } else {
        expect(() => numeric.removeInterval(id)).toThrow();
        expect(() => dates.removeInterval(id)).toThrow();
      }

      const items = Array.from(model.values());
      const groups = expectedGroups(items);
      expect(numeric.values()).toEqual(items);
      expect(dates.values()).toEqual(items.map(asDate));
      expect(numeric.getIntervalGroups()).toEqual(groups);
      expect(dates.getIntervalGroups()).toEqual(groups.map(group => group.map(asDate)));
      // Exercise cached results as well as the first query after each mutation.
      expect(numeric.getIntervalGroups()).toEqual(groups);
      expect(dates.getIntervalGroups()).toEqual(groups.map(group => group.map(asDate)));
      for (const group of groups) {
        for (const member of group) {
          expect(numeric.findConnectedIntervals(member.id)).toEqual(group);
          expect(dates.findConnectedIntervals(member.id)).toEqual(group.map(asDate));
        }
      }
      const queryBegin = random(60) - 30;
      const queryEnd = queryBegin + 1 + random(20);
      const expectedRange = items.filter(item =>
        Math.max(item.begin, queryBegin) < Math.min(item.end, queryEnd));
      expect(numeric.findIntervalsInRange(queryBegin, queryEnd)).toEqual(expectedRange);
      expect(dates.findIntervalsInRange(new Date(queryBegin), new Date(queryEnd)))
        .toEqual(expectedRange.map(asDate));
    }
  });
});
