import { useState } from 'react';
import { Loader2, CheckCircle2 } from 'lucide-react';
import Modal from '../../../components/common/Modal';
import { controlClass } from '../../../components/common/formStyles';

export default function CreateUserModal({ open, onClose, user, onSubmit }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  if (!user) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await onSubmit({
        uid: user.uid,
        email: email.trim(),
        role: user.role,
      });

      const failed = res?.data?.failed ?? [];
      const success = res?.data?.success ?? [];
      if (success.length === 0) {
        setError(failed[0]?.reason || 'Gagal membuat akun');
        return;
      }

      setResult(res);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.errors?.[0]?.message ||
          err.response?.data?.data?.failed?.[0]?.reason ||
          'Gagal membuat akun',
      );
    } finally {
      setLoading(false);
    }
  };

  const temporaryPassword =
    result?.data?.success?.[0]?.temporaryPassword ?? null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Buat Akun"
      footer={
        result ? (
          <button
            onClick={onClose}
            className="rounded-lg bg-brand px-8 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-brand-dark"
          >
            Selesai
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-brand/40 px-7 py-2.5 text-sm font-bold text-brand transition hover:bg-brand/5"
            >
              Batal
            </button>
            <button
              type="submit"
              form="create-user-form"
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-lg bg-brand px-8 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-brand-dark disabled:opacity-60"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Buat Akun
            </button>
          </>
        )
      }
    >
      {result ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <CheckCircle2 className="w-12 h-12 text-green-600" />
          <span className="text-base font-semibold text-ink">
            Akun berhasil dibuat
          </span>
          <span className="text-sm text-muted">
            Email <span className="font-medium">{user.email || email}</span>{' '}
            sudah terdaftar.
          </span>
          {temporaryPassword && (
            <div className="w-full rounded-lg bg-brand-light border border-line px-4 py-3">
              <span className="text-xs text-muted">Password sementara</span>
              <div className="text-lg font-bold tracking-wide text-ink">
                {temporaryPassword}
              </div>
              <span className="text-xs text-muted">
                Disarankan mengganti password lewat menu Settings setelah login.
              </span>
            </div>
          )}
        </div>
      ) : (
        <form
          id="create-user-form"
          onSubmit={handleSubmit}
          className="flex flex-col gap-5"
        >
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-ink">Nama</label>
              <input
                type="text"
                value={user.namaLengkap || ''}
                disabled
                className={controlClass}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-ink">Role</label>
              <input
                type="text"
                value={user.role || ''}
                disabled
                className={controlClass}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-ink">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Masukkan email untuk didaftarkan"
              required
              className={controlClass}
            />
            <span className="text-[11px] text-muted">
              Email ini akan digunakan untuk login dan menerima password
              sementara.
            </span>
          </div>
        </form>
      )}
    </Modal>
  );
}
