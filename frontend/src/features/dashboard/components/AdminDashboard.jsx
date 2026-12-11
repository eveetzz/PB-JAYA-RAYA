import { BarChart2, Calendar, Whistle } from 'lucide-react';
import { ROLES } from '../../../constants/role';
import DashboardHero from './DashboardHero';
import {
  AgendaList,
  PanelCard,
  PeopleCards,
  RankingTable,
  SectionHeader,
} from './DashboardPanels';

export default function AdminDashboard({ user, data }) {
  const nama = user?.role === ROLES.MANAJEMEN ? 'Manajemen' : 'Admin';

  return (
    <div className="space-y-6">
      <DashboardHero
        title={`Selamat Datang, ${nama}`}
        subtitle="Pantau performa atlet dan kelola kurikulum kepelatihan dengan sistem terpadu PB Jaya Raya."
        stats={[
          { label: 'Total Atlet', value: data.totalAtlet },
          { label: 'Total Pelatih', value: data.totalPelatih },
        ]}
      />

      <PanelCard
        icon={Calendar}
        title="Agenda Mendatang"
        action={{ label: 'Lihat Turnamen', to: '/turnamen' }}
      >
        <AgendaList items={data.agenda} />
      </PanelCard>

      <PanelCard
        icon={BarChart2}
        title="Ranking Atlet"
        action={{ label: 'Lihat Semua', to: '/ranking' }}
      >
        <RankingTable rows={data.ranking} />
      </PanelCard>

      <section className="pt-1">
        <SectionHeader
          icon={Whistle}
          title="Daftar Pelatih"
          action={{ label: 'Manajemen Pelatih', to: '/pelatih-official' }}
        />
        <PeopleCards
          items={data.coaches}
          emptyText="Belum ada data pelatih."
        />
      </section>

      <section className="pt-1">
        <SectionHeader
          icon={Whistle}
          title="Daftar Official"
          action={{ label: 'Manajemen Official', to: '/pelatih-official' }}
        />
        <PeopleCards
          items={data.officials}
          emptyText="Belum ada data official."
        />
      </section>
    </div>
  );
}