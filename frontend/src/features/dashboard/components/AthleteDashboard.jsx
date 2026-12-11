import {
  ClipboardList,
  FileText,
  Trophy,
  User,
} from 'lucide-react';
import DashboardHero from './DashboardHero';
import QuickAccess from './QuickAccess';

export default function AthleteDashboard({ user, data }) {
  const uidAtlet = user?.uidAtlet;
  const nama = user?.atlet?.namaLengkap || 'Atlet';

  const items = [
    {
      key: 'biodata',
      title: 'Biodata',
      description: 'Informasi data diri',
      icon: User,
      to: uidAtlet ? `/atlet/${uidAtlet}` : null,
    },
    {
      key: 'pertandingan',
      title: 'Laporan Pertandingan',
      description: 'Lihat hasil laporan pertandingan kamu',
      icon: FileText,
      to: uidAtlet ? `/atlet/${uidAtlet}?tab=pertandingan` : null,
    },
    {
      key: 'tes-fisik',
      title: 'Tes Fisik',
      description: 'Lihat hasil tes fisik kamu',
      icon: ClipboardList,
      to: uidAtlet ? `/atlet/${uidAtlet}?tab=tes-fisik` : null,
    },
    {
      key: 'ranking',
      title: 'Ranking',
      description: 'Klasemen dan riwayat ranking',
      icon: Trophy,
      to: uidAtlet ? `/atlet/${uidAtlet}?tab=ranking` : null,
    },
  ];

  return (
    <div className="space-y-6">
      <DashboardHero
        title={`Selamat Datang, ${nama}`}
        subtitle="Pantau hasil pertandingan, tes fisik, dan posisi ranking kamu."
        stats={[
          {
            label: 'Current Rank',
            value: data.currentRank ? `#${data.currentRank.rank}` : '-',
            hint: data.currentRank?.label,
          },
        ]}
      />
      <QuickAccess items={items} />
    </div>
  );
}