import { formatParticipant } from "@/lib/format";
import type { RankingRow } from "@/server/services/votes";

export function RankingTable({ ranking, limit }: { ranking: RankingRow[]; limit?: number }) {
  const rows = limit ? ranking.slice(0, limit) : ranking;
  const top = rows[0]?.votes ?? 0;

  if (rows.length === 0) {
    return <p className="border-2 border-dashed border-mocha/25 px-5 py-10 text-center text-[15px]">Aucun vote pour l&apos;instant.</p>;
  }

  return (
    <table className="w-full border-collapse text-left text-[15px]">
      <thead>
        <tr className="border-b-2 border-mocha/20 text-[12px] font-bold uppercase tracking-[0.1em]">
          <th scope="col" className="w-14 py-2.5 pr-3">
            Rang
          </th>
          <th scope="col" className="py-2.5 pr-3">
            Participant
          </th>
          <th scope="col" className="py-2.5 text-right">
            Votes
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.participant} className="border-b border-mocha/10">
            <td className={`py-3 pr-3 font-display text-[1.3rem] tabular ${r.rank === 1 ? "text-salmon" : ""}`}>{r.rank}</td>
            <td className="py-3 pr-3">
              <span className="font-semibold tabular">{formatParticipant(r.participant)}</span>
              <span className="mt-1.5 block h-2 bg-mocha/10" aria-hidden="true">
                <span
                  className={`block h-full transition-[width] duration-700 ease-(--ease-out-expo) ${r.rank === 1 ? "bg-salmon" : "bg-mocha"}`}
                  style={{ width: `${top ? (r.votes / top) * 100 : 0}%` }}
                />
              </span>
            </td>
            <td className="py-3 text-right tabular">
              <span className="font-semibold">{r.votes}</span>
              <span className="ml-2 text-[13px]">{(r.share * 100).toFixed(1)} %</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
