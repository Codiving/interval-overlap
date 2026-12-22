export type Interval<T extends Date | number = number, Extra = {}> = {
  begin: T;
  end: T;
  id: string;
} & Extra;

type Bounds = { begin: number | Date; end: number | Date };

export class IntervalOverlap<T extends Date | number = number, Extra = {}> {
  private intervals: Map<string, Interval<T, Extra>> = new Map();
  private groups: Interval<T, Extra>[][] | undefined;

  constructor(initialIntervals: []);
  constructor(initialIntervals: Interval<T, Extra>[]);
  constructor(initialIntervals: Interval<T, Extra>[]) {
    initialIntervals.forEach((interval) => this.addInterval(interval));
  }

  private copyInterval(interval: Interval<T, Extra>): Interval<T, Extra> {
    return {
      ...interval,
      begin: (interval.begin instanceof Date
        ? new Date(interval.begin.getTime())
        : interval.begin) as T,
      end: (interval.end instanceof Date
        ? new Date(interval.end.getTime())
        : interval.end) as T,
    };
  }

  private validateBounds(begin: number | Date, end: number | Date): void {
    const isDate = begin instanceof Date;
    if ((!isDate && typeof begin !== "number") ||
        (isDate ? !(end instanceof Date) : typeof end !== "number")) {
      throw new TypeError("Interval endpoints must both be numbers or both be Dates.");
    }
    const start = begin.valueOf();
    const finish = end.valueOf();
    if (!Number.isFinite(start) || !Number.isFinite(finish)) {
      throw new RangeError("Interval endpoints must be finite numbers or valid Dates.");
    }
    if (start >= finish) {
      throw new RangeError("Interval begin must be less than end.");
    }
    const first = this.intervals.values().next().value;
    if (first !== undefined && (first.begin instanceof Date) !== isDate) {
      throw new TypeError("Interval endpoints must match the collection's endpoint type.");
    }
  }

  private addOrUpdateInterval(interval: Interval<T, Extra>): void {
    if (typeof interval.id !== "string") {
      throw new TypeError("Interval id must be a string.");
    }
    this.validateBounds(interval.begin, interval.end);
    this.intervals.set(interval.id, this.copyInterval(interval));
    this.groups = undefined;
  }

  addInterval(interval: Interval<T, Extra>): void {
    if (this.intervals.has(interval.id)) {
      throw new Error(`Interval with id "${interval.id}" already exists.`);
    }
    this.addOrUpdateInterval(interval);
  }

  removeInterval(id: string): void {
    if (!this.intervals.delete(id)) {
      throw new Error(`Interval with id "${id}" does not exist.`);
    }
    this.groups = undefined;
  }

  updateInterval(updatedInterval: Interval<T, Extra>): void {
    if (!this.intervals.has(updatedInterval.id)) {
      throw new Error(`Interval with id "${updatedInterval.id}" does not exist.`);
    }
    this.addOrUpdateInterval(updatedInterval);
  }

  private isOverlapping(a: Bounds, b: Bounds): boolean {
    return !(a.end <= b.begin || b.end <= a.begin);
  }

  /** Returns the full connected group, including the requested interval. */
  findConnectedIntervals(start: string): Interval<T, Extra>[] {
    if (!this.intervals.has(start)) {
      throw new Error(`Interval with id "${start}" does not exist.`);
    }
    const group = this.getGroups().find((items) => items.some((item) => item.id === start))!;
    return group.map((interval) => this.copyInterval(interval));
  }

  /** Alias for findConnectedIntervals, retained for existing callers. */
  findOverlappingIntervals(start: string): Interval<T, Extra>[] {
    return this.findConnectedIntervals(start);
  }

  /** Returns only intervals that directly overlap the half-open query range. */
  findIntervalsInRange(begin: T, end: T): Interval<T, Extra>[] {
    this.validateBounds(begin, end);
    const result: Interval<T, Extra>[] = [];
    for (const interval of this.intervals.values()) {
      if (this.isOverlapping(interval, { begin, end })) {
        result.push(this.copyInterval(interval));
      }
    }
    return result;
  }

  private getGroups(): Interval<T, Extra>[][] {
    if (this.groups !== undefined) return this.groups;

    const sorted = Array.from(this.intervals.values())
      .sort((a, b) => a.begin.valueOf() - b.begin.valueOf());
    const membership = new Map<string, number>();
    let groupIndex = -1;
    let maxEnd = -Infinity;

    for (const interval of sorted) {
      const begin = interval.begin.valueOf();
      const end = interval.end.valueOf();
      if (groupIndex === -1 || begin >= maxEnd) {
        groupIndex++;
        maxEnd = end;
      } else {
        maxEnd = Math.max(maxEnd, end);
      }
      membership.set(interval.id, groupIndex);
    }

    // Keep query results in insertion order even though grouping uses sorted endpoints.
    const ordered = new Map<number, Interval<T, Extra>[]>();
    for (const interval of this.intervals.values()) {
      const index = membership.get(interval.id)!;
      let group = ordered.get(index);
      if (group === undefined) {
        group = [];
        ordered.set(index, group);
      }
      group.push(interval);
    }
    this.groups = Array.from(ordered.values());
    return this.groups;
  }

  getIntervalGroups(): Interval<T, Extra>[][] {
    return this.getGroups().map((group) => group.map((interval) => this.copyInterval(interval)));
  }

  values(): Interval<T, Extra>[] {
    return Array.from(this.intervals.values(), (interval) => this.copyInterval(interval));
  }
}
