'use client';

// 💡 근거표의 복권 번호를 누르면 그 복권 표를 보여 줌
//    주황 = 근거표에서 고른 번호 · 남색 = 벽 · 노랑 = 갇힌 번호(3번 방식은 삼각형·동일번호)
import React, { useState } from 'react';
import type { Ticket } from '../store/useTicketStore';
import { pad2 } from '../lib/endDigitPattern';
import type { ConnectResult, GridCell } from '../lib/connectPattern';
import { BaseMethod, sameNumberLinks } from '../lib/connectPredict';
import { findTriangles } from '../lib/trianglePattern';
import ConnectGrid, { ticketLabel } from '../ticket-scan/ConnectGrid';

export type ListKind = 'core' | 'sub'; // 핵심 복권 목록 / 보조 복권 목록

// 고른 번호가 점수를 받은 자리만 골라서 색칠할 칸을 계산
const cellsFor = (method: BaseMethod, kind: ListKind, n: number, ticket: Ticket, result: ConnectResult) => {
  const isN = (c: GridCell) => c.number === n;
  if (method === 'C') {
    const tris = findTriangles(ticket).filter((t) => (kind === 'core' ? t.number === n : t.same.some((s) => s.number === n)));
    const all = tris.flatMap((t) => [...t.cells, ...t.same.flatMap((s) => s.cells)]);
    return { walls: [] as GridCell[], trapped: all.filter((c) => !isN(c)), highlight: all.filter(isN) };
  }
  const source = method === 'D' ? sameNumberLinks(result) : result.step1;
  const enclosures = source.find((s) => s.ticket.id === ticket.id)?.enclosures ?? [];
  // 1번: 갇힌 칸에 n · 2번: 벽에 n · 4번: 핵심은 벽에, 보조는 갇힌 칸에 n
  const inWall = method === 'B' || (method === 'D' && kind === 'core');
  const used = enclosures.filter((e) => (inWall ? e.walls : e.cells).some(isN));
  return {
    walls: used.flatMap((e) => e.walls),
    trapped: used.flatMap((e) => e.cells),
    highlight: used.flatMap((e) => (inWall ? e.walls : e.cells)).filter(isN),
  };
};

// 표 위에 보여 주는 한 줄 설명
const sentence = (method: BaseMethod, kind: ListKind, n: string) => {
  if (method === 'A') return `이 복권에서 ${n}번이 갇혀 있어요.`;
  if (method === 'B') return `이 복권에서 ${n}번이 벽이에요.`;
  if (method === 'C')
    return kind === 'core' ? `이 복권에서 ${n}번 3개가 삼각형을 이뤄요.` : `이 복권의 삼각형 3줄 안에 ${n}번이 두 줄 이상 나와요. (동일번호)`;
  return kind === 'core' ? `이 복권에서 ${n}번만으로 벽이 만들어졌어요.` : `이 복권의 같은 번호 벽 안에 ${n}번이 갇혀 있어요.`;
};

// 1번 방식: 이 복권에서 갇힌 번호 n이 '벽'이었던 다른 복권들 (6단계 계산 결과 그대로)
const wallSources = (n: number, targetId: string, result: ConnectResult) => {
  const map = new Map<string, { ticket: Ticket; walls: GridCell[]; trapped: GridCell[] }>();
  result.step4
    .find((d) => d.number === n)
    ?.hits.filter((h) => h.target.id === targetId)
    .forEach((h) => {
      const cur = map.get(h.source.id) || { ticket: h.source, walls: [], trapped: [] };
      cur.walls.push(...h.sourceEnc.walls);
      cur.trapped.push(...h.sourceEnc.cells);
      map.set(h.source.id, cur);
    });
  return Array.from(map.values());
};

const Legend = ({ n, triangle = false }: { n: number; triangle?: boolean }) => (
  <div className="text-[10.5px] text-gray-500 dark:text-zinc-400 break-keep">
    <b className="text-orange-500">주황</b> {pad2(n)}번
    {triangle ? (
      <> · <b className="text-yellow-600 dark:text-yellow-300">노랑</b> 삼각형과 동일번호</>
    ) : (
      <> · <b className="text-blue-700 dark:text-blue-300">남색</b> 벽 · <b className="text-yellow-600 dark:text-yellow-300">노랑</b> 갇힌 번호</>
    )}
  </div>
);

