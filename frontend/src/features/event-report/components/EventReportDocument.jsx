import logoJaya from '../../../assets/pbjr_logo.png';

const MATRIX_COLUMNS = [
  { key: 'qual', label: 'Qual' },
  { key: 'r128', label: 'R 128' },
  { key: 'r64', label: 'R 64' },
  { key: 'r32', label: 'R 32' },
  { key: 'r16', label: 'R 16' },
  { key: 'qf', label: 'QF' },
  { key: 'sf', label: 'SF' },
  { key: 'final', label: 'Final' },
  { key: 'juara', label: 'Juara' },
];

const splitColumns = (items, columnCount) => {
  if (!items || items.length === 0) return [];
  const count = Math.min(columnCount, items.length);
  const rows = Math.ceil(items.length / count);
  return Array.from({ length: count }, (_, index) =>
    items.slice(index * rows, (index + 1) * rows),
  ).filter((col) => col.length > 0);
};

const Mark = ({ checked }) => (
  <span className="report-mark">{checked ? '\u2713' : ''}</span>
);

export default function EventReportDocument({ data }) {
  const { meta, petugas = [], atlet = [], rekapan = [], matrix = [], kesimpulan } = data;
  const petugasColumns = splitColumns(petugas, 2);
  const atletColumns = splitColumns(atlet, 3);

  const totalRekapan = rekapan.reduce((sum, item) => sum + (Number(item.jumlah) || 0), 0);
  const kesimpulanLines = kesimpulan
    ? kesimpulan
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
    : [];

  return (
    <article className="report-sheet">
      <header className="report-header">
        <div className="report-header-brand">
          <img src={logoJaya} alt="PB Jaya Raya" className="report-logo" />
        </div>
        <div className="report-header-divider" />
        <div className="report-header-doc">
          <p>LAPORAN PERTANDINGAN</p>
          <p>{meta.kategoriDokumen || 'PERTANDINGAN INTERNASIONAL'}</p>
          <p>{meta.tahunDokumen}</p>
        </div>
      </header>

      <div className="report-title">
        <h1>LAPORAN KEGIATAN</h1>
        <h2>{meta.namaTurnamen?.toUpperCase()}</h2>
        <p>({meta.tahunKegiatan || meta.tahunDokumen})</p>
      </div>

      <section className="report-meta">
        <div className="report-meta-row">
          <span>Nama Event</span>
          <span>: {meta.namaTurnamen}</span>
        </div>
        <div className="report-meta-row">
          <span>Tanggal Kegiatan</span>
          <span>: {meta.tanggalTeks}</span>
        </div>
        <div className="report-meta-row">
          <span>Level Turnamen</span>
          <span>: {meta.levelTurnamen}</span>
        </div>
      </section>

      <section className="report-section">
        <h2 className="report-section-title">1. Petugas yang Bertugas</h2>
        {petugasColumns.length > 0 ? (
          <div className="report-columns report-columns-2">
            {petugasColumns.map((rows, columnIndex) => (
              <table key={columnIndex} className="report-table">
                <thead>
                  <tr>
                    <th className="report-col-no">No</th>
                    <th>Nama</th>
                    <th>Jabatan</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.uidPetugasLaporan || row.no}>
                      <td className="report-center">{row.no}</td>
                      <td>{row.nama}</td>
                      <td>{row.jabatan}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}
          </div>
        ) : (
          <p className="report-empty">Belum ada petugas.</p>
        )}
      </section>

      <section className="report-section">
        <h2 className="report-section-title">2. Daftar Atlet</h2>
        {atletColumns.length > 0 ? (
          <div className="report-columns report-columns-3">
            {atletColumns.map((rows, columnIndex) => (
              <table key={columnIndex} className="report-table">
                <thead>
                  <tr>
                    <th className="report-col-no">No</th>
                    <th>Nama Atlet</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.uidAtlet || row.no}>
                      <td className="report-center">{row.no}</td>
                      <td>{row.nama}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}
          </div>
        ) : (
          <p className="report-empty">Belum ada atlet.</p>
        )}
      </section>

      <section className="report-section">
        <h2 className="report-section-title">3. Rekap Hasil Pertandingan</h2>
        {rekapan.length > 0 ? (
          <div className="report-rekap-list">
            {rekapan.map((row) => (
              <div key={row.kode} className="report-rekap-row">
                <span className="report-rekap-label">
                  • {row.label}
                  {row.medali ? ` (${row.medali})` : ''}
                </span>
                <span className="report-rekap-value">: {row.jumlah}</span>
              </div>
            ))}
            <div className="report-rekap-row report-rekap-total">
              <span className="report-rekap-label">Total</span>
              <span className="report-rekap-value">: {totalRekapan} Atlet</span>
            </div>
          </div>
        ) : (
          <p className="report-empty">Belum ada rekap hasil pertandingan.</p>
        )}
      </section>

      <section className="report-section report-section-matrix">
        <h2 className="report-section-title">4. Matriks Hasil Pertandingan</h2>

        {matrix.length > 0 ? (
          matrix.map((sector) => (
            <div key={sector.sektor} className="report-sector">
              <table className="report-table report-table-matrix">
                <thead>
                  <tr className="report-matrix-head">
                    <th className="report-col-athlete">Nama Atlet</th>
                    {MATRIX_COLUMNS.map((column) => (
                      <th key={column.key} className="report-col-mark">
                        {column.label}
                      </th>
                    ))}
                  </tr>
                  <tr className="report-sector-band">
                    <td colSpan={MATRIX_COLUMNS.length + 1}>
                      {sector.sektor} (Bagan {sector.bagan})
                    </td>
                  </tr>
                </thead>
                <tbody>
                  {sector.rows.map((row) => (
                    <tr key={row.uidHistori}>
                      <td>{row.namaAtlet}</td>
                      {MATRIX_COLUMNS.map((column) => (
                        <td key={column.key} className="report-center">
                          <Mark checked={row.tanda[column.key]} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))
        ) : (
          <p className="report-empty">Belum ada laporan pertandingan.</p>
        )}
      </section>

      <section className="report-section">
        <h2 className="report-section-title">5. Catatan &amp; Evaluasi</h2>
        {kesimpulanLines.length > 0 ? (
          <div className="report-conclusion">
            {kesimpulanLines.map((line, index) => {
              const isBullet = line.startsWith('•') || line.startsWith('-');
              const cleanText = isBullet ? line.replace(/^[•-]\s*/, '') : line;
              return isBullet ? (
                <div key={index} className="report-conclusion-bullet">
                  <span>•</span>
                  <p>{cleanText}</p>
                </div>
              ) : (
                <p key={index} className="report-conclusion-paragraph">
                  {cleanText}
                </p>
              );
            })}
          </div>
        ) : (
          <p className="report-empty">Belum ada catatan &amp; evaluasi.</p>
        )}
      </section>
    </article>
  );
}