import { consultationQuestions, tarotQuestions } from "./tarotQuestions";
import type { ConsultationPersona, Orientation, TarotCategory, TarotQuestion } from "../types/tarot";

export const practiceCategories = {
  love: "연애", crush: "짝사랑·썸", reunion: "재회", new_connection: "새로운 인연",
  career: "직업", job_search: "취업", job_change: "이직", business: "사업",
  money: "금전", relationship: "인간관계", self_exploration: "자기 탐색", health: "생활과 건강",
  family: "가족", path: "진로", exam: "시험", general: "종합",
} satisfies Record<TarotCategory | "new_connection" | "job_search" | "self_exploration", string>;

export type PracticeCategory = keyof typeof practiceCategories;
export type PracticeDifficulty = "beginner" | "intermediate" | "advanced";
export type QuestionKind = "current" | "flow" | "relationship" | "choice" | "caution" | "advice" | "reflection";

export type PracticeQuestion = {
  id: string;
  category: PracticeCategory;
  difficulty: PracticeDifficulty;
  kind: QuestionKind;
  text: string;
  persona: ConsultationPersona;
  focus?: { cardId: string; orientation: Orientation; hints?: TarotQuestion["hints"] };
};

type Review = [kind: QuestionKind, question: string, category?: PracticeCategory, difficulty?: PracticeDifficulty];

const generalReview: Record<string, Review> = {
  love_consult_001: ["flow", "결혼 얘기를 나누던 연인과 요즘 조금 멀어졌어요. 우리 관계가 지금 어떤 변화를 겪고 있나요?"],
  love_consult_002: ["relationship", "연락할 땐 다정한데 만날 약속은 자꾸 미뤄져요. 이 관계에서 제가 놓치고 있는 신호가 있을까요?", "crush"],
  love_consult_003: ["reflection", "소개를 받아 볼까 하는데 전 연인과 비교하게 될까 걱정돼요. 새 사람을 만나기 전에 제 마음부터 어떻게 살펴보면 좋을까요?", "new_connection"],
  relationship_consult_001: ["caution", "친한 사람이 농담이라며 자꾸 상처 주는 말을 해요. 어느 지점에서 선을 그어야 할까요?"],
  reunion_consult_001: ["caution", "헤어진 연인과 다시 연락하는데 예전 갈등에 관해서는 얘기를 피하고 있어요. 우리가 다시 가까워지는 데 무엇이 걸려 있을까요?"],
  reunion_consult_002: ["advice", "크게 다투고 헤어진 뒤 서로 연락을 못 하고 있어요. 제가 먼저 말을 건다면 어떤 태도가 도움이 될까요?"],
  reunion_consult_003: ["advice", "상대가 이유를 말하지 않고 연락을 끊었어요. 다시 대화하려면 어떤 조건이 먼저 갖춰져야 할까요?", undefined, "intermediate"],
  career_consult_001: ["choice", "팀 개편을 앞두고 다른 회사에서도 제안이 왔어요. 지금 회사에 남는 쪽과 옮기는 쪽에서 각각 무엇을 살펴야 할까요?", "job_change", "intermediate"],
  career_consult_002: ["caution", "입사 후 첫 중요한 발표인데 피드백이 서로 달라요. 발표 전에 가장 주의할 점은 무엇일까요?"],
  career_consult_003: ["current", "직함은 같은데 다른 팀의 관리까지 맡게 됐어요. 지금 제 부담이 커지는 가장 큰 이유는 무엇일까요?"],
  business_consult_001: ["advice", "매출이 줄어 온라인 판매도 고민 중이에요. 회복하려면 지금 운영 방식 중 무엇부터 바꾸는 게 좋을까요?"],
  business_consult_002: ["caution", "지인이 함께 사업하자고 하는데 역할과 수익 배분을 정하지 않았어요. 계약 전에 어떤 조건을 먼저 확인해야 할까요?", undefined, "intermediate"],
  business_consult_003: ["caution", "재고가 남은 상태에서 새 상품 출시와 인력 충원을 고민 중이에요. 확장을 서두르면 어떤 부담이 생길 수 있을까요?", undefined, "intermediate"],
  money_consult_001: ["current", "고정비가 늘었는데 투자 제안도 받았어요. 지금 제 돈의 흐름에서 먼저 정리할 부분은 무엇일까요?"],
  money_consult_002: ["caution", "처음 알아보는 투자라 수익 이야기만 들리고 상품 구조는 잘 모르겠어요. 결정 전에 제 판단에서 무엇을 점검해야 할까요?"],
  money_consult_003: ["advice", "사업이 주춤한 뒤 수입이 조금씩 생기지만 상환 부담이 남아 있어요. 재정을 회복하려면 어떤 흐름부터 잡아야 할까요?", undefined, "intermediate"],
  health_consult_001: ["current", "요즘 쉬어도 피곤하고 잠자리에 들면 뒤척여요. 생활을 살펴볼 때 어떤 신호부터 기록해 보면 좋을까요?"],
  health_consult_002: ["caution", "쉴 때도 자꾸 업무 메시지를 확인해요. 제가 쉬는 시간을 지키기 어렵게 만드는 습관은 무엇일까요?"],
  health_consult_003: ["advice", "시험 준비와 아르바이트를 병행하다 보니 잠과 식사 시간이 제각각이에요. 생활에서 어떤 습관부터 정리해 볼까요?"],
};

