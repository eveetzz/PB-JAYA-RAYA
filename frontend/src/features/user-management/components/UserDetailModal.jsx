import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import Modal from '../../../components/common/Modal';
import { controlClass } from '../../../components/common/formStyles';
import Badge from '../../../components/common/Badge';
import { STATUS_AKUN } from '../../../constants/role';

export default function UserDetailModal({
  open,
  onClose,
  user,
  onSaveEmail,
  onToggleStatus,
}) {
  const [editing, setEditing] = useState(false);
  const [email, setEmail] = useState(user?.email || '');
  const [status, setStatus] = useState(user?.statusAkun || STATUS_AKUN.AKTIF);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!user) return null;

  const currentIsAktif = user.statusAkun === STATUS_AKUN.AKTIF;

  const rows = [
    { label: 'NAMA LENGKAP', value: user.namaLengkap || '-' },
    {
      label: 'EMAIL',
      value: (
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={!editing}
          className={`w-full rounded-lg px-3 py-2 text-base sm:text-[15px] font-medium ${
            editing
              ? 'border border-brand/25 bg-surface/50 text-ink transition focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/15'
              : 'border border-transparent bg-transparent text-ink'
          } disabled:cursor-default`}
        />
      ),
    },
    { label: 'ROLE', value: user.role || '-' },
    {
      label: 'STATUS AKUN',
      value: editing ? (
        <div className="flex flex-col gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className={controlClass}
          >
            <option value={STATUS_AKUN.AKTIF}>Aktif</option>
            <option value={STATUS_AKUN.NONAKTIF}>Nonaktif</option>
          </select>
          {status === STATUS_AKUN.NONAKTIF && (
            <span className="text-[11px] leading-4 text-red-700">
              Menonaktifkan akun mencabut akses login pengguna (soft delete).
              Data personil tetap tersimpan.
            </span>
          )}
        </div>
      ) : (
        <Badge variant={currentIsAktif ? 'aktif' : 'nonaktif'}>
          {user.statusAkun}
        </Badge>
      ),
    },
  ];

  const resetEdit = () => {
    setEditing(false);
    setEmail(user.email || '');
    setStatus(user.statusAkun || STATUS_AKUN.AKTIF);
    setError('');
  };

  const handleSave = async () => {
    setError('');
    setSubmitting(true);
    try {
      const nextEmail = email.trim();

      if (nextEmail && nextEmail !== user.email) {
        await onSaveEmail(user.uidUser, nextEmail);
      }

      if (status !== user.statusAkun) {
        await onToggleStatus(user.uidUser, status);
      }

      resetEdit();
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.errors?.[0]?.message ||
          'Gagal menyimpan perubahan akun',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Detail Akun"
      footer={
        editing ? (
          <>
            <button
              onClick={resetEdit}
              className="rounded-lg border border-brand/40 px-7 py-2.5 text-sm font-bold text-brand transition hover:bg-brand/5"
            >
              Batal
            </button>
            <button
              onClick={handleSave}
              disabled={submitting}
              className="flex items-center justify-center gap-2 rounded-lg bg-brand px-8 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-brand-dark disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Simpan
            </button>
          </>
        ) : (
          <>
            <button
              onClick={onClose}
              className="rounded-lg border border-brand/40 px-7 py-2.5 text-sm font-bold text-brand transition hover:bg-brand/5"
            >
              Batal
            </button>
            <button
              onClick={() => setEditing(true)}
              className="rounded-lg bg-brand px-8 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-brand-dark"
            >
              Edit Akun
            </button>
          </>
        )
      }
    >
      <div className="flex flex-col gap-4">
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex flex-col bg-white rounded-lg border border-line overflow-hidden"
            >
              <div className="bg-surface px-3.5 py-1.5 border-b border-line">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
                  {row.label}
                </span>
              </div>
              <div className="px-3.5 py-2.5">
                {typeof row.value === 'string' ? (
                  <span className="text-[15px] font-medium text-ink">
                    {row.value}
                  </span>
                ) : (
                  row.value
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}