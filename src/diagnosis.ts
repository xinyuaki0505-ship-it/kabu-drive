// ===== 投資スタイル診断（3軸 × 2 = 8タイプ） =====
// 軸: リスク姿勢 G(守り)/C(攻め)・判断 F(直感)/L(分析)・関与 A(おまかせ)/H(自分で)

export type Pole = "G" | "C" | "F" | "L" | "A" | "H";
export type Axis = "risk" | "decision" | "involve";

export interface Question {
  axis: Axis;
  text: string;
  options: { label: string; pole: Pole }[];
}

export const QUESTIONS: Question[] = [
  // --- リスク姿勢 ---
  {
    axis: "risk",
    text: "投資で一番避けたいのは？",
    options: [
      { label: "大きく損をすること", pole: "G" },
      { label: "チャンスを逃すこと", pole: "C" },
    ],
  },
  {
    axis: "risk",
    text: "株価が20%下がったとき、あなたは？",
    options: [
      { label: "不安になる／しばらく様子を見る", pole: "G" },
      { label: "安く買えるチャンスだと考える", pole: "C" },
    ],
  },
  {
    axis: "risk",
    text: "理想のリターンは？",
    options: [
      { label: "コツコツ堅実に増やしたい", pole: "G" },
      { label: "リスクを取って大きく狙いたい", pole: "C" },
    ],
  },
  {
    axis: "risk",
    text: "余裕資金のうち投資に回すのは？",
    options: [
      { label: "少なめ。安心を優先したい", pole: "G" },
      { label: "多め。積極的に攻めたい", pole: "C" },
    ],
  },
  // --- 判断スタイル ---
  {
    axis: "decision",
    text: "銘柄を選ぶとき重視するのは？",
    options: [
      { label: "直感や、好きな企業かどうか", pole: "F" },
      { label: "数字やデータでの裏付け", pole: "L" },
    ],
  },
  {
    axis: "decision",
    text: "投資を始めるきっかけは？",
    options: [
      { label: "話題性やひらめき", pole: "F" },
      { label: "決算や指標の分析", pole: "L" },
    ],
  },
  {
    axis: "decision",
    text: "情報収集のスタイルは？",
    options: [
      { label: "ざっくり雰囲気で掴む", pole: "F" },
      { label: "数字をしっかり調べる", pole: "L" },
    ],
  },
  {
    axis: "decision",
    text: "迷ったときの決め方は？",
    options: [
      { label: "最後は気持ちで決める", pole: "F" },
      { label: "条件を整理してから決める", pole: "L" },
    ],
  },
  // --- 関与度 ---
  {
    axis: "involve",
    text: "理想の運用スタイルは？",
    options: [
      { label: "ほったらかしで自動運用", pole: "A" },
      { label: "自分で売買を管理したい", pole: "H" },
    ],
  },
  {
    axis: "involve",
    text: "投資にかけたい手間は？",
    options: [
      { label: "できるだけ手間をかけたくない", pole: "A" },
      { label: "しっかり時間をかけたい", pole: "H" },
    ],
  },
  {
    axis: "involve",
    text: "ポートフォリオの見直しは？",
    options: [
      { label: "年1回くらいで十分", pole: "A" },
      { label: "こまめにチェックしたい", pole: "H" },
    ],
  },
  {
    axis: "involve",
    text: "新しい投資商品が出たら？",
    options: [
      { label: "定番だけで十分", pole: "A" },
      { label: "自分で調べて試したい", pole: "H" },
    ],
  },
];

export type TypeCode = string; // 例: "C-L-H"

export interface TypeInfo {
  code: TypeCode;
  name: string;
  axesLabel: string;
  lead: string;
  strengths: string[];
  pitfalls: string[];
  core: number; // %
  sat: number; // %
  riskPercent: number; // メーター位置 0-100
  zone: string;
}

const Z = (p: number) => (p < 34 ? "守り（安全運転）" : p > 66 ? "攻め（高速走行）" : "バランス走行");