export default function TicketEvidence({ method, kind, number, ticket, ticketNo, result, onClose }: {
  method: BaseMethod;
  kind: ListKind;
  number: number;                  // 근거표에서 고른 번호
  ticket: Ticket;
  ticketNo: Map<string, number>;   // 복권 번호 ('패턴 분석'과 같은 번호)
  result: ConnectResult;
  onClose: () => void;
}) {
  const [sourceId, setSourceId] = useState<string | null>(null);
  const cells = cellsFor(method, kind, number, ticket, result);
  const no = ticketNo.get(ticket.id)!;
  const n = pad2(number);
  // 조건이 두 개인 1번 방식의 첫 번째 목록만, 벽이었던 다른 복권을 나란히 보여 줌
  const sources =
    method === 'A' && kind === 'core'
      ? wallSources(number, ticket.id, result).sort((a, b) => ticketNo.get(a.ticket.id)! - ticketNo.get(b.ticket.id)!)
      : [];
  const source = sources.find((s) => s.ticket.id === sourceId) ?? sources[0]; // 처음에는 첫 번째 벽 복권
  const sourceNo = source ? ticketNo.get(source.ticket.id) : undefined;

  return (
    <div className="rounded-lg border border-orange-400/60 p-2 flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11.5px] font-black text-gray-900 dark:text-zinc-100 min-w-0 truncate">📄 {ticketLabel(ticket, no)}</span>
        <button onClick={onClose} className="shrink-0 px-2 py-1 rounded-md border border-gray-300 dark:border-zinc-600 text-[11px] font-bold text-gray-600 dark:text-zinc-300">
          닫기
        </button>
      </div>

      {!source ? (
        <>
          <div className="text-[11px] font-bold text-gray-800 dark:text-zinc-100 break-keep">{sentence(method, kind, n)}</div>
          <ConnectGrid ticket={ticket} walls={cells.walls} trapped={cells.trapped} highlight={cells.highlight} />
        </>
      ) : (
        <>
          <div className="rounded-md bg-orange-50 dark:bg-orange-500/10 p-2 text-[11px] font-bold text-gray-800 dark:text-zinc-100 break-keep">
            ✅ {n}번이 100점을 받은 이유
            <br />① {no}번 복권에서는 갇혔고
            <br />② {sourceNo}번 복권에서는 벽이었어요.
          </div>
          <div className="text-[11px] font-bold text-gray-700 dark:text-zinc-200">
            {n}번이 벽인 다른 복권 ({sources.length}장)
          </div>
          <div className="flex flex-wrap gap-1">
            {sources.map((s) => {
              const on = s.ticket.id === source.ticket.id;
              return (
                <button
                  key={s.ticket.id}
                  onClick={() => setSourceId(s.ticket.id)}
                  aria-current={on}
                  className={`min-w-[42px] px-1.5 py-1 rounded-md border text-[11px] font-bold ${
                    on ? 'bg-[#1E3A8A] border-blue-400 text-white' : 'border-gray-300 dark:border-zinc-600 text-gray-700 dark:text-zinc-200'
                  }`}
                >
                  {ticketNo.get(s.ticket.id)}번
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1 min-w-0">
              <div className="text-[11px] font-black text-center text-gray-900 dark:text-zinc-100">① {no}번 · 갇힘</div>
              <ConnectGrid small ticket={ticket} walls={cells.walls} trapped={cells.trapped} highlight={cells.highlight} />
            </div>
            <div className="flex flex-col gap-1 min-w-0">
              <div className="text-[11px] font-black text-center text-gray-900 dark:text-zinc-100">② {sourceNo}번 · 벽</div>
              <ConnectGrid small ticket={source.ticket} walls={source.walls} trapped={source.trapped} highlight={source.walls.filter((c) => c.number === number)} />
            </div>
          </div>
          <div className="text-[10.5px] text-gray-500 dark:text-zinc-400 break-keep">
            벽 복권이 여러 장이어도 점수는 갇힌 복권({no}번) 1장당 100점이에요.
          </div>
        </>
      )}
      <Legend n={number} triangle={method === 'C'} />
    </div>
  );
}
