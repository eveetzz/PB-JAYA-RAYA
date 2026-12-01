import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { physicalTestApi } from '../api/physical-test.api';
import StandardManager from '../components/StandardManager';
import TestTypeManager from '../components/TestTypeManager';

const TABS = [
  { key: 'standar', label: 'Standar Penilaian' },
  { key: 'tes', label: 'Jenis Tes' },
];

export default function PhysicalTestSettingsPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('standar');
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTests = useCallback(async () => {
    setError('');
    try {
      const res = await physicalTestApi.fetchTests({ includeInactive: true });
      setTests(res.data.data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Gagal memuat daftar jenis tes.',
      );
    }
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await loadTests();
      setLoading(false);
    })();
  }, [loadTests]);

  return (
    <div className="w-full flex flex-col gap-6 bg-surface px-4 md:px-6 py-6">
      <button
        type="button"
        onClick={() => navigate('/tes-fisik')}
        aria-label="Kembali ke Tes Fisik"
        className="flex items-center gap-1 self-start text-sm font-semibold text-brand hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        <span className="hidden sm:inline">Kembali ke Tes Fisik</span>
      </button>

      <div>
        <h1 className="text-xl md:text-2xl font-bold text-ink">
          Pengaturan Tes Fisik
        </h1>
        <p className="text-sm text-muted mt-1">
          Kelola jenis tes, sub tes, dan standar penilaian per jenis kelamin
          serta rentang usia.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 border-b border-line sm:flex sm:gap-6">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`pb-3 text-center text-sm font-semibold border-b-2 transition-colors sm:text-left ${
              activeTab === tab.key
                ? 'border-brand text-brand'
                : 'border-transparent text-muted hover:text-brand'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-20 text-muted">
          <Loader2 className="w-5 h-5 animate-spin" />
          Memuat pengaturan...
        </div>
      ) : activeTab === 'standar' ? (
        <StandardManager tests={tests} />
      ) : (
        <TestTypeManager tests={tests} onChanged={loadTests} />
      )}
    </div>
  );
}
