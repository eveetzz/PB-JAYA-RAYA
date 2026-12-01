import { AlertCircle } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import ChangePasswordForm from '../components/ChangePasswordForm';

export default function SettingsPage() {
  const { user } = useAuth();

  return (
    <div className="w-full flex flex-col gap-6 bg-surface px-4 md:px-6 py-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold text-ink sm:text-2xl">Settings</h1>
        <p className="text-sm text-muted">
          Kelola keamanan akun Anda.
        </p>
      </div>

      {user?.mustChangePassword && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
          <AlertCircle className="mt-0.5 w-5 h-5 shrink-0 text-amber-500" />
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-semibold text-amber-800">
              Password Anda masih password sementara
            </span>
            <span className="text-sm text-amber-700">
              Sebaiknya ganti password sekarang agar akun Anda aman.
            </span>
          </div>
        </div>
      )}

      <div className="max-w-xl">
        <ChangePasswordForm />
      </div>
    </div>
  );
}
