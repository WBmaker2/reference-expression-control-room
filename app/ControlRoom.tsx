"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { routeEvents, tutorial, type LearningEvent } from "@/lib/content";
import { evaluateInterpretation, evaluateRepair, initialState, reduceState, type Route, type Status } from "@/lib/domain";
import { eventRail, progressForStep, validationMessageFor } from "@/lib/learning-flow";
import { labelSituationKey, studentCopy, studentFeedbackText, studentStatusLabels } from "@/lib/student-copy";
import { updateHistory } from "@/lib/update-history";

type DialogKind = "how" | "teacher" | "history" | "reset" | "leave" | null;
type ResetKind = "restart" | "route" | "home";

function Dialog({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  const panel = useRef<HTMLElement>(null);
  useEffect(() => { requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>('button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')?.focus()); }, []);
  useEffect(() => { const originalOverflow = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = originalOverflow; }; }, []);
  useEffect(() => {
    const trapTab = (event: KeyboardEvent) => {
      if (event.key === "Escape") return onClose();
      if (event.key !== "Tab") return;
      const nodes = [...(panel.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])') ?? [])];
      if (!nodes.length) return;
      const first = nodes[0]; const last = nodes.at(-1)!;
      if (!panel.current?.contains(document.activeElement)) { event.preventDefault(); (event.shiftKey ? last : first).focus(); return; }
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", trapTab); return () => document.removeEventListener("keydown", trapTab);
  }, [onClose]);
  return <div className="dialog-backdrop" role="presentation" onMouseDown={onClose}><section className="dialog" ref={panel} role="dialog" aria-modal="true" aria-labelledby="dialog-title" onMouseDown={(event) => event.stopPropagation()}><button className="dialog-close" onClick={onClose} aria-label="대화상자 닫기">닫기</button><h2 id="dialog-title">{title}</h2>{children}</section></div>;
}

