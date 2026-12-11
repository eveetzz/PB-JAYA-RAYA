import { Link } from 'react-router-dom';
import { User } from 'lucide-react';
import { getLevelTheme } from '../../../constants/competition';
import { labelSektor } from '../../ranking/constants';

const SECTION_CARD =
  'bg-white rounded-xl border border-[#F3D8D8] p-6 shadow-[0_1px_2px_rgba(0,0,0,0.02)]';

export function SectionHeader({ icon: Icon, title, action }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-4 px-0.5">
      <div className="flex items-center gap-2.5">
        {Icon && (
          <Icon className="w-5 h-5 text-[#C8102E]" strokeWidth={2.2} />
        )}
        <h2 className="text-[17px] font-bold text-[#1E293B]">{title}</h2>
      </div>
      {action && (
        <Link
          to={action.to}
          className="text-xs sm:text-[13px] font-semibold text-[#C8102E] hover:text-[#8B0000] transition-colors"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}

export function PanelCard({ icon, title, action, children }) {
  return (
    <section className={SECTION_CARD}>
      <SectionHeader icon={icon} title={title} action={action} />
      {children}
    </section>
  );
}

export function PanelEmpty({ children }) {
  return (
    <p className="rounded-lg border border-dashed border-[#EED6D6] px-4 py-6 text-center text-sm text-slate-500">
      {children}
    </p>
  );
}

const formatAgendaDate = (value) => {
  if (!value) return { month: '-', day: '-' };
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { month: '-', day: '-' };

  return {
    month: date
      .toLocaleDateString('id-ID', { month: 'short' })
      .replace('.', '')
      .toUpperCase(),
    day: date.toLocaleDateString('id-ID', { day: '2-digit' }),
  };
};

export function AgendaList({ items = [] }) {
  if (items.length === 0) {
    return <PanelEmpty>Belum ada agenda mendatang.</PanelEmpty>;
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8 xl:grid-cols-3">
      {items.map((item) => {
        const date = formatAgendaDate(item.tanggalMulai);
        const accent = getLevelTheme(item.levelTurnamen).borderAccent;
        return (
          <div
            key={item.uidTurnamen}
            className={`flex items-center gap-4 border-l-4 ${accent} pl-4 py-1.5 rounded-l-[2px]`}
          >
            <span className="text-xl sm:text-[22px] font-bold text-[#1E293B] tracking-tight shrink-0">
              {date.month}
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#1E293B] truncate">
                {item.namaTurnamen}
              </h3>
              <p className="text-xs sm:text-[13px] text-slate-500 mt-0.5 truncate">
                {item.lokasiTurnamen || 'Lokasi belum diisi'}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function RankingTable({ rows = [] }) {
  if (rows.length === 0) {
    return <PanelEmpty>Belum ada data ranking.</PanelEmpty>;
  }

  return (
    <div className="overflow-hidden rounded-lg border border-[#EED6D6]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-left border-collapse">
          <thead>
            <tr className="bg-[#EEF2F7] border-b border-[#EED6D6]">
              <th className="py-3 px-4 sm:px-6 text-[11px] font-semibold uppercase tracking-wider text-slate-600 w-16">
                Rank
              </th>
              <th className="py-3 px-4 sm:px-6 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                Nama Atlet
              </th>
              <th className="py-3 px-4 sm:px-6 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                Kategori
              </th>
              <th className="py-3 px-4 sm:px-6 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                Poin
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EED6D6] bg-white">
            {rows.map((row) => (
              <tr
                key={row.uidRanking}
                className="hover:bg-slate-50/70 transition-colors"
              >
                <td className="py-3.5 px-4 sm:px-6 text-[13px] font-bold text-[#1E293B]">
                  {row.rank}
                </td>
                <td className="py-3.5 px-4 sm:px-6 text-[13px] font-medium text-[#1E293B]">
                  {row.namaAtlet || '-'}
                  {row.namaPasangan && (
                    <span className="text-slate-500"> / {row.namaPasangan}</span>
                  )}
                </td>
                <td className="py-3.5 px-4 sm:px-6 text-[13px] font-medium text-[#1E293B]">
                  {labelSektor(row.sektor)}
                </td>
                <td className="py-3.5 px-4 sm:px-6 text-right text-[13px] font-bold text-[#C8102E]">
                  {Number(row.skorTotal || 0).toLocaleString('id-ID')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PeopleCards({ items = [], emptyText }) {
  if (items.length === 0) {
    return <PanelEmpty>{emptyText}</PanelEmpty>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
      {items.map((item) => (
        <div
          key={item.uid}
          className="bg-white rounded-xl border border-[#F3D8D8] p-4 flex items-center gap-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:border-[#E5B8B8] transition-colors"
        >
          <div className="w-12 h-12 rounded-xl bg-[#D8E6FB] text-slate-600 flex items-center justify-center shrink-0">
            <User className="w-5 h-5" strokeWidth={1.8} />
          </div>
          <div className="min-w-0">
            <h3 className="text-[13.5px] font-bold text-[#1E293B] truncate">
              {item.namaLengkap || '-'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {item.sektorUtama || item.nomorTelp || '-'}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}