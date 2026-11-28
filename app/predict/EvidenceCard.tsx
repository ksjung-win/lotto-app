'use client';

// 💡 예측 번호 상위 10개를 뽑은 근거 (1~4번: 점수표 + 번호를 누르면 복권 목록 / 5번: 방식별 나온 횟수)
import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { Ticket } from '../store/useTicketStore';
import { getBallColor, pad2 } from '../lib/endDigitPattern';
import type { ConnectResult } from '../lib/connectPattern';
import { BaseMethod, METHODS, MethodKey, Prediction, patternEvidence, evidencePoints, appearCounts } from '../lib/connectPredict';
import TicketEvidence, { ListKind } from './TicketEvidence';

const RULES: Record<BaseMethod, { core: string; sub: string; coreList: string; subList: string }> = {
  A: { core: '갇힌 복권', sub: '갇힌 횟수', coreList: '{n}번이 여기서 갇히고, 다른 복권에서는 벽 (1장당 100점)', subList: '{n}번이 갇힌 모든 복권 (1번당 10점)' },
  B: { core: '벽 복권', sub: '벽 횟수', coreList: '벽(연결 번호)이 된 복권', subList: '벽 칸에 나온 복권' },
  C: { core: '삼각형 복권', sub: '동일번호', coreList: '이 번호로 삼각형이 생긴 복권', subList: '동일번호로 나온 복권' },
  D: { core: '같은번호 벽', sub: '갇힌 횟수', coreList: '이 번호만으로 벽이 된 복권', subList: '같은 번호 벽 안에 갇힌 복권' },
};

