'use client';

// 💡 복권 입력 · 내 복권 · 연결 분석 화면이 함께 쓰는 틀 (🏠 홈 · 제목 · ⚙ 설정)
//    휴대폰 연동과 지난 회차 자동 확정도 여기서 시작 → 세 화면 어디서 열어도 똑같이 동작
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Home, Settings } from 'lucide-react';
import SettingsModal from './SettingsModal';
import { startCloudSync } from '../lib/cloudSync';
import { startAutoFreeze } from '../lib/drawSnapshot';

export default function ScanShell({ title, children }: { title: string; children: React.ReactNode }) {
  const [isMounted, setIsMounted] = useState(false);
  const [showSettings, setShowSettings] = useState(false); // 💡 설정 창 (제미나이 API 키)

  // 휴대폰에 저장된 복권 데이터를 불러온 뒤에 화면을 그림
  useEffect(() => {
    setIsMounted(true);
    startCloudSync(); // 💡 PC ↔ 휴대폰 연동 (로그인되어 있으면 자동으로 맞춤)
    startAutoFreeze(); // 💡 추첨이 끝난 회차 기록 자동 확정 (지난 회차 결과 고정)
  }, []);

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-black flex items-center justify-center sm:p-4 transition-colors duration-300">
      <div className="w-full max-w-[400px] sm:aspect-[9/16] bg-white dark:bg-zinc-900 relative flex flex-col shadow-2xl sm:rounded-[3rem] overflow-hidden h-[100dvh] sm:h-auto border-[6px] border-white dark:border-zinc-800 transition-colors duration-300">

        {/* 상단 헤더 */}
        <header className="flex items-center justify-between px-4 pt-4 pb-3 shrink-0">
          <Link href="/" className="p-2 -ml-2 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-500 dark:text-zinc-400 transition-colors">
            <Home size={20} />
          </Link>
          <h1 className="text-[16px] font-black bg-gradient-to-r from-amber-500 to-orange-500 bg-clip-text text-transparent tracking-tight">
            {title}
          </h1>
          {/* 💡 설정 버튼 (제미나이 API 키) */}
          <button onClick={() => setShowSettings(true)} className="p-2 -mr-2 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-500 dark:text-zinc-400 transition-colors">
            <Settings size={20} />
          </button>
        </header>

        {/* 💡 화면 내용 (스크롤) */}
        <div className="flex-1 overflow-y-auto px-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {isMounted && children}
        </div>

        {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
      </div>
    </div>
  );
}
