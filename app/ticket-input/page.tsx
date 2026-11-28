'use client';

// 💡 복권 입력 (예전 '복권 패턴 분석 → 입력' 탭과 같은 화면)
import { useRouter } from 'next/navigation';
import ScanShell from '../ticket-scan/ScanShell';
import InputTab from '../ticket-scan/InputTab';

export default function TicketInputPage() {
  const router = useRouter();
  return (
    <ScanShell title="복권 입력">
      <InputTab onGoToList={() => router.push('/my-tickets')} />
    </ScanShell>
  );
}
