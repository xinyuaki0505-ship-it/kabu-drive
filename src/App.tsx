import { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import { toPng } from "html-to-image";
import {
  QUESTIONS,
  TYPES,
  computeType,
  CHECKLIST,
  checklistStatus,
  personaNote,
  type Pole,
  type Persona,
  type TypeCode,
  type TypeInfo,
} from "./diagnosis";
import { simulate, suggestMonthly, fmtYen, type SimInput } from "./simulation";

const C = {
  bg: "#111111",
  card: "#1a1a1a",
  border: "#2e2e2e",
  fg: "#ffffff",
  muted: "#b8b9b6",
  primary: "#ff8400",
  primaryFg: "#111111",
  secondary: "#2e2e2e",
  green: "#19a55a",
  amber: "#ffb000",
  red: "#ff5c33",
};

type Step = "start" | "diagnosis" | "result" | "simulation";

interface SavedState {
  persona: Persona | null;
  answers: (Pole | null)[];
  typeCode: TypeCode | null;
  sim: SimForm;
  step: Step;
}

interface SimForm {
  age: number;
  income: number;
  cash: number;
  stock: number;
  monthlyIncome: number;
  expense: number;
  alloc: string;
  manual: number;
  rate: number;
}

const DEFAULT_SIM: SimForm = {
  age: 32,
  income: 500,
  cash: 200,
  stock: 100,
  monthlyIncome: 30,
  expense: 22,
  alloc: "income10",
  manual: 3,
  rate: 5,
};

const LS_KEY = "kabu-drive-state-v1";

function load(): Partial<SavedState> {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || "{}");
  } catch {
    return {};
  }
}

export default function App() {
  const saved = useMemo(load, []);
  const initialStep: Step =
    saved.step && (saved.step === "start" || saved.step === "diagnosis" || saved.typeCode)
      ? saved.step
      : "start";
  const [step, setStepRaw] = useState<Step>(initialStep);
  const [persona, setPersona] = useState<Persona | null>(saved.persona ?? null);
  const [answers, setAnswers] = useState<(Pole | null)[]>(
    saved.answers ?? Array(QUESTIONS.length).fill(null)
  );
  const [qIndex, setQIndex] = useState(0);
  const [typeCode, setTypeCode] = useState<TypeCode | null>(saved.typeCode ?? null);
  const [sim, setSim] = useState<SimForm>(saved.sim ?? DEFAULT_SIM);

  const setStep = (s: Step) => {
    setStepRaw(s);
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify({ persona, answers, typeCode, sim, step }));
  }, [persona, answers, typeCode, sim, step]);

  // 上部タブからのジャンプ（結果/シミュは診断済みのときだけ）
  const goTo = (s: Step) => {
    if ((s === "result" || s === "simulation") && !typeCode) {
      setStep("diagnosis");
      return;
    }
    setStep(s);
  };

  const goResult = () => {
    const code = computeType(answers.filter(Boolean) as Pole[]);
    setTypeCode(code);
    setStep("result");
  };

  const retake = () => {
    setAnswers(Array(QUESTIONS.length).fill(null));
    setTypeCode(null);
    setQIndex(0);
    setStep("diagnosis");
  };

  return (
    <div style={{ minHeight: "100%", background: C.bg }}>
      <Nav step={step} goTo={goTo} hasResult={!!typeCode} />
      {step === "start" && (
        <Start
          persona={persona}
          setPersona={setPersona}
          onStart={() => {
            setQIndex(0);
            setStep("diagnosis");
          }}
        />
      )}
      {step === "diagnosis" && (
        <Diagnosis
          answers={answers}
          setAnswers={setAnswers}
          qIndex={qIndex}
          setQIndex={setQIndex}
          onBack={() => setStep("start")}
          onDone={goResult}
        />
      )}
      {step === "result" && typeCode && (
        <Result
          code={typeCode}
          persona={persona ?? "beginner"}
          onSim={() => setStep("simulation")}
          onRetake={retake}
        />
      )}
      {step === "simulation" && (
        <Simulation sim={sim} setSim={setSim} onBack={() => setStep("result")} />
      )}
      <Footer />
    </div>
  );
}