const SmallBall = ({ n }: { n: number }) => (
  <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 ${getBallColor(n)}`}>{pad2(n)}</span>
);

const Box = ({ children }: { children: React.ReactNode }) => (
  <div className="mt-1 border-t border-gray-200 dark:border-zinc-700 pt-2 flex flex-col gap-1.5">
    <div className="text-[12px] font-black text-gray-900 dark:text-zinc-100">📋 예측 번호 상위 10개를 뽑은 근거</div>
    {children}
  </div>
);
const Note = ({ children }: { children: React.ReactNode }) => (
  <p className="text-[10.5px] text-gray-500 dark:text-zinc-400 break-keep">{children}</p>
);

export default function EvidenceCard({ method, preds, result, tickets, legacy, differs }: {
  method: MethodKey;
  preds: Prediction[];        // 화면에 보이는 예측 (확정 회차는 저장된 것)
  result: ConnectResult;      // 지금 복권으로 다시 계산한 결과
  tickets: Ticket[];          // 선택한 회차 복권 (등록 순서 = 복권 번호)
  legacy: boolean;            // 예전 방식 기록
  differs: boolean;           // 저장된 예측과 지금 계산이 다름
}) {
  const [open, setOpen] = useState<number | null>(null);
  const [picked, setPicked] = useState<{ kind: ListKind; id: string } | null>(null); // 펼쳐 본 복권
  const pred = preds.find((p) => p.method === method);
  const ticketNo = useMemo(() => new Map(tickets.map((t, i) => [t.id, i + 1])), [tickets]);
  const evidence = useMemo(
    () => (method === 'E' ? null : patternEvidence(result, tickets, method)),
    [method, result, tickets]
  );
  const appear = useMemo(() => appearCounts(tickets), [tickets]);

  if (!pred || pred.top10.length === 0) return null;
  if (legacy) {
    return (
      <Box>
        <Note>예전 방식으로 확정된 기록이라 근거를 제공하지 않아요.</Note>
      </Box>
    );
  }
  const changed = differs && (
    <p className="text-[10.5px] font-bold text-red-600 dark:text-red-400 break-keep">
      ⚠ 저장된 예측과 지금 다시 계산한 결과가 달라요. 아래 근거는 지금 이 기기의 복권으로 계산한 것이라 위 예측과 맞지 않을 수 있어요.
    </p>
  );

  /* ───── 5번: 1~4번 조합에 나온 횟수 ───── */
  if (method === 'E') {
    const base = METHODS.filter((m) => m.key !== 'E');
    const countIn = (key: MethodKey, n: number) =>
      preds.find((p) => p.method === key)?.combos.filter((c) => c.numbers.includes(n)).length ?? 0;
    const sets = base.reduce((a, m) => a + (preds.find((p) => p.method === m.key)?.combos.length ?? 0), 0);
    return (
      <Box>
        <p className="text-[11px] font-bold text-gray-700 dark:text-zinc-200 break-keep">
          1~4번 조합 {sets}세트에서 번호가 몇 번 나왔는지 센 횟수예요.
        </p>
        <table className="w-full text-[11px] text-center">
          <thead>
            <tr className="text-gray-500 dark:text-zinc-400">
              <th className="py-1 font-bold">순위</th>
              <th className="py-1 font-bold">번호</th>
              {base.map((m) => <th key={m.key} className="py-1 font-bold">{m.no}번</th>)}
              <th className="py-1 font-bold">합계</th>
            </tr>
          </thead>
          <tbody className="text-gray-900 dark:text-zinc-100 font-bold">
            {pred.top10.map((n, i) => (
              <tr key={n} className="border-t border-gray-200 dark:border-zinc-700">
                <td className="py-1">{i + 1}</td>
                <td><span className="inline-flex"><SmallBall n={n} /></span></td>
                {base.map((m) => <td key={m.key}>{countIn(m.key, n) || <span className="text-gray-400">–</span>}</td>)}
                <td className="text-orange-500">{base.reduce((a, m) => a + countIn(m.key, n), 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Note>횟수가 같으면 1~4번 점수가 더 높은 번호가 앞이에요. 어느 복권에서 나왔는지는 1~4번 화면에서 볼 수 있어요.</Note>
        <Note>5번 조합은 많이 나온 상위 15개 번호 안에서 만들어요. (5개 이상 겹치는 조합은 제외)</Note>
      </Box>
    );
  }

  /* ───── 1~4번: 점수표 ───── */
  const rule = RULES[method];
  const rows = pred.top10.map((n) => {
    const e = evidence!.get(n);
    return { n, e, score: e ? evidencePoints(e) : 0 };
  });
  // 복권 번호 버튼 목록 + 고른 복권 표 (한 번에 한 장)
  const list = (kind: ListKind, title: string, ids: Set<string>, n: number) => {
    const items = Array.from(ids)
      .map((id) => ({ id, no: ticketNo.get(id)! }))
      .filter((x) => x.no !== undefined)
      .sort((a, b) => a.no - b.no);
    const shown = picked?.kind === kind ? items.find((x) => x.id === picked.id) : undefined;
    const ticket = shown && tickets[shown.no - 1];
    return (
      <div className="flex flex-col gap-1.5">
        <div><b>{title.replace('{n}', pad2(n))}</b> · {items.length}장{items.length === 0 && ' (없음)'}</div>
        {items.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {items.map(({ id, no }) => {
              const on = shown?.id === id;
              return (
                <button
                  key={id}
                  onClick={() => setPicked(on ? null : { kind, id })}
                  aria-pressed={on}
                  className={`min-w-[42px] px-1.5 py-1 rounded-md border text-[11px] font-bold ${
                    on ? 'bg-orange-500 border-orange-500 text-white' : 'border-gray-300 dark:border-zinc-600 text-gray-700 dark:text-zinc-200'
                  }`}
                >
                  {no}번
                </button>
              );
            })}
          </div>
        )}
        {ticket && (
          <TicketEvidence
            key={`${n}-${kind}-${ticket.id}`}
            method={method}
            kind={kind}
            number={n}
            ticket={ticket}
            ticketNo={ticketNo}
            result={result}
            onClose={() => setPicked(null)}
          />
        )}
      </div>
    );
  };
  const cols = 'grid grid-cols-[22px_28px_1fr_1fr_52px_14px] items-center gap-1 text-center';

  return (
    <Box>
      <p className="text-[11px] font-bold text-gray-700 dark:text-zinc-200 break-keep">
        점수 = {rule.core} 장수 × 100 + {rule.sub} × 10
      </p>
      {changed}
      <div className={`${cols} text-[10.5px] font-bold text-gray-500 dark:text-zinc-400`}>
        <span>순위</span>
        <span>번호</span>
        <span>{rule.core}<br />(×100)</span>
        <span>{rule.sub}<br />(×10)</span>
        <span>점수</span>
        <span />
      </div>
      {rows.map(({ n, e, score }, i) => {
        const tied = rows.filter((r) => r.score === score).length > 1;
        const isOpen = open === n;
        return (
          <div key={n} className="border-t border-gray-200 dark:border-zinc-700">
            <button
              onClick={() => {
                setOpen(isOpen ? null : n);
                setPicked(null);
              }}
              aria-expanded={isOpen}
              className={`${cols} w-full py-1 text-[11px] font-bold text-gray-900 dark:text-zinc-100`}
            >
              <span>{i + 1}</span>
              <SmallBall n={n} />
              <span>{e?.core.size ?? 0}장</span>
              <span>{e?.sub ?? 0}번</span>
              <span className="text-orange-500">
                {score}
                {tied && <span className="block text-[9.5px] text-gray-400">나옴 {appear.get(n) || 0}</span>}
              </span>
              {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
            </button>
            {isOpen && (
              <div className="mb-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 p-2 text-[11px] text-gray-700 dark:text-zinc-200 flex flex-col gap-1 break-keep">
                {list('core', rule.coreList, e?.core ?? new Set(), n)}
                {list('sub', rule.subList, e?.subTickets ?? new Set(), n)}
                <div className="text-gray-500 dark:text-zinc-400">이번 회차 복권 전체에서 {appear.get(n) || 0}번 나왔어요.</div>
              </div>
            )}
          </div>
        );
      })}
      <Note>번호 줄을 누르면 복권 목록이 펼쳐지고, 복권 번호를 누르면 그 복권 표가 보여요. 복권 번호는 &lsquo;패턴 분석&rsquo;에서 보는 번호와 같아요.</Note>
      <Note>점수가 같으면 이번 회차에 더 많이 나온 번호가 앞이에요. 패턴에 한 번도 안 나온 번호는 상위 10개에 넣지 않아요.</Note>
      <Note>
        조합은 점수 상위 15개 번호 안에서 합계 점수가 높은 순으로 6개씩 만들어요. (5개 이상 겹치는 조합은 제외)
        {method === 'D' ? ' 해당 번호가 6개보다 적으면 조합이 없어요.' : ' 패턴 번호가 15개보다 적으면 많이 나온 번호로 채워요.'}
      </Note>
    </Box>
  );
}
