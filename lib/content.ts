import type { ContentEvent, Repair, Status } from "./domain.js";

export type LearningEvent = Omit<ContentEvent, "repairs"> & {
  route: "basic" | "extended" | "tutorial";
  title: string;
  intendedMeaning: string;
  targetKind: "reference" | "omission";
  omissionSlot?: { slotText: string; label: string };
  contextTurns: { speaker?: string; sentence: string }[];
  situation: Record<string, string>;
  targetDescription: string;
  repairs: (Repair & { label: string; sentence: string; addedInfo: string })[];
};

type Seed = Omit<LearningEvent, "evidences" | "intendedMeaning" | "targetKind" | "omissionSlot" | "contextTurns"> & { evidenceText: string };
const intendedMeanings: Record<string, string> = {
  "tutorial-control-map": "선생님은 함께 보고 있는 지도 카드를 먼저 확인하자고 말했어요.",
  "supply-box-this": "민지는 들고 있는 준비물 카드 상자를 책상에 놓자고 했어요.",
  "reading-room-there": "도서 도우미는 자료실 옆 읽기방에서 기다리자고 했어요.",
  "two-guides-person": "표를 받을 사람이 지우인지 현우인지 알려 주어야 해요.",
  "returned-marker": "민수는 이미 함께 아는 사인펜을 보관함에 넣었다고 말했어요.",
  "two-places-meet": "모둠장은 체험실인지 쉼터인지 모일 장소를 정해 말하려 했어요.",
  "robot-demo-subject": "기록자는 서연인지 도윤인지 설명을 이은 발표자를 밝혀야 해요.",
  "meeting-room-there": "회의를 교실에서 할지 음악실에서 할지 정해야 해요.",
  "fold-and-label-so": "종이를 접을지 이름표를 붙일지 정해야 해요.",
  "two-dates-that-day": "그림 전시인지 책 나눔인지, 어느 날 만날지 정해야 해요.",
  "handoff-missing-context": "누가 무엇을 어디에 두었는지 앞뒤 내용을 더 알려 주어야 해요.",
};
const omissionSlots: Record<string, { slotText: string; label: string }> = {
  "returned-marker": { slotText: "[무엇이 빠져 있어요]", label: "사인펜을 넣을 빈자리예요." },
  "robot-demo-subject": { slotText: "[누가 빠져 있어요]", label: "서연이나 도윤을 넣을 빈자리예요." },
};
const sentencePattern = /[^.!?]+(?:[.!?]+[”’"']?|$)/g;
export function splitContextTurns(context: string[], speaker: string) {
  return context.flatMap((line) => {
    const parts = (line.match(sentencePattern) ?? [line]).map((part) => part.trim()).filter(Boolean);
    const joined = parts.reduce<string[]>((turns, part) => {
      if (/^(라고|하고|라며)/.test(part) && turns.length > 0) turns[turns.length - 1] += part;
      else turns.push(part);
      return turns;
    }, []);
    return joined.map((sentence) => ({ sentence, ...(/^[‘“"']/.test(sentence) ? { speaker } : {}) }));
  });
}
const make = (seed: Seed): LearningEvent => ({
  ...seed,
  intendedMeaning: intendedMeanings[seed.id],
  targetKind: ["returned-marker", "robot-demo-subject"].includes(seed.id) ? "omission" : "reference",
  omissionSlot: omissionSlots[seed.id],
  contextTurns: splitContextTurns(seed.context, seed.situation["화자"] ?? "화자"),
  evidences: [{ id: "context-clue", supports: seed.supportedCandidateIds, text: seed.evidenceText, label: "이유가 되는 문장" }],
});
const keep = (sentence: string): Repair & { label: string; sentence: string; addedInfo: string } => ({ id: "keep", type: "keep", preservesIntent: true, label: "그대로 두기", sentence, addedInfo: "앞뒤 내용을 보면 무슨 뜻인지 알 수 있어요." });
const choice = (id: string, type: "replace" | "insert", label: string, sentence: string, addedInfo: string, preservesIntent = true) => ({ id, type, preservesIntent, label, sentence, addedInfo });

export const tutorial = make({
  id: "tutorial-control-map", route: "tutorial", title: "안내 문제: 지도 카드", target: "이것을", targetDescription: "앞뒤 내용에서 무엇을 가리키는지 살펴봐요.",
  context: ["선생님이 지도 카드를 들어 보이며 ‘이것을 먼저 확인해요.’라고 말했어요."],
  situation: { 화자: "선생님", 청자: "모둠 친구", 장소: "교실", 시간: "활동 시작", "함께 본 대상": "지도 카드" },
  candidates: [{ id: "map-card", label: "지도 카드" }, { id: "schedule", label: "시간표" }], supportedCandidateIds: ["map-card"], supportedEvidenceIds: ["context-clue"], expectedStatus: "single" as Status,
  evidenceText: "선생님이 지도 카드를 들고 있어요. 함께 본 대상이 분명해요.", repairs: [keep("이것을 먼저 확인해요.")],
});

export const events: LearningEvent[] = [tutorial,
  make({ id: "supply-box-this", route: "basic", title: "준비물 상자", target: "이것", targetDescription: "무엇을 가리키는지 찾아요.", context: ["민지는 준비물 카드 상자를 들어 보이며 말했어요. ‘이것부터 책상에 놓아요.’"], situation: { 화자: "민지", 청자: "짝", 장소: "교실", 시간: "미술 전", "함께 본 대상": "준비물 카드 상자" }, candidates: [{ id: "supply-box", label: "준비물 카드 상자" }, { id: "물감", label: "물감" }], supportedCandidateIds: ["supply-box"], supportedEvidenceIds: ["context-clue"], expectedStatus: "single", evidenceText: "민지가 상자를 들어 보였어요.", repairs: [keep("이것부터 책상에 놓아요."), choice("say-box", "replace", "이름으로 말하기", "준비물 카드 상자부터 책상에 놓아요.", "대상 이름을 써서 무엇인지 바로 알 수 있어요.")]}),
  make({ id: "reading-room-there", route: "basic", title: "읽기방에서 기다리기", target: "그곳", targetDescription: "어느 장소를 가리키는지 찾아요.", context: ["자료실 옆에 읽기방이 있어요. ‘그곳에서 기다려요.’"], situation: { 화자: "도서 도우미", 청자: "친구", 장소: "복도", 시간: "쉬는 시간", "함께 본 대상": "읽기방 표지" }, candidates: [{ id: "reading-room", label: "읽기방" }, { id: "resource-room", label: "자료실" }], supportedCandidateIds: ["reading-room"], supportedEvidenceIds: ["context-clue"], expectedStatus: "single", evidenceText: "바로 앞 문장에서 읽기방을 소개했어요.", repairs: [keep("그곳에서 기다려요."), choice("name-reading-room", "replace", "장소 이름 쓰기", "읽기방에서 기다려요.", "읽기방이라고 써서 어느 장소인지 알 수 있어요.")]}),
  make({ id: "two-guides-person", route: "basic", title: "두 안내원", target: "그 사람", targetDescription: "한 사람만일까요, 두 사람 모두일까요?", context: ["지우와 현우는 모두 안내원이에요. ‘그 사람에게 표를 주세요.’"], situation: { 화자: "행사 도우미", 청자: "참가자", 장소: "입구", 시간: "행사 전", "함께 본 대상": "지우와 현우" }, candidates: [{ id: "jiwoo", label: "안내원 지우" }, { id: "hyunwoo", label: "안내원 현우" }, { id: "teacher", label: "선생님" }], supportedCandidateIds: ["jiwoo", "hyunwoo"], supportedEvidenceIds: ["context-clue"], expectedStatus: "multiple", evidenceText: "두 사람 모두 안내원이라는 역할이 같아요.", repairs: [choice("name-j", "replace", "지우로 밝히기", "지우에게 표를 주세요.", "지우라고 써서 누구인지 알 수 있어요."), choice("name-h", "replace", "현우로 밝히기", "현우에게 표를 주세요.", "현우라고 써서 누구인지 알 수 있어요.")]}),
  make({ id: "returned-marker", route: "basic", title: "돌려준 사인펜", target: "[무엇이 빠져 있어요]", targetDescription: "사인펜을 넣을 빈자리예요.", context: ["유나는 사인펜을 민수에게 건넸어요. 민수는 [무엇이 빠져 있어요] 잠시 쓰고 보관함에 넣었어요."], situation: { 화자: "민수", 청자: "유나", 장소: "교실", 시간: "활동 뒤", "함께 본 대상": "사인펜" }, candidates: [{ id: "marker", label: "사인펜" }, { id: "notebook", label: "공책" }], supportedCandidateIds: ["marker"], supportedEvidenceIds: ["context-clue"], expectedStatus: "single", evidenceText: "두 문장 모두 사인펜의 흐름을 말해요.", repairs: [{ ...keep("민수는 잠시 쓰고 보관함에 넣었어요."), addedInfo: "앞뒤 내용을 보면 사인펜 이야기라는 것을 알 수 있어요." }, choice("repeat-marker", "insert", "사인펜을 반복하기", "민수는 사인펜을 잠시 쓰고 보관함에 넣었어요.", "사인펜을 다시 써도 뜻은 같아요.")]}),
  make({ id: "two-places-meet", route: "basic", title: "두 장소에서 모이기", target: "그곳", targetDescription: "두 장소가 모두 가능해요.", context: ["체험실과 쉼터에서 모일 수 있어요. ‘그곳에서 모여요.’"], situation: { 화자: "모둠장", 청자: "모둠", 장소: "복도", 시간: "점심 뒤", "함께 본 대상": "체험실·쉼터 안내판" }, candidates: [{ id: "experience", label: "체험실" }, { id: "rest", label: "쉼터" }, { id: "gym", label: "체육관" }], supportedCandidateIds: ["experience", "rest"], supportedEvidenceIds: ["context-clue"], expectedStatus: "multiple", evidenceText: "체험실과 쉼터 모두 모일 수 있다고 했어요.", repairs: [choice("meet-experience", "replace", "체험실로 정하기", "체험실에서 모여요.", "체험실이라고 써서 어디에서 만날지 알 수 있어요."), choice("meet-rest", "replace", "쉼터로 정하기", "쉼터에서 모여요.", "쉼터라고 써서 어디에서 만날지 알 수 있어요.")]}),
  make({ id: "robot-demo-subject", route: "extended", title: "로봇 발표", target: "[누가 빠져 있어요]", targetDescription: "서연이나 도윤을 넣을 빈자리예요.", context: ["서연과 도윤은 로봇을 발표했어요. [누가 빠져 있어요] 설명을 이어 갔어요."], situation: { 화자: "기록자", 청자: "학급", 장소: "과학실", 시간: "발표 시간", "함께 본 대상": "서연과 도윤" }, candidates: [{ id: "seoyeon", label: "서연" }, { id: "doyoon", label: "도윤" }, { id: "robot", label: "로봇" }], supportedCandidateIds: ["seoyeon", "doyoon"], supportedEvidenceIds: ["context-clue"], expectedStatus: "multiple", evidenceText: "두 발표자가 함께 등장해요.", repairs: [choice("subject-s", "insert", "서연을 쓰기", "서연은 설명을 이어 갔어요.", "서연이라고 써서 누가 설명했는지 알 수 있어요."), choice("subject-d", "insert", "도윤을 쓰기", "도윤은 설명을 이어 갔어요.", "도윤이라고 써서 누가 설명했는지 알 수 있어요.")]}),
  make({ id: "meeting-room-there", route: "extended", title: "바뀐 회의 장소", target: "그곳", targetDescription: "전 장소와 새 장소가 함께 있어요.", context: ["회의는 교실에서 하려 했지만 새 장소는 음악실이에요. ‘그곳으로 와요.’"], situation: { 화자: "회장", 청자: "모둠", 장소: "복도", 시간: "회의 전", "함께 본 대상": "장소 공지" }, candidates: [{ id: "classroom", label: "교실" }, { id: "music", label: "음악실" }, { id: "library", label: "도서관" }], supportedCandidateIds: ["classroom", "music"], supportedEvidenceIds: ["context-clue"], expectedStatus: "multiple", evidenceText: "이전 장소와 새 장소가 모두 언급됐어요.", repairs: [choice("go-class", "replace", "교실로 밝히기", "교실로 와요.", "교실이라고 써서 어디에서 만날지 알 수 있어요."), choice("go-music", "replace", "음악실로 밝히기", "음악실로 와요.", "음악실이라고 써서 어디에서 만날지 알 수 있어요.")]}),
  make({ id: "fold-and-label-so", route: "extended", title: "두 가지 정리 방법", target: "그렇게", targetDescription: "어떤 방법인지 두 가지로 읽혀요.", context: ["종이를 반으로 접거나 이름표를 붙여 정리해요. ‘그렇게 해 주세요.’"], situation: { 화자: "선생님", 청자: "친구", 장소: "교실", 시간: "정리 시간", "함께 본 대상": "종이와 이름표" }, candidates: [{ id: "fold", label: "반으로 접기" }, { id: "label", label: "이름표 붙이기" }, { id: "stack", label: "쌓아 두기" }], supportedCandidateIds: ["fold", "label"], supportedEvidenceIds: ["context-clue"], expectedStatus: "multiple", evidenceText: "서로 다른 두 정리 방법이 나왔어요.", repairs: [choice("do-fold", "replace", "접기를 쓰기", "종이를 반으로 접어 주세요.", "반으로 접는다고 써서 어떤 방법인지 알 수 있어요."), choice("do-label", "replace", "이름표를 쓰기", "이름표를 붙여 주세요.", "이름표를 붙인다고 써서 어떤 방법인지 알 수 있어요.")]}),
  make({ id: "two-dates-that-day", route: "extended", title: "두 날짜의 행사", target: "그날", targetDescription: "어느 날인지 정해야 해요.", context: ["7월 21일에는 그림 전시, 7월 28일에는 책 나눔이 있어요. ‘그날 꼭 만나요.’"], situation: { 화자: "친구", 청자: "친구", 장소: "학교", 시간: "7월", "함께 본 대상": "행사 달력" }, candidates: [{ id: "july21", label: "7월 21일 그림 전시" }, { id: "july28", label: "7월 28일 책 나눔" }, { id: "august", label: "8월 행사" }], supportedCandidateIds: ["july21", "july28"], supportedEvidenceIds: ["context-clue"], expectedStatus: "multiple", evidenceText: "서로 다른 두 날짜와 행사가 있어요.", repairs: [choice("date-exhibit", "replace", "전시 날짜 쓰기", "7월 21일 그림 전시에서 꼭 만나요.", "7월 21일 그림 전시라고 써서 언제 만날지 알 수 있어요."), choice("date-book", "replace", "책 나눔 날짜 쓰기", "7월 28일 책 나눔에서 꼭 만나요.", "7월 28일 책 나눔이라고 써서 언제 만날지 알 수 있어요.")]}),
  make({ id: "handoff-missing-context", route: "extended", title: "정보가 없는 전달", target: "그 사람이 그곳", targetDescription: "앞뒤 내용이 없어 대상을 정할 수 없어요.", context: ["‘그 사람이 그곳에 두었어요.’"], situation: { 화자: "알 수 없음", 청자: "알 수 없음", 장소: "알 수 없음", 시간: "알 수 없음", "함께 본 대상": "알 수 없음" }, candidates: [{ id: "person-a", label: "어떤 사람" }, { id: "person-b", label: "다른 사람" }, { id: "place-a", label: "어떤 장소" }], supportedCandidateIds: [], supportedEvidenceIds: [], expectedStatus: "unresolved", evidenceText: "누구와 어디를 알려 주는 앞뒤 내용이 없어요.", repairs: [choice("add-person-place", "insert", "사람과 장소 넣기", "유나는 도서관에 책을 두었어요.", "유나가 도서관에 책을 두었다고 써서 누구와 어디인지 알 수 있어요."), choice("ask-context", "insert", "앞뒤 내용 더하기", "발표 뒤, 도윤은 과학실에 로봇을 두었어요.", "도윤이 과학실에 로봇을 두었다고 써서 누구와 어디인지 알 수 있어요.")]}),
];

export const routeEvents = (route: "basic" | "extended") => events.filter((event) => event.route === route);