function Nav({ step, goTo, hasResult }: { step: Step; goTo: (s: Step) => void; hasResult: boolean }) {
  const steps: Step[] = ["start", "diagnosis", "result", "simulation"];
  const labels = ["START", "診断", "結果", "シミュ"];
  const idx = steps.indexOf(step);
  return (
    <div
      className="sticky top-0 z-20 flex items-center justify-between px-5 py-4 md:px-12"
      style={{ background: C.card, borderBottom: `1px solid ${C.border}` }}
    >
      <button onClick={() => goTo("start")} className="flex items-center gap-2.5">
        <span style={{ color: C.primary, fontSize: 22 }}>🚗</span>
        <span className="font-bold tracking-wide" style={{ fontSize: 18 }}>
          KABU DRIVE
        </span>
      </button>
      <div className="flex items-center gap-1.5 sm:gap-2">
        {labels.map((l, i) => {
          const s = steps[i];
          const locked = (s === "result" || s === "simulation") && !hasResult;
          const active = i === idx;
          return (
            <button
              key={l}
              onClick={() => !locked && goTo(s)}
              disabled={locked}
              className="rounded-full px-2.5 py-1.5 text-xs font-semibold transition sm:px-3"
              style={{
                background: active ? C.primary : C.secondary,
                color: active ? C.primaryFg : locked ? "#5a5a5a" : C.muted,
                cursor: locked ? "not-allowed" : "pointer",
                opacity: locked ? 0.55 : 1,
              }}
              title={locked ? "先に診断を完了してください" : `${l}へ移動`}
            >
              <span className="hidden sm:inline">{i + 1} </span>
              {l}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Footer() {
  return (
    <div
      className="px-5 py-8 text-center md:px-12"
      style={{ color: C.muted, fontSize: 12, borderTop: `1px solid ${C.border}` }}
    >
      KABU DRIVE は投資スタイル診断とシミュレーションの教育ツールです。投資は自己責任で。将来の成果を保証するものではありません。
    </div>
  );
}

function Card({ children, style, className = "" }: any) {
  return (
    <div
      className={`rounded-2xl ${className}`}
      style={{ background: C.card, border: `1px solid ${C.border}`, ...style }}
    >
      {children}
    </div>
  );
}

function PrimaryBtn({ children, onClick, disabled }: any) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 text-base font-bold transition"
      style={{
        background: disabled ? C.secondary : C.primary,
        color: disabled ? C.muted : C.primaryFg,
        opacity: disabled ? 0.7 : 1,
      }}
    >
      {children}
    </button>
  );
}

// ===================== Start =====================
function Start({ persona, setPersona, onStart }: any) {
  return (
    <div className="mx-auto max-w-5xl px-5 py-10 md:px-12 md:py-16">
      <span
        className="inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs"
        style={{ background: C.card, border: `1px solid ${C.border}`, color: C.muted }}
      >
        <span style={{ width: 7, height: 7, borderRadius: 99, background: C.primary }} />
        ブラウザ完結・ログイン不要
      </span>
      <h1 className="mt-6 font-bold leading-tight" style={{ fontSize: "clamp(30px,5vw,54px)" }}>
        あなたに合った投資スタイルを、3分で診断
      </h1>
      <p className="mt-5 max-w-2xl leading-relaxed" style={{ color: C.muted, fontSize: 17 }}>
        性格に合った投資スタイル診断 → 安全運転アドバイス → 65歳時点の予想資産シミュレーション。3つのステップで、あなたの「投資の運転タイプ」がわかります。
      </p>

      <div className="mt-10 text-xs tracking-wider" style={{ color: C.muted }}>
        STEP 01 — あなたの状況を選ぶ
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {(
          [
            ["beginner", "FOR BEGINNERS", "これから始める", "初心者向け。あなたの性格に合った無理のない始め方と、成功までの道筋をステップで提示します。"],
            ["investor", "FOR INVESTORS", "すでに始めている", "続けている自信を数値で確認。同時に見落としがちなリスクへの警告もお伝えします。"],
          ] as const
        ).map(([key, tag, title, desc]) => {
          const active = persona === key;
          return (
            <button
              key={key}
              onClick={() => setPersona(key)}
              className="rounded-2xl p-7 text-left transition"
              style={{
                background: active ? "#1f1505" : C.card,
                border: `${active ? 2 : 1}px solid ${active ? C.primary : C.border}`,
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs tracking-wider" style={{ color: active ? C.primary : C.muted }}>
                  {tag}
                </span>
                <span
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 99,
                    border: `2px solid ${active ? C.primary : C.border}`,
                    background: active ? C.primary : "transparent",
                  }}
                />
              </div>
              <div className="mt-3 text-2xl font-bold">{title}</div>
              <div className="mt-2 leading-relaxed" style={{ color: C.muted, fontSize: 14 }}>
                {desc}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-9">
        <PrimaryBtn onClick={onStart} disabled={!persona}>
          診断をはじめる →
        </PrimaryBtn>
        {!persona && (
          <div className="mt-3 text-xs" style={{ color: C.muted }}>
            まずは上の2つから状況を選んでください。
          </div>
        )}
      </div>

      <div className="mt-12 grid gap-5 pt-7 sm:grid-cols-3" style={{ borderTop: `1px solid ${C.border}` }}>
        {[
          ["🧭", "8タイプ診断", "性格を3軸で分類"],
          ["🛡️", "投資の安全運転チェック", "リスクの取り過ぎを警告"],
          ["📈", "生涯シミュレーション", "65歳時点の資産を予測"],
        ].map(([i, t, s]) => (
          <div key={t} className="flex items-start gap-3">
            <span style={{ fontSize: 20 }}>{i}</span>
            <div>
              <div className="font-bold" style={{ fontSize: 14 }}>
                {t}
              </div>
              <div style={{ color: C.muted, fontSize: 12 }}>{s}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ===================== Diagnosis =====================
function Diagnosis({ answers, setAnswers, qIndex, setQIndex, onBack, onDone }: any) {
  const q = QUESTIONS[qIndex];
  const total = QUESTIONS.length;
  const progress = Math.round(((qIndex + (answers[qIndex] ? 1 : 0)) / total) * 100);

  const pick = (pole: Pole) => {
    const next = [...answers];
    next[qIndex] = pole;
    setAnswers(next);
    setTimeout(() => {
      if (qIndex < total - 1) setQIndex(qIndex + 1);
      else onDone();
    }, 180);
  };

  return (
    <div className="mx-auto max-w-2xl px-5 py-10 md:py-14">
      <div className="mb-3 flex items-center justify-between text-xs" style={{ color: C.muted }}>
        <span>質問 {qIndex + 1} / {total}</span>
        <span>{progress}%</span>
      </div>
      <div className="mb-8 h-1.5 w-full overflow-hidden rounded-full" style={{ background: C.secondary }}>
        <div style={{ width: `${progress}%`, height: "100%", background: C.primary, transition: "width .2s" }} />
      </div>

      <Card className="p-7">
        <div className="mb-6 text-xl font-bold leading-relaxed">{q.text}</div>
        <div className="grid gap-3">
          {q.options.map((o: any) => {
            const active = answers[qIndex] === o.pole;
            return (
              <button
                key={o.label}
                onClick={() => pick(o.pole)}
                className="flex items-center gap-3 rounded-xl px-5 py-4 text-left transition"
                style={{
                  background: active ? "#1f1505" : C.bg,
                  border: `1px solid ${active ? C.primary : C.border}`,
                }}
              >
                <span
                  style={{
                    width: 18,
                    height: 18,
                    flex: "0 0 auto",
                    borderRadius: 99,
                    border: `2px solid ${active ? C.primary : C.border}`,
                    background: active ? C.primary : "transparent",
                  }}
                />
                <span style={{ fontSize: 15 }}>{o.label}</span>
              </button>
            );
          })}
        </div>
      </Card>

      <div className="mt-6 flex items-center justify-between">
        <button
          onClick={() => (qIndex === 0 ? onBack() : setQIndex(qIndex - 1))}
          className="rounded-full px-5 py-2.5 text-sm"
          style={{ background: C.secondary, color: C.fg }}
        >
          ← 戻る
        </button>
        <span className="text-xs" style={{ color: C.muted }}>
          選ぶと自動で次へ進みます
        </span>
      </div>
    </div>
  );
}

// ===================== Shared: RiskMeter / CoreSat =====================
function RiskMeter({ percent, zone }: { percent: number; zone: string }) {
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span style={{ fontSize: 20 }}>🎛️</span>
          <span className="font-bold" style={{ fontSize: 16 }}>
            あなたのリスク速度
          </span>
        </div>
        <span
          className="rounded-full px-3.5 py-1.5 text-xs font-bold"
          style={{ background: "#2a1205", color: C.primary }}
        >
          {zone}
        </span>
      </div>
      <div className="relative mt-5" style={{ height: 18 }}>
        <div
          className="h-full w-full rounded-full"
          style={{ background: `linear-gradient(90deg, ${C.green}, ${C.amber}, ${C.red})` }}
        />
        <div
          style={{
            position: "absolute",
            top: -8,
            left: `${percent}%`,
            transform: "translateX(-50%)",
            width: 5,
            height: 34,
            borderRadius: 99,
            background: "#fff",
            border: "2px solid #111",
          }}
        />
      </div>
      <div className="mt-3 flex justify-between text-xs" style={{ color: C.muted }}>
        <span>守り（安全運転）</span>
        <span>バランス</span>
        <span>攻め（高速走行）</span>
      </div>
    </Card>
  );
}

function CoreSatBar({ core, sat }: { core: number; sat: number }) {
  return (
    <div>
      <div className="flex h-12 overflow-hidden rounded-xl">
        <div
          className="flex items-center justify-center text-sm font-bold"
          style={{ width: `${core}%`, background: C.green, color: "#06230f" }}
        >
          コア {core}%
        </div>
        <div
          className="flex items-center justify-center text-sm font-bold"
          style={{ width: `${sat}%`, background: C.primary, color: C.primaryFg }}
        >
          {sat}%
        </div>
      </div>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:gap-7" style={{ color: C.muted, fontSize: 13 }}>
        <span className="flex items-center gap-2">
          <span style={{ width: 10, height: 10, borderRadius: 3, background: C.green }} />
          コア(王道) — 全世界株/S&P500のインデックス積立
        </span>
        <span className="flex items-center gap-2">
          <span style={{ width: 10, height: 10, borderRadius: 3, background: C.primary }} />
          サテライト(攻め枠) — 個別株・テーマ・暗号資産
        </span>
      </div>
    </div>
  );
}

// ===================== Result =====================
function Result({
  code,
  persona,
  onSim,
  onRetake,
}: {
  code: TypeCode;
  persona: Persona;
  onSim: () => void;
  onRetake: () => void;
}) {
  const t = TYPES[code];
  const note = personaNote(persona, t);
  const status = checklistStatus(code);
  const warn = note.title.includes("速度超過");
  const lampColor = { g: C.green, a: C.amber, r: C.red } as const;

  const shareRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 2200);
  };

  const savePng = async () => {
    if (!shareRef.current) return;
    setBusy(true);
    try {
      const url = await toPng(shareRef.current, { pixelRatio: 2, cacheBust: true });
      const a = document.createElement("a");
      a.href = url;
      a.download = `kabu-drive-${code}.png`;
      a.click();
      flash("画像を保存しました");
    } catch {
      flash("画像の生成に失敗しました");
    } finally {
      setBusy(false);
    }
  };

  const shareX = () => {
    const text = `私の投資運転タイプは「${t.name}（${code}）」でした🚗\nあなたのタイプは？ #KABUDRIVE`;
    const url = "https://twitter.com/intent/tweet?text=" + encodeURIComponent(text) + "&url=" + encodeURIComponent(location.href);
    window.open(url, "_blank", "noopener");
  };

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      flash("URLをコピーしました");
    } catch {
      flash("コピーできませんでした");
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-5 py-9 md:px-8 md:py-12">
      <div className="flex items-center gap-3">
        <span
          className="rounded-lg px-4 py-2 text-sm font-bold"
          style={{ background: C.primary, color: C.primaryFg }}
        >
          {code}
        </span>
        <span style={{ color: C.muted, fontSize: 13 }}>{t.axesLabel}</span>
      </div>
      <h1 className="mt-4 font-bold leading-tight" style={{ fontSize: "clamp(28px,4vw,46px)" }}>
        {t.name}
      </h1>
      <p className="mt-3 max-w-2xl leading-relaxed" style={{ color: C.muted, fontSize: 16 }}>
        {t.lead}
      </p>

      {/* アクションボタン */}
      <div className="mt-5 flex flex-wrap gap-2.5">
        <ActionBtn onClick={savePng} disabled={busy}>
          {busy ? "生成中…" : "🖼 画像で保存"}
        </ActionBtn>
        <ActionBtn onClick={shareX}>𝕏 でシェア</ActionBtn>
        <ActionBtn onClick={copyUrl}>🔗 URLをコピー</ActionBtn>
        <ActionBtn onClick={onRetake}>↻ もう一度診断</ActionBtn>
      </div>
      {toast && (
        <div
          className="mt-3 inline-block rounded-lg px-3 py-1.5 text-xs"
          style={{ background: "#13261b", color: "#5fd08a", border: `1px solid ${C.green}` }}
        >
          {toast}
        </div>
      )}

      <div className="mt-7 flex flex-col gap-5">
        {/* persona note */}
        <div
          className="flex gap-3.5 rounded-xl p-4.5"
          style={{
            background: warn ? "#291c0b" : "#13261b",
            border: `1px solid ${warn ? C.amber : C.green}`,
            padding: 18,
          }}
        >
          <span style={{ fontSize: 22 }}>{warn ? "🐌" : "🟢"}</span>
          <div>
            <div className="font-bold" style={{ color: warn ? C.amber : "#5fd08a", fontSize: 15 }}>
              {note.title}
            </div>
            <div className="mt-1 leading-relaxed" style={{ fontSize: 14 }}>
              {note.body}
            </div>
          </div>
        </div>

        <RiskMeter percent={t.riskPercent} zone={t.zone} />

        {/* strengths / pitfalls */}
        <div className="grid gap-5 md:grid-cols-2">
          <Card className="p-6">
            <div className="mb-3 flex items-center gap-2 font-bold">💪 強み</div>
            {t.strengths.map((s) => (
              <div key={s} className="mb-2 flex gap-2" style={{ fontSize: 14 }}>
                <span style={{ color: C.green }}>✓</span>
                {s}
              </div>
            ))}
          </Card>
          <Card className="p-6">
            <div className="mb-3 flex items-center gap-2 font-bold">⚠️ 落とし穴</div>
            {t.pitfalls.map((s) => (
              <div key={s} className="mb-2 flex gap-2" style={{ fontSize: 14 }}>
                <span style={{ color: C.amber }}>!</span>
                {s}
              </div>
            ))}
          </Card>
        </div>

        {/* core / sat */}
        <Card className="p-6">
          <div className="mb-4 font-bold" style={{ fontSize: 15 }}>
            推奨コア・サテライト比率
          </div>
          <CoreSatBar core={t.core} sat={t.sat} />
        </Card>

        {/* checklist */}
        <div className="mt-2">
          <div className="text-xl font-bold">投資の安全運転チェックリスト</div>
          <div className="mt-1" style={{ color: C.muted, fontSize: 14 }}>
            🟢点検OK ／ 🟡要注意 ／ 🔴危険 — あなたのタイプが特に気をつける項目がわかります。
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CHECKLIST.map((it) => {
              const st = status[it.id];
              const col = lampColor[st.lamp];
              const bg = { g: "#13261b", a: "#2a1c0b", r: "#2a0f0b" }[st.lamp];
              const stroke = { g: C.border, a: "#5a3a12", r: "#5a1e14" }[st.lamp];
              return (
                <div
                  key={it.id}
                  className="rounded-2xl p-4.5"
                  style={{ background: C.card, border: `1px solid ${stroke}`, padding: 18 }}
                >
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold"
                    style={{ background: bg, color: col }}
                  >
                    <span style={{ width: 8, height: 8, borderRadius: 99, background: col }} />
                    {st.label}
                  </span>
                  <div className="mt-2 flex items-center gap-2">
                    <span style={{ fontSize: 22 }}>{it.emoji}</span>
                    <span className="font-bold" style={{ fontSize: 15 }}>
                      {it.title}
                    </span>
                  </div>
                  <div className="mt-1 leading-relaxed" style={{ color: C.muted, fontSize: 13 }}>
                    {it.desc}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* CTA */}
        <Card className="mt-2 flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <div className="font-bold" style={{ fontSize: 18 }}>
              次は、あなたの65歳を見てみよう
            </div>
            <div style={{ color: C.muted, fontSize: 14 }}>
              年収・積立額・想定年率を入れると、生涯の資産推移が出ます。
            </div>
          </div>
          <PrimaryBtn onClick={onSim}>生涯シミュレーションへ →</PrimaryBtn>
        </Card>
      </div>

      {/* 画像保存用（画面外）シェアカード */}
      <div style={{ position: "fixed", left: -99999, top: 0, pointerEvents: "none" }} aria-hidden>
        <ShareCard ref={shareRef} t={t} code={code} />
      </div>
    </div>
  );
}

function ActionBtn({ children, onClick, disabled }: any) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="rounded-full px-4 py-2.5 text-sm font-semibold transition"
      style={{
        background: C.secondary,
        color: C.fg,
        border: `1px solid ${C.border}`,
        opacity: disabled ? 0.6 : 1,
      }}
    >
      {children}
    </button>
  );
}

const ShareCard = forwardRef<HTMLDivElement, { t: TypeInfo; code: TypeCode }>(({ t, code }, ref) => {
  return (
    <div
      ref={ref}
      style={{
        width: 1080,
        height: 1080,
        background: C.bg,
        padding: 72,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 44,
        fontFamily: "'Noto Sans JP', sans-serif",
        color: C.fg,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 30 }}>🚗</span>
          <span style={{ fontWeight: 700, fontSize: 26, letterSpacing: 0.5 }}>KABU DRIVE</span>
        </div>
        <span style={{ color: C.muted, fontSize: 18, letterSpacing: 2 }}>投資スタイル診断</span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
        <span
          style={{
            alignSelf: "flex-start",
            background: C.primary,
            color: C.primaryFg,
            borderRadius: 999,
            padding: "10px 22px",
            fontWeight: 700,
            fontSize: 20,
          }}
        >
          {code} ・ {t.axesLabel}
        </span>
        <div style={{ fontSize: 72, fontWeight: 700, lineHeight: 1.12 }}>{t.name}</div>
        <div style={{ color: C.muted, fontSize: 24, lineHeight: 1.5 }}>{t.lead}</div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ fontWeight: 700, fontSize: 18 }}>リスク速度</div>
          <div style={{ position: "relative", height: 22 }}>
            <div
              style={{
                height: "100%",
                borderRadius: 999,
                background: `linear-gradient(90deg, ${C.green}, ${C.amber}, ${C.red})`,
              }}
            />
            <div
              style={{
                position: "absolute",
                top: -9,
                left: `${t.riskPercent}%`,
                transform: "translateX(-50%)",
                width: 6,
                height: 40,
                borderRadius: 999,
                background: "#fff",
                border: "2px solid #111",
              }}
            />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", color: C.muted, fontSize: 16 }}>
            <span>守り</span>
            <span>攻め</span>
          </div>
        </div>

        <div style={{ display: "flex", height: 52, borderRadius: 12, overflow: "hidden" }}>
          <div
            style={{
              width: `${t.core}%`,
              background: C.green,
              color: "#06230f",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 700,
              fontSize: 18,
            }}
          >
            コア {t.core}%
          </div>
          <div
            style={{
              width: `${t.sat}%`,
              background: C.primary,
              color: C.primaryFg,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 700,
              fontSize: 18,
            }}
          >
            {t.sat}%
          </div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderTop: `1px solid ${C.border}`,
          paddingTop: 28,
        }}
      >
        <span style={{ fontWeight: 700, fontSize: 22 }}>あなたの運転タイプは？ 3分で無料診断</span>
        <span style={{ color: C.primary, fontWeight: 700, fontSize: 20 }}>KABU DRIVE</span>
      </div>
    </div>
  );
});

// ===================== Simulation =====================
function Field({ label, value, onChange, suffix }: any) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs" style={{ color: C.muted }}>
        {label}
      </span>
      <div className="flex items-center gap-2 rounded-lg px-3" style={{ background: C.bg, border: `1px solid ${C.border}` }}>
        <input
          type="number"
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full bg-transparent py-2.5 text-right outline-none"
          style={{ color: C.fg }}
        />
        <span style={{ color: C.muted, fontSize: 13 }}>{suffix}</span>
      </div>
    </label>
  );
}

function Simulation({ sim, setSim, onBack }: { sim: SimForm; setSim: (s: SimForm) => void; onBack: () => void }) {
  const set = (k: keyof SimForm, v: number | string) => setSim({ ...sim, [k]: v as any });
  const surplus = sim.monthlyIncome - sim.expense;
  const monthly =
    sim.alloc === "manual" ? sim.manual : suggestMonthly(sim.alloc, sim.monthlyIncome, sim.income * 0.2);

  const input: SimInput = { age: sim.age, cash: sim.cash, stock: sim.stock, monthly, rate: sim.rate };
  const res = simulate(input);

  // chart sampling
  const step = Math.max(1, Math.ceil(res.points.length / 8));
  const bars = res.points.filter((_, i) => i % step === 0 || i === res.points.length - 1);
  const maxTotal = Math.max(...bars.map((b) => b.total), 1);

  const allocOptions = [
    ["income10", "月収の1割"],
    ["income20", "月収の2割"],
    ["bonusHalf", "ボーナス半額"],
    ["manual", "手入力"],
  ];

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-10">
      <button onClick={onBack} className="mb-5 rounded-full px-4 py-2 text-sm" style={{ background: C.secondary }}>
        ← 結果へ戻る
      </button>
      <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
        {/* input panel */}
        <Card className="p-6">
          <div className="text-lg font-bold">あなたの数字を入力</div>
          <div className="mb-4 text-xs" style={{ color: C.muted }}>
            入力はブラウザ内に保存されます（ログイン不要）
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="現在年齢" value={sim.age} onChange={(v: number) => set("age", v)} suffix="歳" />
            <Field label="年収" value={sim.income} onChange={(v: number) => set("income", v)} suffix="万" />
            <Field label="現預金" value={sim.cash} onChange={(v: number) => set("cash", v)} suffix="万" />
            <Field label="株式評価額" value={sim.stock} onChange={(v: number) => set("stock", v)} suffix="万" />
            <Field label="月収(手取り)" value={sim.monthlyIncome} onChange={(v: number) => set("monthlyIncome", v)} suffix="万" />
            <Field label="月支出" value={sim.expense} onChange={(v: number) => set("expense", v)} suffix="万" />
          </div>

          <div
            className="mt-4 flex items-center justify-between rounded-lg px-4 py-3"
            style={{ background: "#222924", border: "1px solid #004d1a" }}
          >
            <span style={{ color: "#b6ffce", fontSize: 13 }}>月収 − 月支出 = 余剰</span>
            <span className="font-bold" style={{ color: "#b6ffce", fontSize: 16 }}>
              {surplus} 万円/月
            </span>
          </div>

          <div className="mt-5 text-xs" style={{ color: C.muted }}>
            投資に回す額
          </div>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {allocOptions.map(([k, l]) => (
              <button
                key={k}
                onClick={() => set("alloc", k)}
                className="rounded-lg py-2 text-xs font-semibold"
                style={{
                  background: sim.alloc === k ? C.primary : C.secondary,
                  color: sim.alloc === k ? C.primaryFg : C.fg,
                }}
              >
                {l}
              </button>
            ))}
          </div>
          {sim.alloc === "manual" && (
            <div className="mt-2">
              <Field label="毎月の積立額" value={sim.manual} onChange={(v: number) => set("manual", v)} suffix="万/月" />
            </div>
          )}
          <div className="mt-2 text-xs" style={{ color: C.muted }}>
            → 毎月 {monthly} 万円を積立に設定中
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between text-sm">
              <span style={{ color: C.muted }}>想定年率</span>
              <span className="font-bold" style={{ color: C.primary }}>
                {sim.rate.toFixed(1)} %
              </span>
            </div>
            <input
              type="range"
              min={2}
              max={7}
              step={0.5}
              value={sim.rate}
              onChange={(e) => set("rate", Number(e.target.value))}
              className="mt-2 w-full"
              style={{ accentColor: C.primary }}
            />
            <div className="mt-1 flex justify-between text-xs" style={{ color: C.muted }}>
              <span>悲観 2%</span>
              <span>楽観 7%</span>
            </div>
          </div>
        </Card>

        {/* results */}
        <div className="flex flex-col gap-6">
          {/* nav goal */}
          <div
            className="rounded-2xl p-5"
            style={{ background: "linear-gradient(90deg,#1c1408,#1a1a1a)", border: "1px solid #5a3a12" }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span style={{ fontSize: 18 }}>🧭</span>
                <span className="font-bold" style={{ fontSize: 15 }}>
                  ゴールまでの走行ルート
                </span>
              </div>
              <div className="flex items-end gap-1">
                <span style={{ color: C.muted, fontSize: 13 }}>あと</span>
                <span className="font-bold leading-none" style={{ color: C.primary, fontSize: 26 }}>
                  {res.years}
                </span>
                <span style={{ color: C.muted, fontSize: 13 }}>年</span>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-3">
              <span style={{ fontSize: 12 }}>🚗 {sim.age}歳</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full" style={{ background: C.secondary }}>
                <div style={{ width: 18, height: "100%", background: C.primary }} />
              </div>
              <span style={{ fontSize: 12 }}>🏁 65歳</span>
            </div>
          </div>

          <div>
            <div className="text-xs tracking-wider" style={{ color: C.muted }}>
              65歳時点の予想資産
            </div>
            <div className="mt-1 font-bold" style={{ color: C.primary, fontSize: "clamp(36px,5vw,52px)" }}>
              {fmtYen(res.finalTotal)}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Card className="p-5">
              <div className="text-xs" style={{ color: C.muted }}>
                元本（拠出総額）
              </div>
              <div className="mt-1 text-xl font-bold">{fmtYen(res.finalPrincipal)}</div>
            </Card>
            <Card className="p-5">
              <div className="text-xs" style={{ color: C.muted }}>
                運用益
              </div>
              <div className="mt-1 text-xl font-bold" style={{ color: C.green }}>
                +{fmtYen(res.finalGain)}
              </div>
            </Card>
          </div>

          <Card className="p-6">
            <div className="mb-4 font-bold" style={{ fontSize: 15 }}>
              総資産推移（元本 + 運用益）
            </div>
            <div className="flex items-end justify-between gap-2" style={{ height: 220 }}>
              {bars.map((b) => {
                const gain = Math.max(0, b.total - b.principal);
                const hP = (b.principal / maxTotal) * 200;
                const hG = (gain / maxTotal) * 200;
                return (
                  <div key={b.age} className="flex flex-1 flex-col items-center gap-2">
                    <div className="flex w-full flex-col justify-end" style={{ height: 200 }}>
                      <div style={{ height: hG, background: C.primary, borderRadius: "4px 4px 0 0" }} />
                      <div style={{ height: hP, background: C.secondary }} />
                    </div>
                    <span style={{ color: C.muted, fontSize: 11 }}>{b.age}歳</span>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex justify-center gap-6 text-xs" style={{ color: C.muted }}>
              <span className="flex items-center gap-2">
                <span style={{ width: 10, height: 10, borderRadius: 2, background: C.secondary }} />
                元本
              </span>
              <span className="flex items-center gap-2">
                <span style={{ width: 10, height: 10, borderRadius: 2, background: C.primary }} />
                運用益
              </span>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
