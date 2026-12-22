# Changelog

## 0.1.0

### English

- Fix group-query hangs with empty IDs and range-query errors with `__proto__` IDs.
- Copy stored and returned intervals, including Date endpoints, to prevent external changes from affecting internal state. Nested application fields still share references.
- Replace the pairwise overlap graph with cached groups computed by sorting and scanning. Construction takes O(n), the first group query after a change takes O(n log n), and range queries take O(n).
- Add `findConnectedIntervals(id)`. Keep `findOverlappingIntervals(id)` as an alias that includes indirect connections and the requested interval itself.
- Fix type inference for empty collections and check query-bound types against the collection type.
- Add a Korean README with language links in both documents.
- Build before packing and run type checks and tests before publishing. Verify the packed package in a separate consumer project.

#### Compatibility changes

- Query results use insertion order instead of graph traversal order.
- Empty or reversed bounds, non-finite numbers, invalid dates, and mixed endpoint types throw.
- Duplicate constructor IDs throw instead of overwriting earlier entries.
- Inputs and query results no longer provide mutable access to stored IDs and endpoints. Use `updateInterval` to change an interval.

### 한국어

- 빈 ID로 그룹을 조회할 때의 무한 루프와 `__proto__` ID로 범위를 조회할 때의 오류를 수정했습니다.
- 저장·반환하는 구간은 Date 경계값까지 복사해 외부 변경이 내부 상태에 영향을 주지 않도록 했습니다. 추가 필드의 중첩 객체는 기존 참조를 유지합니다.
- 구간 쌍별 겹침 그래프를 정렬·순회 기반의 그룹 캐시로 교체했습니다. 초기화는 O(n), 데이터 변경 후 첫 그룹 조회는 O(n log n), 범위 조회는 O(n)입니다.
- `findConnectedIntervals(id)`를 추가했습니다. 기존 `findOverlappingIntervals(id)`는 간접 연결과 자기 자신을 포함하는 별칭으로 유지합니다.
- 빈 컬렉션의 타입 추론을 수정하고 조회 범위의 타입을 컬렉션 타입에 맞게 검사합니다.
- 한국어 README와 두 문서의 언어 전환 링크를 추가했습니다.
- 패키징 전에 빌드하고, 배포 전에는 타입 검사와 테스트를 실행합니다. 실제 배포 패키지는 별도의 설치 프로젝트에서 검증합니다.

#### 호환성 변경

- 조회 결과를 그래프 탐색 순서 대신 삽입 순서로 반환합니다.
- 길이 0 또는 역전 구간, 유한하지 않은 숫자, 유효하지 않은 날짜, 혼합된 경계 타입은 예외를 던집니다.
- 생성자의 중복 ID는 이전 값을 덮어쓰는 대신 예외를 던집니다.
- 입력·조회 결과를 수정해도 저장된 ID와 경계값은 바뀌지 않습니다. 구간 수정에는 `updateInterval`을 사용합니다.