export const TYPES: Record<TypeCode, TypeInfo> = {
  "G-F-A": {
    code: "G-F-A",
    name: "安全第一・お任せ堅実タイプ",
    axesLabel: "守り × 直感 × おまかせ",
    lead: "無理なく、コツコツ。手間をかけずに安心して続けたいあなたは、自動積立が最高の相棒です。",
    strengths: ["値動きに一喜一憂せず続けられる", "余計な売買をしない", "シンプルな仕組みで迷わない"],
    pitfalls: ["インフレで現金が目減りする不安", "始める前に考えすぎて動けない", "情報が少なく不安になりやすい"],
    core: 95, sat: 5, riskPercent: 12, zone: Z(12),
  },
  "G-F-H": {
    code: "G-F-H",
    name: "コツコツ手堅い職人タイプ",
    axesLabel: "守り × 直感 × 自分で",
    lead: "自分の手で、堅実に。守りを大事にしながら、好きな企業を少しずつ育てるスタイルです。",
    strengths: ["こまめに管理できる", "好きな企業を応援しながら投資", "守りの意識が高い"],
    pitfalls: ["銘柄に思い入れが強く売れない", "分散が偏りがち", "感情で判断してしまう場面"],
    core: 90, sat: 10, riskPercent: 22, zone: Z(22),
  },
  "G-L-A": {
    code: "G-L-A",
    name: "慎重なインデックス番人タイプ",
    axesLabel: "守り × 分析 × おまかせ",
    lead: "データに基づき、淡々と。低コストのインデックスを自動で積み立てる、王道中の王道です。",
    strengths: ["合理的でブレない", "コストに敏感", "長期目線を保てる"],
    pitfalls: ["守りすぎてリターンが物足りない", "分析しすぎて始められない", "暴落時も理屈で耐えられるか"],
    core: 90, sat: 10, riskPercent: 20, zone: Z(20),
  },
  "G-L-H": {
    code: "G-L-H",
    name: "データ重視の堅実分析タイプ",
    axesLabel: "守り × 分析 × 自分で",
    lead: "守りを固めつつ、自分で考える。数字で裏を取りながら、納得して投資できるタイプです。",
    strengths: ["根拠を持って投資できる", "リスク管理が上手", "学習意欲が高い"],
    pitfalls: ["分析に時間をかけすぎる", "確認しすぎて機会を逃す", "守りが過剰になりがち"],
    core: 85, sat: 15, riskPercent: 30, zone: Z(30),
  },
  "C-F-A": {
    code: "C-F-A",
    name: "勢い任せのチャレンジャータイプ",
    axesLabel: "攻め × 直感 × おまかせ",
    lead: "ノリと勢いが武器。攻めの気持ちは強いので、土台（コア）を自動で固めるのが成功の鍵。",
    strengths: ["行動力がある", "チャンスに飛び込める", "決断が速い"],
    pitfalls: ["勢いで集中投資しがち", "高値づかみのリスク", "計画より気分で動く"],
    core: 80, sat: 20, riskPercent: 68, zone: Z(68),
  },
  "C-F-H": {
    code: "C-F-H",
    name: "情熱の一点突破タイプ",
    axesLabel: "攻め × 直感 × 自分で",
    lead: "惚れ込んだら一直線。爆発力がある一方、守りの仕組みを先に作ることでブレーキが効きます。",
    strengths: ["大きく伸ばす爆発力", "強い当事者意識", "情報感度が高い"],
    pitfalls: ["1銘柄に集中しすぎる", "損切りが遅れがち", "感情の振れ幅が大きい"],
    core: 75, sat: 25, riskPercent: 82, zone: Z(82),
  },
  "C-L-A": {
    code: "C-L-A",
    name: "攻めのテーマ投資タイプ",
    axesLabel: "攻め × 分析 × おまかせ",
    lead: "伸びる分野を見極めて攻める。コアは自動で固め、サテライトで成長テーマに賭けるスタイル。",
    strengths: ["トレンドを読む力", "攻めと自動運用の両立", "合理的に攻められる"],
    pitfalls: ["テーマに偏りすぎる", "流行に乗り遅れる恐れ", "サテライトが膨らみすぎる"],
    core: 80, sat: 20, riskPercent: 65, zone: Z(65),
  },
  "C-L-H": {
    code: "C-L-H",
    name: "戦略派アクティブトレーダータイプ",
    axesLabel: "攻め × 分析 × 自分で",
    lead: "自分で調べて戦略的に攻める。攻めと守りのバランス設計が、あなたの勝ち筋になります。",
    strengths: ["戦略的に攻められる", "データで判断できる", "自分で改善し続けられる"],
    pitfalls: ["取引しすぎてコスト増", "自信過剰になりやすい", "リスクを取りすぎる場面"],
    core: 70, sat: 30, riskPercent: 75, zone: Z(75),
  },
};

