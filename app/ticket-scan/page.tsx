'use client';

// 💡 복권 패턴 분석 = 연결 분석 화면 ('입력' · '내 복권'은 홈 화면 메뉴로 옮겨짐)
import { useRouter } from 'next/navigation';
import ScanShell from './ScanShell';
import ConnectTab from './ConnectTab';

export default function TicketScanPage() {
  const router = useRouter();
  return (
    <ScanShell title="패턴 분석">
      <ConnectTab onGoToInput={() => router.push('/ticket-input')} />
    </ScanShell>
  );
}