const focusedReview: Record<string, Review> = {
  manual_major_00_fool_upright_action_001: ["advice", "새로운 일을 시작하기 전에 제 태도에서 무엇을 살펴보면 좋을까요?", "job_change"],
  manual_major_00_fool_reversed_caution_001: ["caution", "낯선 프로젝트에 참여하자는 제안을 받았어요. 수락하기 전에 무엇을 확인해야 할까요?"],
  generated_major_00_fool_upright_1786589236991_0: ["current", "마케팅 일을 하다가 개발 직무로 옮길지 고민 중이에요. 이 선택을 대하는 제 마음을 어떻게 이해하면 좋을까요?", "job_change"],
  generated_major_00_fool_reversed_1786589267313_0: ["current", "퇴사 후 새 일을 알아보고 있어요. 다음 출발을 앞둔 저는 어떤 상태일까요?", "job_change"],
  generated_major_01_magician_upright_1786589299236_0: ["relationship", "요즘 서로 데이트 제안을 자주 해요. 지금 이 관계가 어떤 방향을 향하고 있는 걸까요?", "crush"],
  generated_major_01_magician_reversed_1786589329941_0: ["current", "동업 계약을 논의하는 중이에요. 지금 두 사람의 협업 상태에서 무엇을 살펴봐야 할까요?"],
  generated_major_02_high_priestess_upright_1786589358312_0: ["relationship", "사귄 지 얼마 안 됐는데 대화가 많지는 않아요. 지금 두 사람 사이에서 어떤 신호를 살펴볼까요?"],
  generated_major_02_high_priestess_reversed_1786589387333_0: ["relationship", "연인과 연락이 뜸해졌어요. 현재 우리 사이에서 실제로 달라진 부분은 무엇일까요?"],
  generated_major_03_empress_upright_1786589424111_0: ["relationship", "서로 마음을 표현하고 챙겨 주는 일이 늘었어요. 우리 사이에 어떤 변화가 생기고 있을까요?"],
  generated_major_03_empress_reversed_1786589449342_0: ["reflection", "연인을 챙기느라 제 상태를 놓친 것 같아요. 지금 제 마음에서 먼저 알아차릴 것은 무엇일까요?"],
  generated_major_04_emperor_upright_1786589479668_0: ["current", "직원을 늘리고 법인 전환을 준비 중이에요. 지금 운영 기반에서 무엇을 먼저 점검할까요?"],
  generated_major_04_emperor_reversed_1786589506561_0: ["current", "공동 창업 준비 중인데 아직 결정권이 명확하지 않아요. 지금 팀에서 어느 부분을 정리해야 할까요?"],
};

const general = consultationQuestions.flatMap((row): PracticeQuestion[] => {
  const review = generalReview[row.question_id];
  if (!review) return [];
  const [kind, text, category = row.category, difficulty = "beginner"] = review;
  return [{ id: row.question_id, category, difficulty, kind, text, persona: row.persona }];
});

const focused = tarotQuestions.flatMap((row): PracticeQuestion[] => {
  const review = focusedReview[row.question_id];
  if (row.status !== "approved" || !review) return [];
  const [kind, text, category = row.category] = review;
  return [{
    id: row.question_id, category, difficulty: row.difficulty === "intermediate" ? "intermediate" : "beginner",
    kind, text, persona: row.persona, focus: { cardId: row.card_id, orientation: row.orientation, hints: row.hints },
  }];
});

