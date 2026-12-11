import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

function QuickAccessCard({ item }) {
  const Icon = item.icon;
  const content = (
    <>
      <div className="w-12 h-12 rounded-xl bg-[#D8E6FB] text-slate-600 flex items-center justify-center shrink-0">
        {Icon && <Icon className="w-5 h-5" strokeWidth={1.8} />}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-[13.5px] font-bold text-[#1E293B] truncate">
          {item.title}
        </h3>
        <p className="text-xs text-slate-500 mt-0.5 truncate">
          {item.description}
        </p>
      </div>
      {item.to && (
        <ChevronRight className="w-4 h-4 shrink-0 text-slate-400" aria-hidden="true" />
      )}
    </>
  );

  if (!item.to) {
    return (
      <div className="bg-white rounded-xl border border-[#F3D8D8] p-4 flex items-center gap-3.5 opacity-60">
        {content}
      </div>
    );
  }

  return (
    <Link
      to={item.to}
      className="bg-white rounded-xl border border-[#F3D8D8] p-4 flex items-center gap-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:border-[#E5B8B8] transition-colors"
    >
      {content}
    </Link>
  );
}

export default function QuickAccess({ items = [] }) {
  if (items.length === 0) return null;

  return (
    <section className="space-y-3.5">
      <h2 className="px-0.5 text-[17px] font-bold text-[#1E293B]">
        Akses Cepat
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        {items.map((item) => (
          <QuickAccessCard key={item.key || item.title} item={item} />
        ))}
      </div>
    </section>
  );
}