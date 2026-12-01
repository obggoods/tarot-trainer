# Tarot Trainer

Rider–Waite–Smith 타로 리딩을 직접 작성하는 개인용 연습 앱입니다. 문제를 생성하고 카드를 뽑아 리딩을 작성한 뒤, 평가용 텍스트를 복사해 ChatGPT에 붙여넣을 수 있습니다. 리딩과 평가 지침은 브라우저에 저장됩니다.

## Local Development

```bash
npm install
npm run dev
```

기본 개발 서버:

- Client: `http://127.0.0.1:5175`

연습 기능은 브라우저에서 실행됩니다. `npm run test:practice`로 추첨, 작성 복원, 복사 형식을 검증할 수 있습니다.

개발/PWA 실행 중 생성될 수 있는 `dev-dist/`는 service worker 관련 개발 산출물이며 Git 관리 대상이 아닙니다.

같은 Wi-Fi의 모바일 기기에서 테스트하려면 Vite client를 외부 접속 가능하게 별도로 실행합니다.

```bash
npx vite --host 0.0.0.0 --port 5176 --strictPort
```

그다음 모바일 브라우저에서 `http://<PC_LAN_IP>:5176`으로 접속합니다.

저장된 리딩은 브라우저와 주소(호스트·포트)별로 보관됩니다. 같은 기기에서 이어 쓰려면 같은 주소로 접속하세요. 모바일에서 LAN의 HTTP 주소로 접속할 때 자동 복사가 제한되면 화면에 표시되는 텍스트를 복사하세요.

설치형 PWA를 로컬에서 점검하려면 `npm run build` 후 `npm run preview`를 실행하고 터미널에 표시된 주소로 접속합니다. 업데이트가 표시되지 않으면 온라인 상태에서 앱을 다시 열거나 새로고침하세요.

## 기존 v1 평가 서버 설정

아래 서버 설정과 평가 관련 명령은 보존된 v1 평가 코드용입니다. 2.0 연습 화면에는 환경변수가 필요하지 않습니다.

`.env.example`을 `.env.local`로 복사한 뒤 필요한 값을 채웁니다.

```bash
DEEPSEEK_API_KEY=
DEEPSEEK_MODEL=deepseek-flash
AI_PROVIDER=gemini
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.6-flash
OPENAI_API_KEY=
OPENAI_MODEL=
VITE_USE_MOCK=false
```

환경변수 설명:

