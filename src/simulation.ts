// ===== 生涯シミュレーション =====
export interface SimInput {
  age: number;
  cash: number; // 現預金（万円）
  stock: number; // 株式評価額（万円）
  monthly: number; // 毎月の積立額（万円）
  rate: number; // 想定年率（%）
}

export interface YearPoint {
  age: number;
  principal: number; // 元本（拠出総額）万円
  total: number; // 総資産 万円
}

export interface SimResult {
  years: number;
  points: YearPoint[];
  finalTotal: number;
  finalPrincipal: number;
  finalGain: number;
}

const RETIRE = 65;

export function simulate(input: SimInput): SimResult {
  const { age, cash, stock, monthly, rate } = input;
  const n = Math.max(0, RETIRE - age);
  const r = rate / 100;
  const mr = r / 12;

  const points: YearPoint[] = [];
  for (let y = 0; y <= n; y++) {
    // 既存株式の複利
    const stockFv = stock * Math.pow(1 + r, y);
    // 毎月積立の将来価値（年金終価・月複利）
    const months = y * 12;
    const contribFv = mr === 0 ? monthly * months : monthly * ((Math.pow(1 + mr, months) - 1) / mr);
    const contribPrincipal = monthly * months;
    const total = cash + stockFv + contribFv;
    const principal = cash + stock + contribPrincipal;
    points.push({ age: age + y, principal: Math.round(principal), total: Math.round(total) });
  }

  const last = points[points.length - 1];
  return {
    years: n,
    points,
    finalTotal: last.total,
    finalPrincipal: last.principal,
    finalGain: Math.max(0, last.total - last.principal),
  };
}

// 投資に回す額の提案
export function suggestMonthly(kind: string, monthlyIncome: number, bonus: number): number {
  switch (kind) {
    case "income10":
      return Math.round(monthlyIncome * 0.1 * 10) / 10;
    case "income20":
      return Math.round(monthlyIncome * 0.2 * 10) / 10;
    case "bonusHalf":
      return Math.round((bonus * 0.5) / 12 * 10) / 10;
    default:
      return 3;
  }
}

// 万円 → 「¥1,234万」表記
export function fmtMan(man: number): string {
  return "¥" + Math.round(man).toLocaleString("ja-JP") + "万";
}

export function fmtYen(man: number): string {
  const yen = Math.round(man) * 10000;
  return "¥" + yen.toLocaleString("ja-JP");
}
