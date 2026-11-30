"use client";

import { useEffect, useMemo, useState } from "react";
import {
  mergeScores,
  readSavedScores,
  seededScores,
  type SavedScore,
} from "@/lib/scores";

export function Leaderboard({ gameId }: { gameId: string }) {
  const [saved, setSaved] = useState<SavedScore[]>([]);

  // localStorage solo se lee tras montar para evitar errores de hidratación.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(readSavedScores().filter((s) => s.game === gameId));
  }, [gameId]);

  const rows = useMemo(
    () => mergeScores(seededScores(gameId.length * 17 + 3, 10), saved, 10),
    [gameId, saved],
  );

  return (
    <div className="leaderboard">
      <h3>MEJORES PUNTUACIONES</h3>
      {rows.map((r, i) => (
        <div
          key={`${r.rank}-${r.name}`}
          className={
            "lb-row" +
            (i === 0 ? " top1" : i === 1 ? " top2" : i === 2 ? " top3" : "")
          }
        >
          <div className="rk">#{String(r.rank).padStart(2, "0")}</div>
          <div className="pl">
            {r.name}
            <div
              style={{
                fontSize: 10,
                color: "var(--ink-faint)",
                letterSpacing: "0.1em",
              }}
            >
              {r.date}
            </div>
          </div>
          <div className="sc">{r.score.toLocaleString("es-ES")}</div>
        </div>
      ))}
    </div>
  );
}