export const practiceQuestions: PracticeQuestion[] = [
  ...general,
  ...focused,
  {
    id: "practice-first-job", category: "job_search", difficulty: "beginner", kind: "advice",
    persona: { age: "20대", background: "졸업을 앞두고 첫 취업을 준비합니다. 지원서를 여러 곳에 냈지만 면접 연락을 아직 받지 못했습니다.", concern: "지금 가진 경험을 어떤 방식으로 보여줄지 고민합니다." },
    text: "첫 취업을 준비하는데 서류 단계에서 자꾸 막혀요. 지금 준비 과정에서 무엇부터 바꿔 보면 좋을까요?",
  },
  {
    id: "practice-job-offers", category: "job_search", difficulty: "advanced", kind: "choice",
    persona: { age: "20대", background: "인턴 전환 제안을 받았지만 맡을 일이 제한적입니다. 다른 회사의 원하는 직무에도 합격했지만 계약 기간이 짧습니다.", concern: "안정성이 높은 쪽과 경험을 넓힐 수 있는 쪽 사이에서 고민합니다." },
    text: "지금 인턴으로 일하는 곳에 남는 선택과 다른 회사에서 단기 계약을 시작하는 선택에서 각각 얻는 것과 감수할 점은 무엇일까요?",
  },
  {
    id: "practice-not-my-pace", category: "self_exploration", difficulty: "beginner", kind: "reflection",
    persona: { age: "30대", background: "친구들이 각자의 목표를 이루는 모습을 보면서 원래 즐기던 취미도 성과를 내야 하는 일처럼 느낍니다.", concern: "어떤 목표가 자신의 바람인지 구분하고 싶습니다." },
    text: "주변 사람들과 저를 비교하다 보니 제가 원한 게 뭔지 모르겠어요. 제 속도를 찾으려면 무엇을 돌아봐야 할까요?",
  },
  {
    id: "practice-caregiving-boundary", category: "self_exploration", difficulty: "advanced", kind: "reflection",
    persona: { age: "40대", background: "가족 돌봄으로 주말을 대부분 쓰고 있습니다. 오랫동안 배우고 싶었던 수업 시간이 가족이 도움을 받는 시간과 겹칩니다.", concern: "가족을 돌보는 책임과 자신의 욕구를 함께 존중할 선택지를 찾고 싶습니다." },
    text: "가족을 돕는 시간을 줄이면 죄책감이 드는데, 제 계획을 계속 미루고 싶지도 않아요. 두 요구를 함께 고려할 때 어떤 경계를 정하면 좋을까요?",
  },
  {
    id: "practice-project-choice", category: "career", difficulty: "advanced", kind: "choice",
    persona: { age: "30대", background: "성과가 잘 보이는 새 프로젝트 제안을 받았습니다. 참여하려면 6개월간 진행해 온 기존 프로젝트를 중도에 인계해야 합니다.", concern: "성장 기회를 잡으면서도 기존 동료와의 신뢰를 지키고 싶습니다." },
    text: "지금 프로젝트를 마치는 경우와 새 프로젝트로 옮기는 경우, 각각 어떤 대가를 감수해야 제 선택을 납득할 수 있을까요?",
  },
  {
    id: "practice-team-transition", category: "career", difficulty: "intermediate", kind: "flow",
    persona: { age: "30대", background: "오랫동안 해 온 실무를 동료에게 넘기고 신입 교육을 맡기 시작했습니다. 이전 팀에서 하던 방식과 새 역할에서 기대하는 방식이 다릅니다.", concern: "이전 경험을 어떻게 살려 새 역할에 적응할지 고민합니다." },
    text: "예전 실무 경험이 지금 교육 역할에 어떤 영향을 주고 있고, 이대로 적응해 가면 어떤 변화가 생길까요?",
  },
  {
    id: "practice-seasonal-cafe", category: "business", difficulty: "intermediate", kind: "flow",
    persona: { age: "40대", background: "작년에는 관광객이 작은 카페의 주 고객이었습니다. 요즘은 이웃 단골이 늘어 평일 영업과 메뉴 구성을 바꾸고 있습니다.", concern: "바뀐 손님층에 맞춘 운영이 앞으로 어떻게 자리 잡을지 궁금합니다." },
    text: "작년의 관광객 중심 운영에서 동네 단골 중심으로 바뀌고 있어요. 지금의 변화가 이어지면 앞으로 가게 운영은 어떤 흐름을 탈까요?",
  },
  {
    id: "practice-freelance-buffer", category: "money", difficulty: "intermediate", kind: "flow",
    persona: { age: "30대", background: "예전에는 프로젝트 대금에 맞춰 그달 생활비를 썼습니다. 최근 정기 계약을 하나 확보해 수입 일부를 따로 모으기 시작했습니다.", concern: "새로운 저축 습관이 불규칙한 나머지 수입을 감당하는 데 어떤 영향을 줄지 생각합니다." },
    text: "들어온 만큼 쓰던 때부터 지금처럼 생활비를 따로 모으기까지 무엇이 달라졌고, 이 습관을 이어가면 제 돈 관리가 어떻게 바뀔까요?",
  },
  {
    id: "practice-return-to-drawing", category: "self_exploration", difficulty: "beginner", kind: "flow",
    persona: { age: "20대", background: "평가를 신경 쓰느라 그림을 오래 쉬었습니다. 최근 지인과 매주 짧게 스케치하며 다시 재미를 느끼고 있습니다.", concern: "예전 부담이 지금의 창작과 앞으로의 습관에 어떤 영향을 미칠지 궁금합니다." },
    text: "예전에 그림을 그만뒀던 이유가 지금 다시 그리는 데 어떤 영향을 주고 있을까요? 지금처럼 조금씩 그리면 제 태도도 달라질까요?",
  },
  {
    id: "practice-long-distance-closeness", category: "love", difficulty: "intermediate", kind: "relationship",
    persona: { age: "20대", background: "장거리 연애를 시작한 뒤 자신은 전화할 시간을 정하고 싶지만, 연인은 시간을 정하면 부담스럽다고 말합니다.", concern: "서로 원하는 연락 방식이 다른 상황에서 관계의 흐름을 이해하고 싶습니다." },
    text: "저는 통화 약속이 있어야 안심되고 상대는 약속을 정하면 부담스럽대요. 각자 어떤 마음인지, 지금 방식이 이어지면 우리 사이가 어떻게 흘러갈까요?",
  },
  {
    id: "practice-friends-and-favors", category: "relationship", difficulty: "beginner", kind: "relationship",
    persona: { age: "30대", background: "가까운 친구가 이사나 병원 방문 때 자주 도움을 청합니다. 친구는 고마움을 표현하지만 자신은 선뜻 거절하기 어려워 점점 지칩니다.", concern: "부탁을 주고받는 방식이 우정에 어떤 영향을 주는지 살펴보고 싶습니다." },
    text: "친구를 돕고 싶은 마음도 있지만 부탁이 계속되니 지쳐요. 저는 왜 거절이 어렵고, 친구는 이 관계를 어떻게 받아들이고 있을 수 있을까요?",
  },
  {
    id: "practice-reunion-different-intentions", category: "reunion", difficulty: "intermediate", kind: "relationship",
    persona: { age: "30대", background: "헤어진 연인이 함께 쓰던 물건을 돌려주러 오면서 가끔 안부를 나누자고 했습니다. 자신은 다시 만나고 싶은지, 친한 사이로 지내고 싶은지 헷갈립니다.", concern: "같은 연락에 두 사람이 기대하는 바와 관계 변화의 가능성을 구분하고 싶습니다." },
    text: "헤어진 뒤 안부를 나누자는 말에 마음이 복잡해요. 이 연락에 제가 바라는 것과 상대가 기대할 수 있는 것은 어떻게 다르고, 앞으로 어떤 관계로 이어질 수 있을까요?",
  },
  {
    id: "practice-new-connection-pace", category: "new_connection", difficulty: "beginner", kind: "relationship",
    persona: { age: "40대", background: "동호회에서 만난 사람과 두 번 따로 만났습니다. 자신은 조금 더 자주 보고 싶지만, 상대는 자연스럽게 시간을 두고 알아가고 싶다고 했습니다.", concern: "만남의 속도가 다른 두 사람이 무엇을 원하는지 알고 싶습니다." },
    text: "저는 더 자주 만나 보고 싶고 상대는 천천히 알아가자고 해요. 서로 편안함을 느끼는 방식이 어떻게 다르고, 이 만남은 어떤 흐름을 탈 수 있을까요?",
  },
];
