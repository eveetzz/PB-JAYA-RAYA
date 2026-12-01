import { useState } from 'react';
import { Eye, EyeOff, Loader2, ShieldCheck, AlertCircle, CheckCircle2 } from 'lucide-react';
import { authApi } from '../../auth/api/auth.api';
import { useAuth } from '../../../context/AuthContext';
import { controlClass } from '../../../components/common/formStyles';

const MIN_LENGTH = 8;

// Satu baris input password dengan toggle show/hide.
// Dibuat di module scope supaya tidak remount setiap render.
function PasswordField({ id, label, value, onChange, disabled, autoComplete }) {
  const [show, setShow] = useState(false);

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          autoComplete={autoComplete}
          className={`${controlClass} pr-12`}
        />
        <button
          type="button"
          onClick={() => setShow((prev) => !prev)}
          disabled={disabled}
          aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'}
          className="absolute right-1 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-md text-muted transition hover:bg-surface disabled:opacity-50"
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}

export default function ChangePasswordForm() {
  const { loadUser } = useAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!currentPassword) {
      setError('Password lama wajib diisi.');
      return;
    }
    if (newPassword.length < MIN_LENGTH) {
      setError(`Password baru minimal ${MIN_LENGTH} karakter.`);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Konfirmasi password tidak cocok.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('Password baru tidak boleh sama dengan password lama.');
      return;
    }

    setSubmitting(true);
    try {
      await authApi.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      resetForm();
      setSuccess('Password berhasil diganti.');
      // Segarkan data user agar penanda di sidebar langsung hilang.
      await loadUser();
    } catch (err) {
      const details = err.response?.data?.errors;
      const firstDetail = Array.isArray(details) ? details[0]?.message : null;
      setError(
        firstDetail ||
          err.response?.data?.message ||
          err.response?.data?.error ||
          'Gagal mengganti password. Coba lagi.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-5 rounded-lg border border-line bg-white p-4 sm:p-6"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-light">
          <ShieldCheck className="w-5 h-5 text-brand" />
        </div>
        <div className="flex flex-col">
          <span className="text-base font-semibold text-ink">Ganti Password</span>
          <span className="text-sm text-muted">
            Masukkan password lama, lalu password baru dua kali untuk memastikan
            tidak ada salah ketik.
          </span>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          <CheckCircle2 className="mt-0.5 w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <PasswordField
        id="current-password"
        label="Password lama"
        value={currentPassword}
        onChange={setCurrentPassword}
        disabled={submitting}
        autoComplete="current-password"
      />

      <PasswordField
        id="new-password"
        label="Password baru"
        value={newPassword}
        onChange={setNewPassword}
        disabled={submitting}
        autoComplete="new-password"
      />

      <PasswordField
        id="confirm-password"
        label="Ulangi password baru"
        value={confirmPassword}
        onChange={setConfirmPassword}
        disabled={submitting}
        autoComplete="new-password"
      />

      <span className="text-xs text-muted">
        Minimal {MIN_LENGTH} karakter. Gunakan kombinasi huruf dan angka.
      </span>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand px-5 py-3 text-base font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60 sm:w-auto sm:text-sm"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          {submitting ? 'Menyimpan...' : 'Simpan Password'}
        </button>
      </div>
    </form>
  );
}
