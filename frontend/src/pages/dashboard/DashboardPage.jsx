import { Loader2 } from 'lucide-react';
import { ROLES } from '../../constants/role';
import { useAuth } from '../../context/AuthContext';
import useDashboardData from '../../features/dashboard/hooks/useDashboardData';
import AthleteDashboard from '../../features/dashboard/components/AthleteDashboard';
import StaffDashboard from '../../features/dashboard/components/StaffDashboard';
import AdminDashboard from '../../features/dashboard/components/AdminDashboard';

export default function DashboardPage() {
  const { user } = useAuth();
  const data = useDashboardData(user);
  const role = user?.role;

  const content =
    role === ROLES.ATLET ? (
      <AthleteDashboard user={user} data={data} />
    ) : role === ROLES.PELATIH || role === ROLES.OFFICIAL ? (
      <StaffDashboard user={user} data={data} />
    ) : (
      <AdminDashboard user={user} data={data} />
    );

  return (
    <div className="min-h-full w-full bg-[#FAFAFA] px-4 py-6 font-sans text-slate-900 antialiased sm:px-6 lg:px-8">
      <div className="w-full space-y-6">
        {data.error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {data.error}
          </div>
        )}

        {data.loading ? (
          <div className="flex items-center justify-center gap-2 py-24 text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Memuat dashboard...
          </div>
        ) : (
          content
        )}
      </div>
    </div>
  );
}