# IntervalOverlap

**English** | [한국어](./README.ko.md)

Store numeric or date intervals, query overlaps, and group intervals connected
through direct or indirect overlaps.

```sh
npm install interval-overlap
```

```ts
import { IntervalOverlap } from "interval-overlap";

const intervals = new IntervalOverlap([
  { id: "a", begin: 0, end: 2 },
  { id: "b", begin: 1, end: 4 },
  { id: "c", begin: 3, end: 5 },
  { id: "d", begin: 5, end: 6 },
]);

intervals.findIntervalsInRange(0, 2).map(x => x.id); // ["a", "b"]
intervals.findConnectedIntervals("a").map(x => x.id); // ["a", "b", "c"]
intervals.getIntervalGroups().map(group => group.map(x => x.id));
// [["a", "b", "c"], ["d"]]
```

## Bounds and IDs

Intervals and query ranges use half-open bounds: `[begin, end)`. Touching
endpoints do not overlap. `begin` must be strictly less than `end`; empty and
reversed ranges throw `RangeError`. Numeric endpoints must be finite, and dates
must be valid.

Both endpoints must use the same type, and all intervals and queries in a
nonempty collection must match that type. Type mismatches throw `TypeError`.
For an empty date collection, use `new IntervalOverlap<Date>([])`.

IDs must be strings; the empty string and names such as `__proto__` are supported.
Duplicate IDs throw in both the constructor and `addInterval`.

## Methods

| Method | Behavior |
| --- | --- |
| `addInterval(interval)` | Add a new interval. Throw if the ID already exists. |
| `updateInterval(interval)` | Replace an existing interval by ID. Throw if missing. |
| `removeInterval(id)` | Remove an interval. Throw if missing. |
| `findIntervalsInRange(begin, end)` | Return intervals directly overlapping the query range. Bounds use the collection's generic type. |
| `findConnectedIntervals(id)` | Return the entire connected group, including the requested interval. Throw if missing. |
| `findOverlappingIntervals(id)` | Alias for `findConnectedIntervals`, kept for existing callers. |
| `getIntervalGroups()` | Return every connected group, including isolated intervals. |
| `values()` | Return every stored interval. |

All results use insertion order. Updates keep an interval's position; removing
and adding it again places it last. Groups are ordered by their first member's
insertion position.

## Ownership and additional fields

Inputs and query results are copied, including `Date` endpoints. Editing their
IDs or endpoints does not change the collection. Use `updateInterval` to change
a stored interval. Additional fields are preserved with a shallow copy: nested
application objects retain their original references.

```ts
const appointments = new IntervalOverlap<Date, { label: string }>([]);
appointments.addInterval({
  id: "meeting",
  begin: new Date("2026-12-22T09:00:00Z"),
  end: new Date("2026-12-22T10:00:00Z"),
  label: "Planning",
});
```

## Performance

Construction takes O(n). Adding, updating, and removing an interval take O(1)
expected time and invalidate cached groups. A range query takes O(n).

The first connected-group query after a change sorts and scans the intervals in
O(n log n), using O(n) space. Later connected-group queries reuse that result:
`findConnectedIntervals` scans up to O(n) members, and `getIntervalGroups` takes
O(n) to copy the output. No pairwise overlap graph is stored.

## Changes in 0.1.0

- Invalid bounds and mixed endpoint types now throw.
- Duplicate constructor IDs now throw instead of overwriting earlier entries.
- Connected-query results now use insertion order rather than traversal order.
- Numeric and date range-query bounds are checked against the collection type.
- `findOverlappingIntervals` still includes indirect connections and the interval itself.

See [the changelog](./CHANGELOG.md) for the release notes.

## Development

```sh
npm ci
npm run check
npm run check:package
```

The checks run TypeScript validation (including API type assertions), Jest, and
CJS/ESM/declaration builds. Seeded mutation tests compare numeric and Date
collections with a separate pairwise connectivity model.

`check:package` creates a tarball, installs it in a temporary project, and checks
CJS/ESM loading and TypeScript declarations. Packing builds `dist` automatically;
publishing also runs the type checks and tests first.
