export type ScoreRow = {
  rank: number;
  name: string;
  score: number;
  date: string; // dd/mm/yyyy
};

export type SavedScore = {
  game: string;
  score: number;
  name: string;
  at: number; // Date.now()
};

export const SCORES_KEY = "av_scores";

const PLAYERS = [
  "PX_KAI", "NEONFOX", "Z3R0COOL", "M00NRYU", "VAULT_07", "GLITCHA",
  "ATARI_KID", "CYBER_LU", "MAGENTA88", "SCANLINE", "BIT_LORD", "ARKADYA",
  "DROID_X", "RGB_QUEEN", "PIXEL_DAD", "RETROVIRA", "VECTORX", "JOY_STK",
];

// Determinista: no usa Math.random, así que es seguro en el render del servidor.
export function seededScores(seed: number, count = 12): ScoreRow[] {
  let s = seed;
  const rand = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const used = new Set<string>();
  const rows: ScoreRow[] = [];
  for (let i = 0; i < count; i++) {
    let name: string;
    do {
      name = PLAYERS[Math.floor(rand() * PLAYERS.length)];
    } while (used.has(name) && used.size < PLAYERS.length);
    used.add(name);
    const base = Math.floor(50000 + rand() * 250000);
    const score = base - i * Math.floor(2000 + rand() * 4000);
    const day = String(1 + Math.floor(rand() * 28)).padStart(2, "0");
    const mon = String(1 + Math.floor(rand() * 12)).padStart(2, "0");
    rows.push({
      rank: i + 1,
      name,
      score: Math.max(score, 1000),
      date: `${day}/${mon}/2026`,
    });
  }
  return rows
    .sort((a, b) => b.score - a.score)
    .map((r, i) => ({ ...r, rank: i + 1 }));
}

function isSavedScore(v: unknown): v is SavedScore {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.game === "string" &&
    typeof o.score === "number" &&
    typeof o.name === "string" &&
    typeof o.at === "number"
  );
}

export function readSavedScores(): SavedScore[] {
  try {
    const raw = localStorage.getItem(SCORES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isSavedScore) : [];
  } catch {
    return [];
  }
}

export function saveScore(entry: Omit<SavedScore, "at">): void {
  try {
    const all = readSavedScores();
    all.push({ ...entry, at: Date.now() });
    localStorage.setItem(SCORES_KEY, JSON.stringify(all));
  } catch {
    // localStorage no disponible: la app sigue funcionando sin persistir.
  }
}

function formatDate(at: number): string {
  const d = new Date(at);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${d.getFullYear()}`;
}

export function mergeScores(
  seeded: ScoreRow[],
  saved: SavedScore[],
  limit: number,
): ScoreRow[] {
  const savedRows: ScoreRow[] = saved.map((s) => ({
    rank: 0,
    name: s.name,
    score: s.score,
    date: formatDate(s.at),
  }));
  return [...seeded, ...savedRows]
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((r, i) => ({ ...r, rank: i + 1 }));
}

export function bestFor(
  saved: SavedScore[],
  playerName: string,
): { score: number; at: number } | null {
  let best: { score: number; at: number } | null = null;
  for (const s of saved) {
    if (s.name !== playerName) continue;
    if (!best || s.score > best.score) best = { score: s.score, at: s.at };
  }
  return best;
}
