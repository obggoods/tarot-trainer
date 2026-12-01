# Tarot Trainer 2.0 전환 진단

## 현재 상태

- 분석 시점의 브랜치는 `main`, 기준 커밋은 `6ae8307`이다. 원격 `origin/main`보다 3커밋 앞서 있다. 스테이징된 변경은 없고, 추적 파일 19개와 미추적 파일 20개에 진행 중인 질문 데이터 및 평가 작업이 있다. 이 수치는 이 보고서를 추가하기 전 상태다.
- 카드 매니페스트는 Rider–Waite–Smith 78장을 등록한다. `public/cards`에는 일반 이미지와 원본 156개가 Git에 추적돼 있다. 카드 자산 검사는 78장 모두 통과했다.
- 현재 배포용 문제 검사는 승인된 12개를 모두 통과했다. 과거 브라우저 기록의 실제 내용과 건수는 저장 위치가 브라우저별로 달라 코드에서 확인할 수 없다.

## 실제 실행 경로

| 기능 | 현재 경로와 제약 |
| --- | --- |
| 문제 선택 | [App.tsx](../src/App.tsx#L135) → [getRandomTarotQuestion](../src/data/tarotQuestions.ts#L21) → `generated.json`에서 `approved`와 최근 ID를 기준으로 선택한다. 다음 문제 버튼이 현재 ID를 저장한다. 별도 `GET /api/problems/random`은 같은 선택기를 감싸지만 현재 화면은 브라우저에서 직접 선택한다. |
| 카드와 스프레드 | 문제 레코드가 카드 ID, 정·역방향, 위치를 하나씩 지정한다. [카드 매니페스트](../src/data/tarot/cards/cards-manifest.json), [카드 ID 정규화](../src/lib/tarot/cardId.ts), [카드 의미 조회](../src/lib/tarot/getCard.ts), [카드 이미지](../src/components/TarotCardImage.tsx)를 사용한다. 문제 데이터에 여러 스프레드 이름이 있어도 모델과 화면은 카드 한 장을 표시한다. |
| 리딩 작성 | [AnswerPanel](../src/App.tsx#L341)의 텍스트 하나가 React 상태에 들어간다. 새 문제를 선택하면 비워진다. 텍스트 20자 제한은 AI 제출 조건이다. [현재 힌트](../src/lib/tarot/hintComposer.ts#L10)는 문제 힌트 또는 카드별 의미와 상징 데이터를 화면에서 사용한다. Graph를 쓰는 예전 힌트 함수와 화면 디버그도 일부 남아 있다. |
| 평가 | [제출 핸들러](../src/App.tsx#L180) → [evaluateAnswer](../src/lib/ai/evaluateAnswer.ts) → `VITE_USE_MOCK`에 따라 브라우저 키워드 채점 또는 [서버 요청](../src/lib/ai/serverEvaluator.ts)으로 갈린다. Hono와 Vercel의 `POST /api/evaluate` 모두 [서버 평가](../server/evaluate.ts)와 [Gemini·DeepSeek·OpenAI 연결](../server/evaluationProvider.ts)을 사용한다. 별도의 [문제 생성 CLI](../scripts/generate-tarot-questions.ts)도 Gemini로 초안을 만든다. |
| 학습 기록 | 성공한 평가가 답변과 함께 [오답노트 저장소](../src/lib/storage/wrongNotes.ts)에 들어간다. 키는 `tarot_trainer_wrong_notes`다. 최근 문제 ID는 `tarot_trainer_recent_question_ids`에 보관한다. [Supabase 저장 함수](../server/supabase.ts)는 정의만 있고 현재 저장 경로에서는 호출하지 않는다. |
| PWA | [vite.config.ts](../vite.config.ts)에 앱 매니페스트, 서비스 워커, 카드 캐시, SPA fallback이 있다. API용 프록시와 캐시 규칙은 정적 전환 후 정리 대상이다. |

## 재사용과 정리 범위

| 예상 파일 | 유지하거나 바꿀 내용 |
| --- | --- |
| `src/data/tarotQuestions.ts`, `src/data/tarot/questionValidation.ts`, `src/data/tarot/questions/` | 기존 데이터를 검수 후보로 사용한다. 분야별 원본은 6개 분야 19개이며 모두 입문이다. 배포용 승인 문제 12개는 4개 분야, 입문 10개·중급 2개, 카드 5장을 사용한다. 승인본의 일부 질문과 힌트는 특정 카드나 방향에 종속된다. 카드와 무관한 상황·질문만 일반 연습에 사용하고, 카드에 종속된 것은 맞는 집중 연습에 사용한다. 별도 생성 파일의 기존 초안 100개는 현재 승인 풀 밖에 있다. |
| `src/App.tsx`, `src/components/TarotCardImage.tsx`, `src/index.css` | 질문 카드, 카테고리 표기, 기존 화면 구성, 이미지 확대와 역방향 회전을 재사용한다. AI 제출·대기·점수 패널을 연습 설정, 카드별 입력, 종합 입력, 프롬프트 복사로 바꾼다. |
| `src/types/tarot.ts`, `src/lib/tarot/cardId.ts`, `getCardMeta.ts`, `getCard.ts`, `hintComposer.ts` | 카드 이름·ID·이미지·방향별 의미와 기존 힌트를 유지한다. 연습 문제와 카드 배치를 분리해 1장 또는 순서가 있는 3장을 표현한다. 카드에 종속된 힌트는 맞는 카드·방향에서 사용한다. |
| `src/lib/storage/wrongNotes.ts`, `recentQuestions.ts`, 새 작성 저장 모듈 | 기존 오답노트는 원래 키와 평가 필드를 읽어 종전 기록을 보여준다. 최근 문제 ID 기반 반복 방지를 이어 쓴다. 작성 중인 세션과 편집한 평가 지침은 새 키에 저장한다. 배포 주소와 브라우저 프로필을 유지하면 기존 localStorage에 접근할 수 있다. 주소가 바뀌면 기존 출처의 기록을 옮기는 절차가 별도로 필요하다. |
| 새 질문·추첨 모듈과 새 프롬프트 조립 모듈 | 검수된 상황과 호환 질문을 연결해 브라우저에서 문제를 만들고, 매니페스트에서 카드를 뽑는다. 외부 평가용 텍스트는 현재 세션 정보와 작성 내용, 사용자가 저장한 지침을 사용해 조립한다. 복사 실패 시 같은 텍스트를 수동으로 복사할 수 있게 표시한다. |
| `src/lib/ai/`, `server/evaluate.ts`, `server/evaluationProvider.ts`, `api/evaluate.ts`, AI 생성·평가 스크립트 | API 호출, mock 채점, 피드백 조립, 모델 설정·토큰 계측을 제거 대상으로 둔다. 예전 오답노트가 사용하는 타입과 순수 텍스트 표시 기능은 의존성을 확인해 옮긴다. Concept Engine, Concept Graph, Thinking KB를 새 작성·내보내기 경로에 연결할 필요가 없다. Graph 없이 작동하는 카드 의미·학습 힌트는 유지한다. |
| `server/`, `api/`, `package.json`, `package-lock.json`, `.env.example`, `vite.config.ts`, `tsconfig.node.json`, `vercel.json`, `README.md` | 브라우저 흐름이 갖춰지면 사용처 없는 서버 경로, AI SDK·서버 개발 명령, 예제 환경변수, 프록시 및 API 캐시 설정을 제거한다. Supabase 서버 래퍼의 제거는 기존 DB와 마이그레이션을 변경하지 않고 처리할 수 있다. PWA 설치·오프라인 파일, 카드 자산, 정적 배포 설정을 유지한다. |

## 구현 순서

1. **기준 상태 보존**. 원격보다 앞선 로컬 커밋과 작업 트리의 변경·미추적 데이터를 함께 백업한다. Git 번들과 작업 트리 사본을 검증한 뒤 `feature/tarot-trainer-v2`에서 시작한다. 브라우저 개인 기록은 Git 백업과 별개로 기존 출처에서 접근할 수 있도록 유지한다.
2. **문제와 추첨 분리**. 기존 31개 후보를 재사용해 상담 분야·난이도별로 호환되는 상황과 질문 조합을 소규모로 검수한다. 분야 무작위는 선택 난이도에서 문제를 만들 수 있는 분야를 대상으로 한다. 상급 승인 문제가 현재 없어, 출시 전 기존 상황에 관점 비교나 상충 조건을 추가하는 질문을 소수 검수한다. 지원할 수 없는 조합은 화면에 알려준다.
3. **작성 흐름 완성**. 1카드와 3카드(제안 위치는 현재 상황·장애물·조언)를 제공한다. 한 스프레드 안에서는 같은 카드를 중복 추첨하지 않는다. 집중 카드는 결과에 한 번 넣고 남은 자리는 덱에서 뽑는다. 각 자리의 방향은 따로 정하며 정방향 전용 설정을 우선한다. 현재 문제와 뽑은 카드, 자리별 입력, 종합 입력을 한 작성 세션으로 저장해 새로고침 뒤 그대로 이어 쓴다. 과거 오답노트와 새 리딩 기록을 각각 읽을 수 있게 한다.
4. **평가용 텍스트 내보내기**. 덱, 상담 분야, 내담자 상황, 질문, 스프레드, 자리별 카드 이름·방향·해석, 종합 해석, 평가 지침을 한 번에 복사한다. 사용자가 수정한 지침은 브라우저에 저장한다. 기본 지침은 RWS 정통 의미, 질문·스프레드 적용, 근거 인용, 대안 해석, 과잉 확신을 확인하도록 한다.
5. **AI 경로 정리와 회귀 검증**. 백업에서 옛 데이터를 확인할 수 있는 상태에서 UI의 평가 진입점과 서버 엔드포인트를 끊고, 전역 검색으로 사용처를 확인한 뒤 연결되지 않는 코드를 걷어낸다. 1장·3장 추첨, 카드 중복 금지, 정방향 전용, 집중 카드, 난이도·최근 문제 제한, 재로딩 후 작성 복원, 옛 오답노트 조회, 전체 텍스트 복사를 확인한다. 정적 빌드와 같은 출처에서의 PWA 업데이트, 오프라인 재실행 및 카드 이미지, 연습·복사 중 평가 API 요청이 발생하지 않는 상태를 검증한다.