- `AI_PROVIDER`는 운영 평가의 서버 기본값을 선택합니다. `gemini`, `openai`, `deepseek`를 지원합니다. 개발 화면의 모델 선택은 해당 요청에 적용됩니다.
- Gemini는 `GEMINI_API_KEY`를 사용합니다. `GEMINI_MODEL`에 `gemini-3.6-flash` 또는 `gemini-3.1-pro-preview`를 설정할 수 있습니다.
- OpenAI는 `OPENAI_API_KEY`와 JSON 모드를 지원하는 Chat Completions 모델을 `OPENAI_MODEL`에 지정해야 합니다.
- DeepSeek는 `DEEPSEEK_API_KEY`를 사용하며, `DEEPSEEK_MODEL`을 비워두면 `deepseek-flash`를 사용합니다. 기존 환경에 `deepseek-chat`이 지정되어 있으면 공식 지원 ID로 갱신합니다. [DeepSeek API 모델](https://api-docs.deepseek.com/)
- `VITE_USE_MOCK`은 `true`일 때 브라우저에서 mock evaluator를 사용합니다. 실제 AI 채점은 `false`로 설정해야 합니다.

모든 API 키는 서버 환경변수로 설정합니다. 실제 AI 호출은 `/api/evaluate`에서 처리합니다.

## 평가 회귀 검증

```powershell
node --import tsx --test scripts/test-semantic-evaluation.ts
node --import tsx scripts/compare-tarot-evaluation.ts legacy
node --import tsx scripts/compare-tarot-evaluation.ts legacy gemini-pro gemini-flash openai deepseek --jobs=2 | Out-File -Encoding utf8 reports/ai-evaluation-comparison.json
node --import tsx scripts/compare-tarot-evaluation.ts --blind=reports/ai-evaluation-comparison.json
```

비교 스크립트는 합성 답변 40개를 사용합니다. 실모델 실행에는 해당 Provider 키가 필요합니다. `--case=S7-`로 카드나 사례 ID를 좁히고, `--repeat=3`으로 점수 변동을 측정할 수 있습니다. `--blind`는 이미 저장된 결과에서 모델 이름을 가린 채 검수 ID와 평가를 출력합니다. [평가 진단과 검수 기준](reports/ai-evaluation-diagnosis.md)

## Build

```bash
npm run build
npm run lint
```

## PWA Service Worker Notes

Development mode does not register the PWA service worker. If localhost still shows the offline page after a PWA configuration change, clear the old browser state:

1. Open DevTools.
2. Go to Application -> Service Workers.
3. Click Unregister for the localhost service worker.
4. Go to Cache Storage and delete localhost-related caches.
5. Refresh the page.

The SPA navigation fallback must point to `/index.html`. Do not use `/offline.html` as the general navigation fallback, because it can replace the online app shell with the offline page.

## AI Quality Test

새 카드 의미, `question_contexts`, `training_hints`를 추가한 뒤에는 반드시 AI 품질 테스트를 실행합니다.

```bash
npm run test:ai-quality
```

이 테스트는 현재 v2 품질 검증 대상 카드의 Analysis → Feedback 흐름을 자동으로 만들고 다음 항목을 검사합니다.

- `selectedMeaning`이 `question_contexts.selected_meaning`과 맞는지
- `realWorldIssue`가 실제 장면으로 작성됐는지
- `concreteChecks`가 충분하고 추상어만 남지 않았는지
- Feedback에 금지 문장이나 과도한 반복이 없는지
- 정통 해설, 상담 예시, 모범 답안, 오답노트가 서로 다른 역할을 하는지
- 힌트 본문과 `answer_seed`가 학습에 충분한지

테스트가 끝나면 `reports/ai-quality-report.md`가 자동 생성됩니다. FAIL이 있는 카드는 원인을 수정한 뒤 다시 실행하고, PASS가 되어야 Merge합니다.

## Semantic Regression Test

프롬프트나 모델을 바꾼 뒤 핵심 의미가 다른 표현으로 유지되는지 확인하려면 semantic regression test를 실행합니다.

```bash
npm run test:ai-regression
```

이 테스트는 `requiredReasoning`과 `requiredChecks`를 검사할 때 단순 문자열 포함이 아니라 `src/data/testing/semanticAliases.json`의 alias까지 함께 봅니다. 예를 들어 `정보 비대칭`은 `정보 공유 부족`, `불투명한 정보`, `조건을 숨김` 같은 표현으로 나와도 같은 개념으로 PASS 처리됩니다.

테스트가 끝나면 `reports/ai-regression-report.md`가 자동 생성되며 다음 항목을 확인할 수 있습니다.

- Semantic Score
- Matched Concepts
- Matched Aliases
- Missing Concepts
- Missing Checks

금지 문장 검사와 섹션 유사도 검사는 기존과 동일하게 유지됩니다.

표준 카드 확장 절차:

1. 카드 의미 JSON 작성
2. `question_contexts` 작성
3. `training_hints` 작성
4. `npm run validate:meanings`
5. `npm run build`
6. `npm run test:ai-quality`
7. `npm run test:ai-regression`
8. PASS 확인 후 다음 카드 작업

## Tarot Concept Engine

Tarot Trainer v2는 장기적으로 AI가 의미를 기억하는 구조가 아니라, 엔진이 의미를 선택하고 AI가 설명하는 구조를 사용합니다.

```text
Card
↓
Concept
↓
Question Rule
↓
Resolver
↓
Analysis
↓
Feedback
```

MVP 데이터는 다음 파일에 있습니다.

- `src/data/tarot/concepts/tarotConcepts.json`: 공통 의미 사전
- `src/data/tarot/concepts/cardConceptMap.json`: 카드/정역별 Concept ID 매핑
- `src/data/tarot/concepts/questionConceptRules.json`: 질문축별 우선 Concept 규칙
- `src/lib/tarot/conceptResolver.ts`: 카드, 정역, 질문축을 받아 최종 개념과 확인 항목을 선택

Analysis Prompt에는 `question_contexts`, `training_hints`, aliases, definition, bad_readings 전체를 보내지 않습니다. Resolver가 선택한 `selectedConcepts`, `realWorldIssues`, `concreteChecks`만 전달해 토큰을 줄이고 의미 선택을 코드에서 통제합니다.

새 Concept, 카드 매핑, 질문 규칙을 추가한 뒤에는 반드시 검증합니다.

```bash
npm run validate:concepts
npm run validate:meanings
npm run test:ai-quality
npm run test:ai-regression
npm run build
```

`npm run validate:concepts`는 Concept ID 중복, Card Map 참조, Question Rule 참조, Resolver 동작을 검사하고 `reports/prompt-token-optimization.md`에 프롬프트 토큰 절감 리포트를 생성합니다.

## Tarot Thinking Knowledge Base

Tarot Thinking Knowledge Base는 카드 의미 DB가 아니라 AI가 질문 앞에서 어떤 순서로 사고해야 하는지를 저장하는 foundation 데이터입니다.

```text
Question
↓
Thinking Guide
↓
Meaning JSON
↓
User Answer
↓
Prompt
```

v1 foundation은 전체 78장이 아니라 대표 5장만 포함합니다.

- 바보: `major_00_fool`
- 마법사: `major_01_magician`
- 운명의 수레바퀴: `major_10_wheel_of_fortune`
- 컵 2: `cups_02`
- 완드 9: `wands_09`

데이터와 helper 위치:

- `src/data/tarot/thinking/tarotThinkingGuides.json`
- `src/lib/tarot/thinking/types.ts`
- `src/lib/tarot/thinking/getThinkingGuide.ts`
- `src/lib/tarot/thinking/buildThinkingGuide.ts`

중요: 이 데이터는 AI가 최종 정답으로 사용하는 데이터가 아니라 사람이 검수할 초안입니다. 프로젝트의 핵심 자산은 JSON 파일 자체가 아니라, 검수하며 다듬는 Rider-Waite 질문 중심 해석 철학입니다.

검증:

```bash
npm run validate:thinking
```

`validate:thinking`은 v1 범위가 정확히 5장인지, 필수 thinking 필드가 채워졌는지, prompt payload로 변환 가능한지 검사합니다. 이 단계에서는 절대 78장 전체로 확장하지 않습니다.

### Thinking KB DeepSeek Injection Test

Thinking KB is now tested at the prompt boundary before expanding beyond the first 5 cards.

```bash
npm run test:thinking-kb
```

This test checks:

- The 5 Thinking KB cards inject `[THINKING GUIDE]` into the correction prompt used by DeepSeek.
- The compatibility analysis prompt receives the same guide.
- Non-KB cards do not receive a fake Thinking Guide and continue through Graph/meaning fallback.
- Question-first prompt rules are present, including openings such as "이 질문에서 가장 먼저 봐야 하는 것은...".
- Graph Resolver payload remains present beside the Thinking Guide.

Live DeepSeek sampling is optional because it uses the real API:

```bash
DEEPSEEK_THINKING_LIVE=true npm run test:thinking-kb
```

The result is written to `reports/thinking-kb-injection-report.md`. PASS means the guide is injected and structurally usable; it does not mean the interpretation philosophy is final. The Thinking KB remains a human-review draft.

## Vercel Deployment

Vercel에서 Git repository를 Import한 뒤 아래 설정을 사용합니다.

- Framework Preset: `Vite`
- Build Command: `npm run build`
- Output Directory: `dist`
- Install Command: `npm install`

Vercel Production/Preview에 `AI_PROVIDER`와 선택한 Provider의 서버 키를 설정합니다. 실제 채점에는 프런트엔드 빌드에 `VITE_USE_MOCK=false`가 필요합니다. 개별 모델 설정은 [Environment Variables](#environment-variables)를 참고하세요.

`vercel.json`에는 `/api/*`를 제외한 모든 경로를 `index.html`로 보내는 SPA fallback rewrite가 포함되어 있습니다.

## API

- `POST /api/evaluate`: 답변 채점
- `GET /api/problems/random`: 랜덤 문제 조회

## Supabase

현재 MVP의 오답노트는 `localStorage`를 사용합니다.

향후 Supabase 저장을 활성화할 때는 `supabase/schema.sql`을 Supabase SQL editor에서 실행해 `reading_attempts` 테이블을 생성합니다.

## Graph-first Standard

새 카드 추가의 기본 작업 단위는 `question_contexts`/`training_hints`가 아니라 Concept Graph입니다.

1. `tarotConcepts.json`에 재사용 가능한 concept을 추가합니다.
2. `cardConceptMap.json`에 카드 정/역방향 concept ID를 연결합니다.
3. `questionConceptRules.json`과 `questionGraphRules.json`에서 질문축 우선순위를 보강합니다.
4. `npm run validate:graph`
5. `npm run validate:concepts`
6. `npm run test:graph-only`
7. `npm run test:ai-quality`
8. `npm run test:ai-regression`
9. `npm run build`

`question_contexts`와 `training_hints`는 삭제하지 않지만 legacy fallback 데이터입니다. Graph Resolver가 비어 있거나 `recommendedChecks`가 2개 미만인 예외 케이스에서만 보조 입력으로 사용합니다.