function MarkedSentence({ event, sentence }: { event: LearningEvent; sentence: string }) {
  const matcher = new RegExp(`(${event.target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "g");
  return <>{sentence.split(matcher).map((part, index) => part === event.target ? <mark key={index}>{part}</mark> : <span key={index}>{part}</span>)}</>;
}

function Situation({ event }: { event: LearningEvent }) {
  return <aside className="situation" aria-label="상황표"><h2>상황표</h2><dl>{Object.entries(event.situation).map(([key, value]) => <div key={key}><dt>{labelSituationKey(key)}</dt><dd>{value}</dd></div>)}</dl></aside>;
}

function EventRail({ step }: { step: Parameters<typeof progressForStep>[0] }) {
  const current = progressForStep(step);
  if (!current) return null;
  return <ol className="event-rail" aria-label="활동 진행 단계">{eventRail.map((item) => <li key={item.number} aria-current={item.number === current.number ? "step" : undefined}><span>{item.number}</span>{item.label}</li>)}</ol>;
}

function ContextRecall({ event }: { event: LearningEvent }) {
  return <aside className="context-recall" aria-label="앞뒤 내용 다시 보기"><strong>{studentCopy.contextAgain}</strong><p><span className="target-badge">{event.targetKind === "omission" ? "빠진 정보" : "가리키는 말"}</span> <mark>{event.target}</mark></p>{event.contextTurns.map((turn, index) => <p key={index}>{turn.sentence}</p>)}</aside>;
}

function StepGuide({ step, target, targetKind }: { step: Parameters<typeof progressForStep>[0]; target: string; targetKind: LearningEvent["targetKind"] }) {
  const guidance: Partial<Record<typeof step, { title: string; detail: string }>> = {
    "context-reading": targetKind === "omission"
      ? { title: "빠진 내용을 찾아요", detail: "노란색 빈자리에 무엇이 빠졌는지 찾아요." }
      : { title: "문장을 천천히 읽어요", detail: `노란색으로 표시된 '${target}'이 무엇을 가리키는지 찾아요.` },
    "referent-selection": { title: "가리키는 것을 골라요", detail: "맞다고 생각하는 것을 모두 눌러요. 모르면 마지막 선택지를 눌러도 괜찮아요." },
    "evidence-selection": { title: "그렇게 생각한 까닭을 골라요", detail: "앞뒤 내용에서 답을 알려 주는 문장을 하나 찾아요." },
    "interpretation-selection": { title: "뜻이 몇 가지인지 골라요", detail: "한 가지, 두 가지 이상, 알 수 없음 중 하나를 눌러요." },
    "interpretation-feedback": { title: "내 답을 확인해요", detail: "잘 맞는지 살펴본 뒤 문장을 더 분명하게 고쳐 봐요." },
    "repair-intent": { title: "말하고 싶었던 뜻을 먼저 확인해요", detail: "뜻이 달라지지 않도록 확인 상자를 누른 뒤 다음으로 가요." },
    "repair-selection": { title: "뜻이 잘 보이는 문장을 골라요", detail: "말하고 싶었던 뜻을 그대로 전하는 문장을 찾아요." },
    "before-after-review": { title: "처음 문장과 비교해요", detail: "내가 고친 문장이 뜻을 더 잘 보여 주는지 살펴봐요." },
  };
  const current = guidance[step];
  if (!current) return null;
  return <aside className="step-guide" aria-label="지금 할 일"><span className="step-guide-label">지금 할 일</span><strong>{current.title}</strong><p>{current.detail}</p></aside>;
}

export default function ControlRoom() {
  const [state, dispatch] = useReducer(reduceState, initialState);
  const [index, setIndex] = useState(0);
  const [tutorialMode, setTutorialMode] = useState(false);
  const [lineMode, setLineMode] = useState<"all" | "one">("all");
  const [line, setLine] = useState(0);
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [pendingReset, setPendingReset] = useState<ResetKind | null>(null);
  const [intentConfirmed, setIntentConfirmed] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [repairNotice, setRepairNotice] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const route = state.route;
  const current = tutorialMode ? tutorial : route ? routeEvents(route)[index] : undefined;
  const activeProgress = progressForStep(state.step);
  const learningActive = Boolean(current && activeProgress);
  const setStep = (step: typeof state.step) => { setInlineError(null); setIntentConfirmed(false); setRepairNotice(null); dispatch({ type: "GO", step }); };
  const resetEventView = () => { setLine(0); setLineMode("all"); setIntentConfirmed(false); setInlineError(null); setRepairNotice(null); };
  const closeDialog = () => { setDialog(null); requestAnimationFrame(() => opener.current?.focus()); };
  const openDialog = (kind: Exclude<DialogKind, null>, event: React.MouseEvent<HTMLElement>) => { opener.current = event.currentTarget; setDialog(kind); };
  const showInlineError = (message: string) => { setInlineError(message); requestAnimationFrame(() => errorRef.current?.focus()); };
  const validateStage = (stage: "candidates" | "evidence" | "interpretation") => {
    if (!current) return false;
    const message = validationMessageFor({ stage, candidates: state.candidates, evidences: state.evidences, status: state.status, expectedStatus: current.expectedStatus });
    if (message) { showInlineError(message); return false; }
    setInlineError(null); return true;
  };

  useEffect(() => { heading.current?.focus(); }, [state.step, index, tutorialMode]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (dialog || !current || state.step !== "context-reading" || lineMode !== "one") return;
      if (event.key === "n" || event.key === "N") { event.preventDefault(); setLine((value) => Math.min(current.contextTurns.length - 1, value + 1)); }
      if (event.key === "p" || event.key === "P") { event.preventDefault(); setLine((value) => Math.max(0, value - 1)); }
    };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, [current, state.step, lineMode, dialog]);

  const toggleCandidate = (id: string) => {
    setInlineError(null);
    if (id === "no-context") return dispatch({ type: "SET_CANDIDATES", ids: state.candidates.includes(id) ? [] : [id] });
    const next = state.candidates.filter((item) => item !== "no-context");
    dispatch({ type: "SET_CANDIDATES", ids: next.includes(id) ? next.filter((item) => item !== id) : [...next, id] });
  };
  const submitInterpretation = () => {
    const picked = state.candidates.filter((id) => id !== "no-context");
    if (!validateStage("interpretation") || !current) return;
    dispatch({ type: "SET_FEEDBACK", feedback: evaluateInterpretation(current, picked, state.evidences, state.status) });
    setStep("interpretation-feedback");
  };
  const recordAndAdvance = () => {
    if (!current || !state.status || !state.repairId) return;
    const revisedSentence = current.repairs.find((repair) => repair.id === state.repairId)?.sentence;
    if (!revisedSentence) return;
    dispatch({ type: "COMPLETE", record: { eventId: current.id, candidateIds: state.candidates.filter((id) => id !== "no-context"), evidenceIds: state.evidences, status: state.status, repairId: state.repairId, revisedSentence } });
    if (tutorialMode) { resetEventView(); setTutorialMode(false); dispatch({ type: "LEAVE_TUTORIAL" }); return; }
    const list = routeEvents(route!);
    if (index + 1 < list.length) { resetEventView(); setIndex(index + 1); dispatch({ type: "NEXT_EVENT" }); return; }
    setStep("route-summary");
  };
  const chooseRoute = (picked: Route) => { resetEventView(); setTutorialMode(false); setIndex(0); dispatch({ type: "START", route: picked }); };
  const startTutorial = () => { resetEventView(); setTutorialMode(true); dispatch({ type: "START", route: "basic" }); };
  const selectRepair = (id: string) => { if (!current) return; const result = evaluateRepair(current.repairs, id); dispatch({ type: "SET_REPAIR", repairId: id }); setRepairNotice(result.kind === "intent-changed" ? "이 문장은 말하고 싶었던 뜻이 달라져요. 다른 방법을 골라 주세요." : null); };
  const requestReset = (kind: ResetKind, event: React.MouseEvent<HTMLElement>) => { setPendingReset(kind); openDialog("reset", event); };
  const confirmReset = () => { const kind = pendingReset; closeDialog(); setPendingReset(null); resetEventView(); setIndex(0); setTutorialMode(false); if (kind === "home") dispatch({ type: "RESET" }); else if (kind === "route") { dispatch({ type: "RESET" }); setStep("route-select"); } else if (route) chooseRoute(route); };
  const leaveActivity = () => { closeDialog(); resetEventView(); setIndex(0); setTutorialMode(false); dispatch({ type: "RESET" }); setStep("route-select"); };
  const staticTitles: Partial<Record<typeof state.step, string>> = { "concept-guide": "먼저 이것만 기억해요", "route-select": "활동 고르기", "route-summary": "활동 돌아보기" };
  const title = state.step === "start" ? "앞뒤 내용을 따라 뜻을 밝혀요" : current?.title ?? staticTitles[state.step] ?? "활동";
  const turns = current ? (lineMode === "all" ? current.contextTurns : [current.contextTurns[line]]) : [];
  const selectedRepair = current?.repairs.find((repair) => repair.id === state.repairId);
  const feedbackRecovery = (() => {
    switch (state.feedback?.kind) {
      case "partial-candidates":
      case "unnecessary-candidate":
        return { step: "referent-selection" as const, label: "대상부터 다시 고르기" };
      case "missing-evidence":
        return { step: "evidence-selection" as const, label: "까닭 다시 고르기" };
      case "wrong-status":
        return { step: "interpretation-selection" as const, label: "뜻 다시 고르기" };
      default:
        return null;
    }
  })();

  return <main className={`room ${learningActive ? "learning-active" : ""}`}><header className="app-header"><div><p className="eyebrow">{learningActive ? "지시어 관제실" : "앞뒤 내용 탐험 활동"}</p>{!learningActive && <><h1>지시어 관제실</h1><p>앞뒤 내용에서 가리키는 것을 찾아 뜻을 분명하게 해요</p></>}</div><nav aria-label="도움말"><button onClick={(event) => openDialog("how", event)}>{learningActive ? "도움말" : "활동 방법"}</button>{learningActive ? <button onClick={(event) => openDialog("leave", event)}>활동 나가기</button> : <><button onClick={(event) => openDialog("teacher", event)}>교사용</button><button onClick={(event) => openDialog("history", event)}>업데이트 내역</button></>}</nav></header>
    {!learningActive && <p className="reset-note">이 활동은 기록을 저장하지 않으며, 새로고침하면 처음부터 시작해요.</p>}
    <section className="paper" aria-labelledby="step-title"><p className="step">{route ? `${route === "basic" ? "3~4학년 기초 활동" : "5~6학년 도전 활동"}${tutorialMode ? " · 연습 문제" : ` · ${Math.min(index + 1, 5)} / 5`}` : "약 12~18분"}</p><h2 id="step-title" tabIndex={-1} ref={heading}>{title}</h2>{current && <EventRail step={state.step}/>} {learningActive && activeProgress && <div className="event-progress-compact" aria-label={`활동 진행 ${tutorialMode ? "1/1" : `${index + 1}/5`} ${activeProgress.label}`}><span>{tutorialMode ? "1/1" : `${index + 1}/5`} {activeProgress.label}</span><span className="progress-dots" aria-hidden="true">{eventRail.map((item) => <i key={item.number} className={item.number === activeProgress.number ? "current" : ""}/>)}</span></div>}{learningActive && current && <StepGuide step={state.step} target={current.target} targetKind={current.targetKind}/>} {inlineError && <p className="inline-error" role="alert" tabIndex={-1} ref={errorRef}>{inlineError}</p>}
      {state.step === "start" && <><p className="lead">문장을 보고, 가능한 뜻과 그 까닭을 차분히 살펴봐요.</p><ol className="start-preview"><li>앞뒤 읽기</li><li>가리킬 것</li><li>까닭 찾기</li><li>뜻 고르기</li><li>문장 고치기</li></ol><button className="primary gi-pulse" onClick={() => setStep("concept-guide")}>활동 시작하기</button></>}
      {state.step === "concept-guide" && <><p className="lead">가리키는 말은 ‘이것’, ‘그곳’, ‘그 사람’처럼 앞뒤 내용을 살펴야 뜻을 알 수 있는 말이에요.</p><div className="concept-grid"><article><h3>앞뒤 내용을 봐요</h3><p>누가, 어디서, 무엇을 말하는지 함께 살펴봐요.</p></article><article><h3>여러 개일 수도 있어요</h3><p>가리킬 수 있는 것이 하나보다 많을 수 있어요.</p></article><article><h3>알 수 없을 때는 억지로 고르지 않아요.</h3><p>앞뒤 내용이 없으면 지금은 알 수 없다고 고를 수 있어요.</p></article></div><div className="actions"><button className="primary gi-pulse" onClick={startTutorial}>연습 문제 해보기</button><button className="secondary" onClick={() => setStep("route-select")}>활동 바로 고르기</button></div><details className="concept-more"><summary>조금 더 알아보기</summary><div className="misconception"><h3>‘그곳’ 두 문장을 나란히 봐요</h3><div><p>“도서관 옆 읽기방이 있어요. <strong>그곳</strong>에서 기다려요.”</p><p>“운동장 옆 쉼터가 있어요. <strong>그곳</strong>에서 쉬어요.”</p></div><p>가까운 낱말이 언제나 정답은 아니에요. 앞뒤 내용을 모두 확인해요.</p><p><strong>빠진 말도 자연스러워요.</strong> 이미 모두 아는 말은 빼도 괜찮아요.</p></div></details></>}
      {state.step === "route-select" && <div className="route-grid"><article><h3>3~4학년 기초 활동</h3><p className="route-count">문제 5개</p><p>생활 속 ‘이것, 그곳, 그 사람’을 살펴봐요.</p><p className="tag-row"><span>이것</span><span>그곳</span><span>그 사람</span></p><button className="primary gi-pulse" onClick={() => chooseRoute("basic")}>기초 활동 시작</button></article><article><h3>5~6학년 도전 활동</h3><p className="route-count">문제 5개</p><p>생략, 여러 장소와 날짜, 앞뒤 내용 부족까지 살펴봐요.</p><p className="tag-row"><span>생략</span><span>그날</span><span>그렇게</span></p><button className="primary gi-pulse" onClick={() => chooseRoute("extended")}>도전 활동 시작</button></article></div>}
      {current && state.step === "context-reading" && <><p className="target-note"><span className="target-badge">{current.targetKind === "omission" ? "빠진 정보" : "가리키는 말"}</span> <mark>{current.target}</mark> · {current.targetDescription}</p><div className="switches"><button aria-pressed={lineMode === "all"} onClick={() => setLineMode("all")}>전체 보기</button><button aria-pressed={lineMode === "one"} onClick={() => { setLineMode("one"); setLine(0); }}>한 문장씩 보기</button></div><div className="context">{turns.map((turn, position) => <p key={`${turn.sentence}-${position}`}>{turn.speaker && <small>{turn.speaker}: </small>}<MarkedSentence event={current} sentence={turn.sentence}/></p>)}</div>{lineMode === "one" && current.contextTurns.length > 1 && <div className="actions"><button onClick={() => setLine(Math.max(0, line - 1))} disabled={!line}>이전 문장 (P)</button><button onClick={() => setLine(Math.min(current.contextTurns.length - 1, line + 1))} disabled={line === current.contextTurns.length - 1}>다음 문장 (N)</button></div>}<Situation event={current}/><div className="actions event-actions"><button className="primary gi-pulse" onClick={() => setStep("referent-selection")}>다 읽었어요 · 가리킬 것 고르기</button></div></>}
      {current && state.step === "referent-selection" && <><ContextRecall event={current}/><fieldset><legend>{studentCopy.candidatesLegend}</legend>{current.candidates.map((item) => <label className="option" key={item.id}><input type="checkbox" checked={state.candidates.includes(item.id)} onChange={() => toggleCandidate(item.id)}/>{item.label}</label>)}<label className="option"><input type="checkbox" checked={state.candidates.includes("no-context")} onChange={() => toggleCandidate("no-context")}/>{studentCopy.noContext}</label></fieldset><div className="actions event-actions"><button onClick={() => setStep("context-reading")}>{studentCopy.contextAgain}</button><button className="primary gi-pulse" onClick={() => { if (validateStage("candidates")) setStep("evidence-selection"); }}>까닭 고르기</button></div></>}
      {current && state.step === "evidence-selection" && <><ContextRecall event={current}/><fieldset><legend>{studentCopy.evidenceLegend}</legend>{current.evidences.map((item) => <label className="evidence option" key={item.id}><input type="checkbox" checked={state.evidences.includes(item.id)} onChange={() => { setInlineError(null); dispatch({ type: "SET_EVIDENCES", ids: state.evidences.includes(item.id) ? state.evidences.filter((id) => id !== item.id) : [...state.evidences, item.id] }); }}/><span><strong>{item.label}</strong>{item.text}<small>{item.supports.length ? `이 문장과 맞는 선택: ${current.candidates.filter((candidate) => item.supports.includes(candidate.id)).map((candidate) => candidate.label).join(", ")}` : "이 문장만으로는 정하기 어려워요."}</small></span></label>)}</fieldset><div className="actions event-actions"><button onClick={() => setStep("referent-selection")}>가리킬 것 다시 고르기</button><button className="primary gi-pulse" onClick={() => { if (validateStage("evidence")) setStep("interpretation-selection"); }}>뜻 고르기</button></div></>}
      {current && state.step === "interpretation-selection" && <><p className="lead">몇 가지 뜻으로 읽히나요?</p><ContextRecall event={current}/><fieldset className="status-cards"><legend>몇 가지 뜻으로 읽히나요?</legend>{(Object.keys(studentStatusLabels) as Status[]).map((item) => <label className="option" key={item}><input type="radio" name="status" checked={state.status === item} onChange={() => { setInlineError(null); dispatch({ type: "SET_STATUS", status: item }); }}/><strong>{studentStatusLabels[item]}</strong></label>)}</fieldset><div className="actions event-actions"><button onClick={() => setStep("evidence-selection")}>까닭 다시 고르기</button><button className="primary gi-pulse" onClick={submitInterpretation}>앞뒤 내용과 함께 확인하기</button></div></>}
      {current && state.step === "interpretation-feedback" && <><div className="feedback"><h3>{state.feedback ? studentFeedbackText[state.feedback.kind] : "확인해 볼까요?"}</h3><p>내가 고른 것: {state.candidates.filter((id) => id !== "no-context").map((id) => current.candidates.find((item) => item.id === id)?.label).join(", ") || "아직 정하기 어려움"}</p></div><div className="actions event-actions">{feedbackRecovery && <button className="primary gi-pulse" onClick={() => setStep(feedbackRecovery.step)}>{feedbackRecovery.label}</button>}<button className={feedbackRecovery ? "secondary" : "primary gi-pulse"} onClick={() => setStep("repair-intent")}>문장 고치러 가기</button></div></>}
      {current && state.step === "repair-intent" && <><h3>무슨 뜻을 전하려고 했나요?</h3><p className="intent">{current.intendedMeaning}</p><div className="readonly-original"><strong>처음 문장</strong>{current.contextTurns.map((turn, position) => <p key={position}><MarkedSentence event={current} sentence={turn.sentence}/></p>)}<p><span className="target-badge">{current.targetKind === "omission" ? "빠진 정보 자리" : "바꿀 표현"}</span> <mark>{current.target}</mark>{current.targetKind === "omission" && ` · ${current.omissionSlot?.label}`}</p></div><label className="option"><input type="checkbox" checked={intentConfirmed} onChange={(event) => setIntentConfirmed(event.target.checked)}/>이 문제에서 분명하게 전할 뜻을 확인했어요.</label><div className="actions event-actions"><button onClick={() => setStep("interpretation-selection")}>뜻 판단으로 돌아가기</button><button className="primary gi-pulse" disabled={!intentConfirmed} onClick={() => setStep("repair-selection")}>고칠 문장을 고르기</button></div></>}
      {current && state.step === "repair-selection" && <><p className="lead">뜻이 잘 보이는 문장을 골라요.</p><div className="repair-list">{current.repairs.map((repair) => <button className={`repair ${state.repairId === repair.id ? "selected" : ""}`} key={repair.id} onClick={() => selectRepair(repair.id)}><strong>{repair.label}</strong><span>{repair.sentence}</span><small>{repair.addedInfo}{!repair.preservesIntent && " · 말하고 싶었던 뜻이 달라져요"}</small></button>)}</div>{repairNotice && <p className="inline-notice" role="status">{repairNotice}</p>}{state.repairId && <div className="preview"><h3>뜻 점검</h3><p>{selectedRepair?.preservesIntent ? "말하고 싶었던 뜻을 그대로 전해요." : "말하고 싶었던 뜻이 달라져 다른 선택이 필요해요."}</p></div>}<div className="actions event-actions"><button onClick={() => setStep("repair-intent")}>뜻 다시 보기</button><button className="primary gi-pulse" disabled={!state.repairId || !selectedRepair?.preservesIntent} onClick={() => setStep("before-after-review")}>확인한 문장 보기</button></div></>}
      {current && state.step === "before-after-review" && <><div className="comparison"><article><h3>처음 문장</h3><p>{current.contextTurns.at(-1)?.sentence}</p><p>{current.expectedStatus === "single" ? "읽을 수 있는 뜻: 1개" : current.expectedStatus === "multiple" ? `읽을 수 있는 뜻: ${current.supportedCandidateIds.length}개` : "읽을 수 있는 뜻: 앞뒤 내용만으로는 알 수 없음"}</p></article><article><h3>{selectedRepair?.type === "keep" ? "확인한 문장" : "고친 문장"}</h3><p>{selectedRepair?.sentence}</p><p>{current.expectedStatus === "single" ? "1개 → 1개 · 고치지 않아도 뜻이 분명해요" : current.expectedStatus === "multiple" ? `${current.supportedCandidateIds.length}개 → 1개` : "알 수 없음 → 1개"}</p><p>왜 이렇게 골랐나요? {selectedRepair?.addedInfo}</p></article></div><div className="actions event-actions"><button onClick={() => setStep("repair-selection")}>고칠 문장 다시 고르기</button><button className="primary gi-pulse" onClick={recordAndAdvance}>{tutorialMode ? "연습 끝내기" : "다음 문제"}</button></div></>}
      {route && !current && state.step !== "route-summary" && <div className="content-error" role="alert"><p>문제를 불러오지 못했어요. 처음으로 돌아가 다시 시작해 주세요.</p><button onClick={() => dispatch({ type: "RESET" })}>처음으로 돌아가기</button></div>}
      {state.step === "route-summary" && <><p className="lead">정답표가 아니라, 내가 고른 내용을 돌아보는 기록이에요.</p><aside className="learning-takeaway" aria-label="이번 활동에서 배운 점"><strong>이번 활동에서 배운 점</strong><p>앞뒤 내용을 살펴보면 가리키는 말의 뜻을 더 정확하게 알 수 있어요.</p></aside><ul className="summary">{routeEvents(route!).map((event) => { const record = state.completedRecords.find((item) => item.eventId === event.id); const candidates = record?.candidateIds.map((id) => event.candidates.find((item) => item.id === id)?.label).filter(Boolean).join(", ") || "특정한 것 없음"; const evidence = record?.evidenceIds.map((id) => event.evidences.find((item) => item.id === id)?.label).filter(Boolean).join(", ") || "선택 안 함"; return <li key={event.id}><strong>{event.title}</strong><span>내가 고른 것: {candidates} · 까닭: {evidence} · 뜻: {record ? studentStatusLabels[record.status] : "기록 없음"} · 확인한 문장: {record?.revisedSentence ?? "선택 안 함"}</span></li>; })}</ul><div className="actions"><button onClick={(event) => requestReset("restart", event)}>같은 활동 다시 하기</button><button onClick={(event) => requestReset("route", event)}>다른 활동</button><button className="primary gi-pulse" onClick={(event) => requestReset("home", event)}>처음으로</button></div></>}
    </section>
    {dialog === "how" && <Dialog title="도움말" onClose={closeDialog}><p>막히면 아래 순서대로 천천히 해 보세요.</p><ol className="help-steps"><li><strong>앞뒤 읽기</strong><span>문장을 모두 읽고 노란색 말을 찾아요.</span></li><li><strong>가리킬 것 고르기</strong><span>무엇을 가리키는지 모두 눌러요.</span></li><li><strong>까닭 고르기</strong><span>답을 알려 주는 문장을 눌러요.</span></li><li><strong>뜻 고르기</strong><span>한 가지인지, 여러 가지인지 골라요.</span></li><li><strong>문장 고치기</strong><span>뜻이 잘 보이는 문장을 골라요.</span></li></ol><p className="help-tip">모르겠으면 <strong>앞뒤 내용 다시 보기</strong>를 눌러도 괜찮아요.</p></Dialog>}
    {dialog === "teacher" && <Dialog title="교사용 안내" onClose={closeDialog}><p>학생이 ‘두 가지 이상’ 또는 ‘알 수 없음’을 실패로 여기지 않도록 말해 주세요. 고른 까닭을 말로 설명하게 하면 좋아요.</p></Dialog>}
    {dialog === "history" && <Dialog title="업데이트 내역" onClose={closeDialog}>{updateHistory.map((item) => <p key={`${item.date}-${item.title}`}><strong>{item.date} · {item.title}</strong><br/>{item.detail}</p>)}</Dialog>}
    {dialog === "reset" && <Dialog title="지우고 다시 시작할까요?" onClose={closeDialog}><p>지금 고른 내용이 모두 지워져요.</p><div className="actions"><button onClick={closeDialog}>취소</button><button className="primary" onClick={confirmReset}>확인하고 지우기</button></div></Dialog>}
    {dialog === "leave" && <Dialog title="활동을 나갈까요?" onClose={closeDialog}><p>지금 고른 내용은 사라져요. 활동 고르기로 갈까요?</p><div className="actions"><button onClick={closeDialog}>계속하기</button><button className="primary" onClick={leaveActivity}>활동 고르기로</button></div></Dialog>}
  </main>;
}
