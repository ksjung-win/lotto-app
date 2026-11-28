'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight, LayoutList, Ticket as TicketIcon } from 'lucide-react';
import { useTicketStore } from '../store/useTicketStore';
import { useSnapshotStore } from '../store/useSnapshotStore';
import { runConnectAnalysis } from '../lib/connectPattern';
import { readEdits, EDITS_REMOTE_EVENT } from '../lib/editsStore';
import { METHODS, MethodKey } from '../lib/connectPredict';
import Step7View from '../ticket-scan/ConnectStep7';

type View = 'menu' | MethodKey | 'report';
const MIN_OPTIONS = [3, 4, 5, 6]; // 구역을 막는 번호(벽)의 최소 개수

const chipBase = 'shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors';
const chipOn = 'bg-amber-500 text-white border-amber-500';
const chipOff = 'bg-white dark:bg-zinc-900 text-gray-600 dark:text-zinc-400 border-gray-200 dark:border-zinc-700';

const MENU: { key: Exclude<View, 'menu'>; label: string; desc: string }[] = [
  ...METHODS.map((m) => ({ key: m.key, label: `${m.no}. ${m.label}`, desc: m.desc })),
  { key: 'report', label: '당첨 대입 · 지난 성적', desc: '당첨 번호 분석과 방식별 성적표' },
];

export default function PredictMenu({ onGoToInput }: { onGoToInput: () => void }) {
  const tickets = useTicketStore((st) => st.tickets);
  const snapshots = useSnapshotStore((st) => st.snapshots); // 💡 기록이 확정된(잠긴) 회차
  const [view, setView] = useState<View>('menu');
  const [pickedRound, setPickedRound] = useState<number | null>(null);
  const [minLen, setMinLen] = useState(3);
  const [editVer, setEditVer] = useState(0); // 연동으로 직접 수정 내용이 바뀌면 다시 계산

  const roundList = useMemo(() => {
    const map = new Map<number, number>();
    tickets.forEach((t) => map.set(t.round, (map.get(t.round) || 0) + 1));
    return Array.from(map.entries()).map(([round, count]) => ({ round, count })).sort((a, b) => b.round - a.round);
  }, [tickets]);
  // 고른 회차가 없으면 가장 최근 회차
  const round = roundList.some((r) => r.round === pickedRound) ? pickedRound : roundList[0]?.round ?? null;

  useEffect(() => {
    const reload = () => setEditVer((v) => v + 1);
    window.addEventListener(EDITS_REMOTE_EVENT, reload);
    return () => window.removeEventListener(EDITS_REMOTE_EVENT, reload);
  }, []);

  const roundTickets = useMemo(
    () => tickets.filter((t) => t.round === round).sort((a, b) => a.createdAt - b.createdAt),
    [tickets, round]
  );
  // 💡 패턴 분석과 같은 계산 (1단계에서 직접 수정한 내용 포함)
  const result = useMemo(() => {
    const e = round === null ? { off: {}, add: {}, flip: {} } : readEdits(round);
    return runConnectAnalysis(roundTickets, minLen, e.off, e.add, e.flip);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundTickets, round, minLen, editVer]);

  if (round === null) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-16 px-6 gap-3">
        <div className="w-14 h-14 bg-gray-100 dark:bg-zinc-800 rounded-2xl flex items-center justify-center text-gray-400">
          <TicketIcon size={26} />
        </div>
        <h2 className="text-base font-bold text-gray-800 dark:text-zinc-200">분석할 복권이 없습니다</h2>
        <p className="text-xs text-gray-500 dark:text-zinc-400 break-keep">먼저 홈 화면의 &lsquo;복권 입력&rsquo;에서 복권을 등록해 주세요.</p>
        <button onClick={onGoToInput} className="mt-1 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-sm font-bold rounded-xl shadow-md">
          복권 등록하러 가기
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 pb-4">
      {/* 💡 회차 선택 */}
      <div className="flex gap-1.5 overflow-x-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none] -mx-1 px-1">
        {roundList.map((r) => (
          <button key={r.round} onClick={() => setPickedRound(r.round)} className={`${chipBase} rounded-full ${round === r.round ? chipOn : chipOff}`}>
            {snapshots[r.round] && '🔒'}{r.round}회 <span className="opacity-75">({r.count}장)</span>
          </button>
        ))}
      </div>

      {/* 💡 최소 벽 개수 */}
      <div className="flex items-center gap-1.5">
        <span className="text-[11px] font-bold text-gray-500 dark:text-zinc-400 mr-1">최소 벽</span>
        {MIN_OPTIONS.map((m) => (
          <button key={m} onClick={() => setMinLen(m)} className={`${chipBase} ${minLen === m ? chipOn : chipOff}`}>
            {m}개
          </button>
        ))}
        <span className="ml-auto text-[10.5px] text-gray-400 dark:text-zinc-500">누적 {roundTickets.length}장 기준</span>
      </div>

      {view === 'menu' ? (
        <div className="flex flex-col gap-2.5">
          {MENU.map((m) => (
            <button
              key={m.key}
              onClick={() => setView(m.key)}
              className="w-full flex items-center gap-2 px-4 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md active:scale-[0.98] transition-transform text-left"
            >
              <div className="flex-1 min-w-0">
                <div className="text-[15px] font-black">{m.label}</div>
                <div className="text-[10.5px] font-bold opacity-85 truncate">{m.desc}</div>
              </div>
              <ChevronRight size={18} className="shrink-0" />
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="flex justify-end">
            <button
              onClick={() => setView('menu')}
              className="shrink-0 flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[13px] font-black shadow-md active:scale-95 transition-transform"
            >
              <LayoutList size={16} /> 메뉴
            </button>
          </div>
          <Step7View round={round} tickets={tickets} roundTickets={roundTickets} result={result} minLen={minLen} mode={view} />
        </>
      )}
    </div>
  );
}
