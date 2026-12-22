# IntervalOverlap

[English](./README.md) | **한국어**

숫자나 날짜로 표현한 구간을 저장하고, 겹치는 구간을 조회하거나 직접·간접으로 연결된 구간을 그룹으로 묶습니다.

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

## 구간 경계와 ID

구간과 조회 범위는 시작점을 포함하고 끝점을 제외하는 `[begin, end)`로 처리합니다. 끝과 시작이 맞닿기만 하면 겹치지 않습니다. `begin`은 반드시 `end`보다 작아야 하며, 길이가 0이거나 순서가 뒤집힌 구간은 `RangeError`를 던집니다. 숫자는 유한한 값이어야 하고, 날짜는 유효한 `Date`여야 합니다.

시작점과 끝점은 같은 타입이어야 합니다. 데이터가 있는 컬렉션에서는 모든 구간과 조회 범위의 타입도 일치해야 합니다. 타입이 다르면 `TypeError`를 던집니다. 날짜를 담을 빈 컬렉션은 `new IntervalOverlap<Date>([])`로 만듭니다.

ID는 문자열이어야 합니다. 빈 문자열과 `__proto__` 같은 이름도 사용할 수 있습니다. 생성자와 `addInterval` 모두 중복 ID가 있으면 예외를 던집니다.

## 메서드

| 메서드 | 동작 |
| --- | --- |
| `addInterval(interval)` | 새 구간을 추가합니다. 같은 ID가 있으면 예외를 던집니다. |
| `updateInterval(interval)` | ID로 기존 구간을 찾아 교체합니다. 해당 ID가 없으면 예외를 던집니다. |
| `removeInterval(id)` | 구간을 삭제합니다. 해당 ID가 없으면 예외를 던집니다. |
| `findIntervalsInRange(begin, end)` | 조회 범위와 직접 겹치는 구간을 반환합니다. 인자는 컬렉션의 제네릭 타입을 따릅니다. |
| `findConnectedIntervals(id)` | 지정한 구간을 포함해 직접·간접으로 연결된 그룹 전체를 반환합니다. 해당 ID가 없으면 예외를 던집니다. |
| `findOverlappingIntervals(id)` | 기존 호출과의 호환성을 위한 `findConnectedIntervals`의 별칭입니다. |
| `getIntervalGroups()` | 다른 구간과 겹치지 않는 단독 구간을 포함해 모든 연결 그룹을 반환합니다. |
| `values()` | 저장된 모든 구간을 반환합니다. |

조회 결과는 삽입 순서를 따릅니다. 구간을 수정해도 위치는 유지되며, 삭제한 뒤 다시 추가하면 마지막에 놓입니다. 그룹 간 순서는 각 그룹에서 가장 먼저 삽입된 구간을 기준으로 정합니다.

## 객체 복사와 추가 필드

입력과 조회 결과는 `Date` 경계값까지 복사합니다. 전달하거나 반환받은 객체의 ID나 경계값을 수정해도 컬렉션 내부의 구간은 바뀌지 않습니다. 저장된 구간은 `updateInterval`로 수정합니다. 추가 필드는 얕게 복사하므로, 그 안의 중첩 객체는 기존 참조를 유지합니다.

```ts
const appointments = new IntervalOverlap<Date, { label: string }>([]);
appointments.addInterval({
  id: "meeting",
  begin: new Date("2026-12-22T09:00:00Z"),
  end: new Date("2026-12-22T10:00:00Z"),
  label: "Planning",
});
```

## 성능

초기화는 O(n)입니다. 구간 추가·수정·삭제는 평균 O(1)이며, 기존 그룹 캐시를 무효화합니다. 범위 조회는 O(n)입니다.

데이터 변경 후 처음 연결 그룹을 조회할 때 구간을 정렬하고 순회하므로 O(n log n)의 시간과 O(n)의 공간을 사용합니다. 이후에는 계산한 그룹을 재사용합니다. `findConnectedIntervals`는 최대 O(n)개의 구간을 확인하고, `getIntervalGroups`는 결과 복사에 O(n)이 걸립니다. 구간 쌍마다 겹침을 기록하는 그래프는 저장하지 않습니다.

## 0.1.0 변경 사항

- 유효하지 않은 경계값과 혼합된 경계 타입은 예외를 던집니다.
- 생성자의 중복 ID는 이전 값을 덮어쓰는 대신 예외를 던집니다.
- 연결 그룹 조회 결과를 탐색 순서 대신 삽입 순서로 반환합니다.
- 숫자·날짜 범위 조회 인자의 타입을 컬렉션 타입에 맞게 검사합니다.
- `findOverlappingIntervals`는 기존과 같이 간접 연결과 자기 자신을 포함합니다.

릴리스 내역은 [변경 기록](./CHANGELOG.md)에서도 확인할 수 있습니다.

## 개발

```sh
npm ci
npm run check
npm run check:package
```

API 타입 검증을 포함한 TypeScript 검사, Jest 테스트, CJS·ESM·타입 선언 파일 빌드를 실행합니다. 고정 시드를 사용하는 테스트에서는 구간을 추가·수정·삭제하며 숫자·날짜 컬렉션의 결과를 별도의 구간 쌍 비교 구현과 대조합니다.

`check:package`는 배포용 tarball을 만들어 임시 프로젝트에 설치하고, CJS·ESM 로딩과 TypeScript 타입 선언을 검사합니다. 패키징할 때 `dist`를 자동으로 빌드하며, 배포할 때는 타입 검사와 테스트도 먼저 실행합니다.
