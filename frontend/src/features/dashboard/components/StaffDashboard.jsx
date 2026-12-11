import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Dumbbell,
  ChevronRight,
  Trophy,
  User,
} from 'lucide-react';
import { ROLES } from '../../../constants/role';
import DashboardHero from './DashboardHero';
import QuickAccess from './QuickAccess';
import { SectionHeader } from './DashboardPanels';

export default function StaffDashboard({ user, data }) {
  const isCoach = user?.role === ROLES.PELATIH;
  const profile = isCoach ? user?.pelatih : user?.official;
  const nama = profile?.namaLengkap || (isCoach ? 'Coach' : 'Official');
  const status = profile?.statusPelatih || profile?.statusOfficial || user?.statusAkun;
  const uid = isCoach ? user?.uidPelatih : user?.uidOfficial;

  const detailPath = isCoach
    ? uid
      ? `/pelatih-official/pelatih/${uid}`
      : null
    : uid
      ? `/pelatih-official/official/${uid}`
      : null;

  const items = [
    {
      key: 'biodata',
      title: 'Biodata',
      description: 'Informasi data diri',
      icon: User,
      to: detailPath,
    },
    {
      key: 'tes-fisik',
      title: 'Tes Fisik',
      description: 'Laporan tes fisik atlet',
      icon: ClipboardList,
      to: '/tes-fisik/laporan',
    },
    {
      key: 'ranking',
      title: 'Ranking',
      description: 'Klasemen atlet',
      icon: Trophy,
      to: '/ranking',
    },
  ];

  return (
    <div className="space-y-6">
      <DashboardHero
        title={`Selamat Datang, ${nama}`}
        subtitle="Pantau performa atlet dan kelola kurikulum kepelatihan dengan sistem terpadu PB Jaya Raya."
        stats={[
          { label: 'Total Atlet', value: data.totalAtlet },
          { label: 'Atlet Aktif', value: data.atletAktif },
        ]}
        status={status}
      />

      <QuickAccess items={items} />

      <section className="space-y-3.5">
        <SectionHeader icon={Dumbbell} title="Program Latihan" />
        <Link
          to="/tes-fisik"
          className="bg-white rounded-xl border border-[#F3D8D8] p-4 flex items-center justify-between gap-3 shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:border-[#E5B8B8] transition-colors"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
              <Dumbbell className="w-5 h-5" strokeWidth={1.8} />
            </div>
            <div className="min-w-0">
              <h3 className="text-[13.5px] font-bold text-[#1E293B] truncate">
                Menu Latihan Fisik
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                Buka halaman tes fisik
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 shrink-0 text-slate-400" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}