export function computeType(answers: Pole[]): TypeCode {
  const c = (a: Pole, b: Pole) => {
    const na = answers.filter((x) => x === a).length;
    const nb = answers.filter((x) => x === b).length;
    return nb > na ? b : a;
  };
  return [c("G", "C"), c("F", "L"), c("A", "H")].join("-");
}

// ===== 投資の安全運転チェックリスト =====
export type Lamp = "g" | "a" | "r";

export interface CheckItem {
  id: string;
  emoji: string;
  title: string;
  desc: string;
}

export const CHECKLIST: CheckItem[] = [
  { id: "seatbelt", emoji: "🦺", title: "シートベルト", desc: "生活防衛資金（半年〜1年分の現金）を先に確保" },
  { id: "distance", emoji: "🚗", title: "車間距離", desc: "分散。1銘柄・1セクターに寄せない" },
  { id: "speed", emoji: "🐌", title: "速度超過", desc: "レバレッジ・信用・集中投資のやりすぎ" },
  { id: "brake", emoji: "🛑", title: "急ブレーキ", desc: "狼狽売り・感情トレード" },
  { id: "inspect", emoji: "🔧", title: "定期点検", desc: "年1回のリバランス" },
  { id: "drink", emoji: "🍺", title: "飲酒運転", desc: "借金・生活費を投資に回す（禁止ゾーン）" },
  { id: "distract", emoji: "👀", title: "わき見運転", desc: "SNS・噂・インフルエンサーで売買" },
];

export function checklistStatus(code: TypeCode): Record<string, { lamp: Lamp; label: string }> {
  const [risk, dec, inv] = code.split("-");
  const G = (label = "点検OK") => ({ lamp: "g" as Lamp, label });
  const A = (label = "要注意") => ({ lamp: "a" as Lamp, label });
  const R = (label = "危険ゾーン") => ({ lamp: "r" as Lamp, label });
  return {
    seatbelt: A("先に確保"),
    distance: risk === "C" || inv === "H" ? A() : G(),
    speed: risk === "C" ? R("あなたの注意No.1") : G(),
    brake: dec === "F" ? A() : G(),
    inspect: inv === "H" ? A() : G(),
    drink: R("厳禁ゾーン"),
    distract: dec === "F" ? A() : G(),
  };
}

export type Persona = "beginner" | "investor";

export function personaNote(persona: Persona, t: TypeInfo): { title: string; body: string } {
  if (persona === "beginner") {
    return {
      title: "これから始めるあなたへ",
      body: `まずはシートベルト（生活防衛資金）を確保し、コア（${t.core}%）のインデックス積立から。サテライト（${t.sat}%）は慣れてから少しずつでOKです。`,
    };
  }
  if (t.riskPercent > 60) {
    return {
      title: "速度超過に注意",
      body: `すでに攻めの傾向が強いタイプです。集中投資・レバレッジに寄りすぎないこと、現金クッション（生活防衛資金）を先に確保することを忘れずに。`,
    };
  }
  return {
    title: "その調子で大丈夫",
    body: `安全運転ができています。年1回のリバランスを習慣にすれば、自信を持って続けられます。`,
  };
}
