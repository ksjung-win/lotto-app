'use client';

// 💡 예측 & 당첨 대입 (홈 화면 메뉴): 회차·최소 벽을 고른 뒤, 방식 1~5 또는 당첨 대입 분석을 엶
import { useRouter } from 'next/navigation';
import ScanShell from '../ticket-scan/ScanShell';
import PredictMenu from './PredictMenu';

export default function PredictPage() {
  const router = useRouter();
  return (
    <ScanShell title="예측 & 당첨 대입">
      <PredictMenu onGoToInput={() => router.push('/ticket-input')} />
    </ScanShell>
  );
}
