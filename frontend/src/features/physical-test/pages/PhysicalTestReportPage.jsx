import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronDown,
  Printer,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { physicalTestApi } from '../api/physical-test.api';
import { GENDER_LABEL, formatNilai, formatTanggal } from '../constants';
import '../physical-test-report.css';

const EMPTY_CELL = '-';

const tanggalCetak = () =>
  new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

export default function PhysicalTestReportPage() {
  const navigate = useNavigate();

  const [periods, setPeriods] = useState([]);
  const [uidPeriodeTes, setUidPeriodeTes] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState('');
  const [athletes, setAthletes] = useState([]);
  const [results, setResults] = useState([]);
  const [antropometri, setAntropometri] = useState([]);
  const [search, setSearch] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [minAge, setMinAge] = useState('');
  const [maxAge, setMaxAge] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await physicalTestApi.fetchPeriods({ limit: 100 });
        const daftar = res.data.data.data || [];
        if (cancelled) return;
        setPeriods(daftar);
        setUidPeriodeTes((prev) => prev || daftar[0]?.uidPeriodeTes || '');
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || 'Gagal memuat daftar periode tes.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const periodOptions = useMemo(
    () =>
      periods.filter(
        (item) => !jenisKelamin || item.jenisKelamin === jenisKelamin,
      ),
    [periods, jenisKelamin],
  );

  const selectedPeriod =
    periodOptions.find((item) => item.uidPeriodeTes === uidPeriodeTes) ||
    periodOptions[0] ||
    null;
  const effectiveUid = selectedPeriod?.uidPeriodeTes || '';

  useEffect(() => {
    let cancelled = false;

    (async () => {
      if (!effectiveUid) {
        setAthletes([]);
        setResults([]);
        return;
      }

      setLoading(true);
      setError('');
      try {
        const [athleteRes, resultRes, antropometriRes] = await Promise.all([
          physicalTestApi.fetchPeriodAthletes(effectiveUid),
          physicalTestApi.fetchPeriodResults(effectiveUid),
          physicalTestApi.fetchPeriodAnthropometry(effectiveUid),
        ]);
        if (cancelled) return;
        setAthletes(athleteRes.data.data.data || []);
        setResults(resultRes.data.data.data || []);
        setAntropometri(antropometriRes.data.data.data || []);
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || 'Gagal memuat laporan tes fisik.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [effectiveUid]);

  const resultMap = useMemo(() => {
    const map = new Map();
    for (const row of results) {
      const kode = row.jenisTes?.kode || '';
      const subKode = row.subTes?.kode || '';
      map.set(`${row.uidAtlet}|${kode}|${subKode}`, row);
    }
    return map;
  }, [results]);

  const reportRows = useMemo(() => {
    const antropometriMap = new Map(
      antropometri.map((row) => [row.uidAtlet, row]),
    );

    const ambil = (uidAtlet, kode, subKode = '', parameterKey = '') => {
      const row = resultMap.get(`${uidAtlet}|${kode}|${subKode}`);
      if (!row) return EMPTY_CELL;
      if (
        parameterKey &&
        row.parameter?.[parameterKey] !== undefined &&
        row.parameter?.[parameterKey] !== null &&
        row.parameter[parameterKey] !== ''
      ) {
        return formatNilai(row.parameter[parameterKey], row.jenisTes?.satuan);
      }
      return formatNilai(row.nilai, row.jenisTes?.satuan);
    };

    return athletes.map((athlete) => ({
      uidAtlet: athlete.uidAtlet,
      namaLengkap: athlete.namaLengkap,
      idPbsi: athlete.idPbsi,
      usia: athlete.usia,
      tinggiBadan: formatNilai(
        antropometriMap.get(athlete.uidAtlet)?.tinggiBadan,
        'cm',
      ),
      beratBadan: formatNilai(
        antropometriMap.get(athlete.uidAtlet)?.beratBadan,
        'kg',
      ),
      beep: ambil(athlete.uidAtlet, 'VO2MAX', 'BEEP'),
      yoyo: ambil(athlete.uidAtlet, 'VO2MAX', 'YOYO'),
      cooper: ambil(athlete.uidAtlet, 'VO2MAX', 'COOPER'),
      verticalJump1: ambil(
        athlete.uidAtlet,
        'VERTICAL_JUMP',
        '',
        'lompatan1',
      ),
      verticalJump2: ambil(
        athlete.uidAtlet,
        'VERTICAL_JUMP',
        '',
        'lompatan2',
      ),
      sitUp: ambil(athlete.uidAtlet, 'SIT_UP'),
      pushUp: ambil(athlete.uidAtlet, 'PUSH_UP'),
      backUp: ambil(athlete.uidAtlet, 'BACK_UP'),
      agilityKanan: ambil(athlete.uidAtlet, 'AGILITY', '', 'kanan'),
      agilityKiri: ambil(athlete.uidAtlet, 'AGILITY', '', 'kiri'),
      agilityBebas: ambil(athlete.uidAtlet, 'AGILITY', '', 'bebas'),
      sprint1: ambil(athlete.uidAtlet, 'SPRINT', '', 'waktu1'),
      sprint2: ambil(athlete.uidAtlet, 'SPRINT', '', 'waktu2'),
    }));
  }, [athletes, resultMap, antropometri]);

  const filteredRows = reportRows.filter((row) => {
    const teks = `${row.namaLengkap || ''} ${row.idPbsi || ''}`.toLowerCase();
    if (search.trim() && !teks.includes(search.trim().toLowerCase())) {
      return false;
    }
    const batasBawah = minAge === '' ? null : Number(minAge);
    const batasAtas = maxAge === '' ? null : Number(maxAge);
    if (
      Number.isFinite(batasBawah) &&
      Number(row.usia) < batasBawah
    ) {
      return false;
    }
    if (
      Number.isFinite(batasAtas) &&
      Number(row.usia) > batasAtas
    ) {
      return false;
    }
    return true;
  });

  const resetFilter = () => {
    setSearch('');
    setMinAge('');
    setMaxAge('');
    setJenisKelamin('');
  };

  return (
    <div className="physical-report-page">
      <div className="physical-report-toolbar no-print">
        <button
          type="button"
          onClick={() => navigate('/tes-fisik')}
          aria-label="Kembali ke Tes Fisik"
          className="physical-report-back"
        >
          <ArrowLeft size={16} />
          <span className="hidden sm:inline">Kembali ke Tes Fisik</span>
        </button>

        <div className="physical-report-heading">
          <div>
            <h1>Laporan Hasil Tes Fisik</h1>
            <p>Ringkasan performa fisik atlet per periode.</p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            aria-label="Cetak / Simpan PDF"
            className="physical-report-print"
          >
            <Printer size={15} />
            <span className="hidden sm:inline">Cetak / Simpan PDF</span>
          </button>
        </div>

        <div className="physical-report-filters">
          <div className="physical-report-search">
            <Search size={17} />
            <input
              type="text"
              placeholder="Cari nama atau ID PBSI..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="physical-report-select">
            <select
              value={jenisKelamin}
              onChange={(event) => setJenisKelamin(event.target.value)}
            >
              <option value="">Semua Kategori</option>
              <option value="L">Putra</option>
              <option value="P">Putri</option>
            </select>
            <ChevronDown size={15} />
          </div>

          <div className="physical-report-select">
            <select
              value={effectiveUid}
              onChange={(event) => setUidPeriodeTes(event.target.value)}
            >
              {periodOptions.map((item) => (
                <option key={item.uidPeriodeTes} value={item.uidPeriodeTes}>
                  Periode {item.periode} •{' '}
                  {GENDER_LABEL[item.jenisKelamin] || '-'} • {item.tahun}
                </option>
              ))}
            </select>
            <ChevronDown size={15} />
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced((value) => !value)}
            aria-label="Filter Lanjutan"
            className="physical-report-advanced-toggle"
          >
            <SlidersHorizontal size={14} />
            <span className="hidden sm:inline">Filter Lanjutan</span>
          </button>
        </div>

        {showAdvanced && (
          <div className="physical-report-advanced">
            <label>
              Usia Minimum
              <input
                type="number"
                min="0"
                placeholder="Usia minimum"
                value={minAge}
                onChange={(event) => setMinAge(event.target.value)}
              />
            </label>
            <label>
              Usia Maksimum
              <input
                type="number"
                min="0"
                placeholder="Usia maksimum"
                value={maxAge}
                onChange={(event) => setMaxAge(event.target.value)}
              />
            </label>
            <button type="button" onClick={resetFilter}>
              Reset Filter
            </button>
          </div>
        )}

        <p className="physical-report-count">
          {filteredRows.length} atlet pada laporan ini
        </p>
      </div>

      {error && (
        <div className="physical-report-error no-print">{error}</div>
      )}

      {loading ? (
        <div className="physical-report-loading no-print">
          Memuat laporan tes fisik...
        </div>
      ) : (
        <div className="physical-report-sheet">
          <header className="physical-report-doc-header">
            <div>
              <p className="physical-report-club">PB JAYA RAYA</p>
              <h2>Laporan Hasil Tes Fisik</h2>
            </div>
            <div className="physical-report-doc-meta">
              <p>
                Periode {selectedPeriod?.periode ?? '-'} •{' '}
                {GENDER_LABEL[selectedPeriod?.jenisKelamin] || '-'} •{' '}
                {selectedPeriod?.tahun ?? '-'}
              </p>
              <p>
                Pelaksanaan:{' '}
                {formatTanggal(selectedPeriod?.tanggalPelaksanaan)}
              </p>
              <p>Dicetak: {tanggalCetak()}</p>
            </div>
          </header>

          <div className="physical-report-table-wrap hidden md:block">
            <table className="physical-report-table">
              <thead>
                <tr>
                  <th rowSpan={2}>Nama Atlet</th>
                  <th rowSpan={2}>Usia</th>
                  <th rowSpan={2}>Tinggi Badan (cm)</th>
                  <th rowSpan={2}>Berat Badan (kg)</th>
                  <th colSpan={3}>VO2 Max</th>
                  <th colSpan={2}>Vertical Jump</th>
                  <th rowSpan={2}>Sit Up</th>
                  <th rowSpan={2}>Push Up</th>
                  <th rowSpan={2}>Back Up</th>
                  <th colSpan={3}>Agility</th>
                  <th colSpan={2}>Sprint</th>
                </tr>
                <tr>
                  <th>Beep</th>
                  <th>Yo-Yo</th>
                  <th>Cooper</th>
                  <th>1</th>
                  <th>2</th>
                  <th>Kanan</th>
                  <th>Kiri</th>
                  <th>Bebas</th>
                  <th>1</th>
                  <th>2</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.length > 0 ? (
                  filteredRows.map((row) => (
                    <tr key={row.uidAtlet}>
                      <td className="physical-report-name">
                        {row.namaLengkap || '-'}
                        <span>{row.idPbsi || '-'}</span>
                      </td>
                      <td>{row.usia}</td>
                      <td>{row.tinggiBadan}</td>
                      <td>{row.beratBadan}</td>
                      <td>{row.beep}</td>
                      <td>{row.yoyo}</td>
                      <td>{row.cooper}</td>
                      <td>{row.verticalJump1}</td>
                      <td>{row.verticalJump2}</td>
                      <td>{row.sitUp}</td>
                      <td>{row.pushUp}</td>
                      <td>{row.backUp}</td>
                      <td>{row.agilityKanan}</td>
                      <td>{row.agilityKiri}</td>
                      <td>{row.agilityBebas}</td>
                      <td>{row.sprint1}</td>
                      <td>{row.sprint2}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={17} className="physical-report-empty">
                      Tidak ada data laporan yang ditemukan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="no-print mt-4 grid grid-cols-1 gap-3 md:hidden">
            {filteredRows.length > 0 ? (
              filteredRows.map((row) => (
                <div
                  key={row.uidAtlet}
                  className="rounded-xl border border-line bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
                    <div>
                      <p className="font-bold text-ink">
                        {row.namaLengkap || '-'}
                      </p>
                      <p className="text-xs text-muted">{row.idPbsi || '-'}</p>
                    </div>
                    <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-muted">
                      {row.usia} tahun
                    </span>
                  </div>
                  <div className="mt-3 space-y-3">
                    {[
                      {
                        judul: 'Antropometri',
                        items: [
                          ['Tinggi Badan', row.tinggiBadan],
                          ['Berat Badan', row.beratBadan],
                        ],
                      },
                      {
                        judul: 'VO2 Max',
                        items: [
                          ['Beep', row.beep],
                          ['Yo-Yo', row.yoyo],
                          ['Cooper', row.cooper],
                        ],
                      },
                      {
                        judul: 'Vertical Jump',
                        items: [
                          ['Percobaan 1', row.verticalJump1],
                          ['Percobaan 2', row.verticalJump2],
                        ],
                      },
                      {
                        judul: 'Sit Up / Push Up / Back Up',
                        items: [
                          ['Sit Up', row.sitUp],
                          ['Push Up', row.pushUp],
                          ['Back Up', row.backUp],
                        ],
                      },
                      {
                        judul: 'Agility',
                        items: [
                          ['Kanan', row.agilityKanan],
                          ['Kiri', row.agilityKiri],
                          ['Bebas', row.agilityBebas],
                        ],
                      },
                      {
                        judul: 'Sprint',
                        items: [
                          ['Percobaan 1', row.sprint1],
                          ['Percobaan 2', row.sprint2],
                        ],
                      },
                    ].map((group) => (
                      <div key={group.judul} className="border-t border-line pt-3 first:border-0 first:pt-0">
                        <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-muted">
                          {group.judul}
                        </p>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                          {group.items.map(([label, value]) => (
                            <div key={label}>
                              <span className="block text-muted">{label}</span>
                              <span className="font-semibold text-ink">
                                {value}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-line bg-white px-4 py-8 text-center text-sm text-muted">
                Tidak ada data laporan yang ditemukan.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
