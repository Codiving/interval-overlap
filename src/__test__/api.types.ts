import { Interval, IntervalOverlap } from "..";

// Checked by tsc; these calls are not executed.
function checkApiTypes() {
  const empty = new IntervalOverlap([]);
  empty.addInterval({ id: "a", begin: 1, end: 2 });
  const numbers: Interval<number>[] = empty.findIntervalsInRange(0, 3);
  // @ts-expect-error Numeric collections require numeric query bounds.
  empty.findIntervalsInRange(new Date(0), new Date(3));
  // @ts-expect-error Numeric collections reject Date intervals.
  empty.addInterval({ id: "date", begin: new Date(0), end: new Date(3) });

  const dates = new IntervalOverlap([{ id: "date", begin: new Date(0), end: new Date(3) }]);
  const dateResults: Interval<Date>[] = dates.findIntervalsInRange(new Date(0), new Date(3));
  // @ts-expect-error Date collections require Date query bounds.
  dates.findIntervalsInRange(0, 3);
  // @ts-expect-error Date collections reject mixed query bounds.
  dates.findIntervalsInRange(new Date(0), 3);

  const custom = new IntervalOverlap([{ id: "custom", begin: 0, end: 3, label: "meeting" }]);
  const label: string = custom.values()[0].label;
  const connectedLabel: string = custom.findConnectedIntervals("custom")[0].label;
  // @ts-expect-error Inferred application fields are required when adding intervals.
  custom.addInterval({ id: "missing-label", begin: 3, end: 4 });

  const explicit = new IntervalOverlap<Date, { label: string }>([]);
  explicit.addInterval({ id: "explicit", begin: new Date(0), end: new Date(3), label });
  return { numbers, dateResults, connectedLabel };
}
