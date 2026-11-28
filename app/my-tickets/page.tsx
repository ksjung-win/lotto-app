'use client';

// 💡 내 복권 (예전 '복권 패턴 분석 → 내 복권' 탭과 같은 화면)
import { useRouter } from 'next/navigation';
import ScanShell from '../ticket-scan/ScanShell';
import TicketListTab from '../ticket-scan/TicketListTab';

export default function MyTicketsPage() {
  const router = useRouter();
  return (
    <ScanShell title="내 복권">
      <TicketListTab onGoToInput={() => router.push('/ticket-input')} />
    </ScanShell>
  );
}
