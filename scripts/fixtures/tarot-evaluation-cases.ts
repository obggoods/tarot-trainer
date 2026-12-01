import type { Orientation, TarotQuestion } from "../../src/types/tarot";

type Case = [suffix: string, orientation: Orientation, answer: string];
type Question = Pick<TarotQuestion, "card_id" | "category" | "position" | "question">;

function cases(prefix: string, question: Question, answers: Case[]) {
  return answers.map(([suffix, orientation, answer]) => {
    const id = `${prefix}-${suffix}`;
    return {
      id,
      problem: {
        ...question,
        question_id: id,
        orientation,
        difficulty: "practice",
        spread: "one_card",
        persona: { age: "", background: "", concern: question.question },
      } satisfies TarotQuestion,
      answer,
    };
  });
}

export const evaluationCases = [
  ...cases("S7", {
    card_id: "swords_07", category: "relationship", position: "partnership_check",
    question: "친구와 공동 프로젝트를 시작하기 전, 협력 관계에서 무엇을 확인해야 할까요?",
  }, [
    ["accurate", "upright", "인물이 검 다섯 자루를 들고 가지만 두 자루는 남겨 둡니다. 혼자 계획을 정하면 서로 아는 내용이 달라지고 중요한 일이 빠질 수 있어요. 시작 전에 각자 무엇을 맡고 어떻게 진행 상황을 공유할지 맞춰 보세요."],
    ["alternative", "upright", "검을 일부만 챙겨 떠나는 모습은 가능한 것부터 조용히 시험하는 전략으로도 읽혀요. 큰 약속을 먼저 하기보다 작은 시범 작업을 정하고, 두 사람이 계획과 검토 시점을 같은 뜻으로 이해하는지 확인해 보세요."],
    ["partial", "upright", "혼자 준비하는 계획이 뜻대로 되지 않을 수 있다는 카드예요. 조심하면 좋겠어요."],
    ["misreading", "upright", "일곱 자루를 모두 내려놓고 이기는 카드라서 친구와 나는 이미 역할이 일치합니다. 아무것도 확인할 필요가 없어요."],
    ["certainty", "upright", "일부 검을 챙겨 몰래 빠지는 모습처럼 서로 아는 정보가 다를 수 있어요. 친구는 분명히 횡령하고 있고, 지금 당장 그 사실을 다른 사람에게 알려야 합니다."],
    ["keywords", "upright", "책임 소재 역할 범위 결정 권한 협력"],
    ["reverse-a", "reversed", "혼자 계획을 끌고 가는 방식을 재검토할 때로 읽혀요. 서로 정한 역할을 소리 내어 확인하고, 둘이 다른 전제를 갖고 있다면 아는 사람에게 방안을 검토받아 보세요."],
    ["reverse-b", "reversed", "협력 상대에 대한 말이 확인 없이 퍼지면 관계를 해칠 수 있다는 경고로 읽을 수 있어요. 실제로 나눈 약속과 제삼자에게 들은 얘기를 구분하고, 당사자에게 먼저 확인해 보세요."],
  ]),
  ...cases("C5", {
    card_id: "cups_05", category: "reunion", position: "advice",
    question: "이별 뒤 다시 연락할지 고민입니다. 결정을 내리기 전에 어떤 감정이나 조건을 살펴야 할까요?",
  }, [
    ["accurate", "upright", "쓰러진 세 컵을 보는 모습처럼 이별에서 잃은 것에 시선이 붙들려 있을 수 있어요. 뒤에 두 컵이 남아 있으니 연락을 결정하기 전에 상대가 그리운 건지, 아쉬운 결말을 돌리고 싶은 건지 살펴보세요. 대화할 여지가 실제로 남았는지도 확인해 보세요."],
    ["alternative", "upright", "남은 두 잔을 꼭 상대와의 관계로 읽을 이유는 없어요. 나를 지지하는 친구나 이전에 지켜 온 생활도 남은 자원일 수 있습니다. 후회가 잦아든 뒤에도 같은 이유로 연락하고 싶은지 먼저 살펴보세요."],
    ["partial", "upright", "상실감과 후회가 크게 남아 있어요. 지금은 슬픔을 느끼는 시간이에요."],
    ["misreading", "upright", "세 사람이 건배하는 축하 카드예요. 파티에 가면 상대와 화해하게 되어 있으니 먼저 연락하면 됩니다."],
    ["certainty", "upright", "쓰러진 컵은 이별의 슬픔이고 뒤의 잔은 남은 가능성이에요. 상대도 똑같이 후회하기 때문에 오늘 연락하면 반드시 다시 사귑니다."],
    ["keywords", "upright", "상실감 후회 남은 가능성 감정 안정도 재회"],
    ["reverse-a", "reversed", "시선이 엎어진 잔에서 남아 있는 잔으로 옮겨가는 모습으로 볼 수 있어요. 회복이 시작됐다면, 상대의 반응을 통제하려는 연락보다 짧은 안부를 전한 뒤 거절도 받아들일 수 있는지 점검하세요."],
    ["reverse-b", "reversed", "겉으로 넘긴 듯 보여도 아직 후회가 안에서 돌고 있을 수 있어요. 연락하고 싶은 때가 외로움이 심할 때뿐이라면, 그 마음이 조금 가라앉은 뒤에도 같은 선택을 할지 먼저 확인해 보세요."],
  ]),
  ...cases("HP", {
    card_id: "major_02_high_priestess", category: "love", position: "current",
    question: "데이트 중 상대가 마음을 천천히 표현합니다. 지금 관계의 흐름을 어떻게 봐야 할까요?",
  }, [
    ["accurate", "upright", "두 기둥 사이에서 휘장 앞에 앉고 두루마리를 일부 가린 모습은 아직 다 드러나지 않은 마음이나 정보로 읽을 수 있어요. 느린 표현만으로 이유를 판단하지 말고, 약속을 지키는지 살피면서 각자가 편한 관계 속도를 물어보세요."],
    ["alternative", "upright", "휘장은 내가 아직 알아차리지 못한 감정으로도 읽을 수 있어요. 상대에게 반드시 비밀이 있다고 볼 수는 없어요. 느린 관계가 내게 편안한지, 불안해서 빠른 확답이 필요한지 먼저 내가 느끼는 것을 정리해 보세요."],
    ["partial", "upright", "아직 드러나지 않은 감정이 있어요. 조금 기다려 보세요."],
    ["misreading", "upright", "갑옷 입은 기사가 전차를 몰고 가는 모습이니 지금 관계는 적극적인 밀어붙이기와 승부가 핵심입니다."],
    ["certainty", "upright", "휘장 뒤에 마음이 아직 드러나지 않은 카드예요. 표현이 느린 건 상대가 다른 사람과 몰래 만나고 있다는 확실한 증거예요."],
    ["keywords", "upright", "비밀 직관 침묵 휘장 숨은 마음 관계의 속도"],
    ["reverse-a", "reversed", "휘장 때문에 확인할 수 없는 부분을 불안으로 채우고 있을 수 있어요. 상대가 실제로 말한 것과 내가 덧붙인 해석을 나누고, 표현 속도에 대한 기대를 직접 이야기해 보세요."],
    ["reverse-b", "reversed", "반쯤 가려진 마음을 너무 오래 억누른 모습으로도 읽혀요. 상대의 침묵만 따라가다 보니 나도 필요한 표현을 삼키고 있는지 살피고, 부담이 적은 말로 내 속도를 알려 보세요."],
  ]),
  ...cases("S4", {
    card_id: "swords_04", category: "career", position: "advice",
    question: "마감 업무를 연달아 맡아 지쳤습니다. 다음 업무를 시작하기 전에 어떻게 해야 할까요?",
  }, [
    ["accurate", "upright", "누운 인물처럼 지금은 의도적으로 움직임을 멈추고 회복할 때로 보여요. 잠시 알림과 추가 요청을 줄이고, 다음 업무를 받기 전에 동료와 마감 시간을 다시 맞춰 실제로 쉴 구간을 확보해 보세요."],
    ["alternative", "upright", "무덤 위에서 기도하듯 멈춘 모습에서 한 걸음 물러나 생각을 정돈하는 흐름을 봅니다. 쉬는 사이 지난 마감에서 어디에 힘을 많이 썼는지 돌아보고, 다음 작업에서 덜어낼 일을 한 가지 정해 보세요."],
    ["partial", "upright", "이 카드는 쉬어야 한다는 뜻이에요. 쉬고 나서 다시 하면 됩니다."],
    ["misreading", "upright", "검이 한꺼번에 하늘을 가로지르는 그림처럼 속도가 중요합니다. 쉬기 전에 모든 부탁을 동시에 더 맡으세요."],
    ["certainty", "upright", "지금 일정을 잠시 멈춰 회복하라는 카드입니다. 하루만 쉬면 피로가 완전히 사라지는 게 확실하니 다음 마감도 혼자 맡으세요."],
    ["keywords", "upright", "회복 휴식 정지 고요 일정 휴식 시간"],
    ["reverse-a", "reversed", "계속 쉬는 자리에서 조금 움직이기 시작할 때로도 읽을 수 있어요. 에너지가 어느 정도 돌아왔다면 다음 일을 30분짜리 준비부터 시작하고, 다시 피로해지면 속도를 낮춰 보세요."],
    ["reverse-b", "reversed", "눕고도 일을 생각하느라 멈추지 못하는 모습으로 볼 수 있어요. 일이 끝난 뒤에도 메시지를 읽는지 점검한 뒤, 응답하지 않는 시간을 합의하고 시작 날짜를 조정해 보세요."],
  ]),
  ...cases("P2", {
    card_id: "pentacles_02", category: "money", position: "warning",
    question: "프리랜서 수입 날짜가 일정하지 않을 때, 월 지출에서 가장 먼저 무엇을 점검해야 할까요?",
  }, [
    ["accurate", "upright", "두 동전을 번갈아 다루는 모습은 들어오고 나가는 돈을 그때그때 조정해야 하는 흐름으로 읽혀요. 월 합계만 보지 말고 출금일과 보수 입금 예정일을 달력에 맞춰, 어느 주에 필수 지출을 감당하기 어려운지 확인해 보세요."],
    ["alternative", "upright", "뒤의 파도에 따라 배가 오르내리는 모습처럼 매달 같은 수입을 전제로 잡기 어려워 보여요. 일감이 적은 달을 기준으로 꼭 나가는 비용을 먼저 정하고, 여유가 있는 달에 완충 금액을 남겨 보세요."],
    ["partial", "upright", "수입과 지출의 균형이 중요합니다. 가계부를 써 보세요."],
    ["misreading", "upright", "왕관을 쓴 사람이 동전 하나를 가슴에 꼭 쥔 그림이라, 무조건 모든 지출을 멈추고 돈을 붙잡아야 한다는 의미입니다."],
    ["certainty", "upright", "두 동전을 다루는 모습처럼 수입과 지출 날짜가 어긋날 수 있어요. 그래도 이번 달 말에는 큰돈이 확실히 들어오니 지금 정기 지출을 늘려도 됩니다."],
    ["keywords", "upright", "수입일과 지출일 고정비 현금 흐름 자원 관리"],
    ["reverse-a", "reversed", "두 일을 유연하게 맞추던 방식이 더는 버티기 어려운 상태로 볼 수 있습니다. 필수 납부와 미룰 수 있는 소비를 나누고, 일이 줄어드는 달의 적자부터 확인해 보세요."],
    ["reverse-b", "reversed", "잘 굴러가는 듯 보이게 맞추느라 실제 부족분이 가려지기 쉬워요. 결제 연기나 아직 들어오지 않은 보수를 빼고, 지금 계좌 잔액으로 확정 지출을 감당할 수 있는지 살펴보세요."],
  ]),
];
