import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, BookOpenText, Check, CircleAlert, LockKeyhole, RefreshCw, ShieldCheck } from 'lucide-react';
import { api, type Report, type User } from '../services/api';
import { categoryName, safeDate, statusLabels, statusSequence, type Status, type SubmissionResult } from '../domain';

function TrackScreen({
  user,
  token,
  created,
  onDismissCreated,
}: {
  user: User | null;
  token: string | null;
  created: SubmissionResult | null;
  onDismissCreated: () => void;
}) {
  const [reports, setReports] = useState<Report[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(Boolean(token));
  const [loadError, setLoadError] = useState('');
  const selectedReport = reports.find((report) => report.id === selectedId) ?? reports[0] ?? null;

  const loadReports = useCallback(async () => {
    if (!token) {
      setReports([]);
      setSelectedId(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError('');
    try {
      const result = await api<{ reports: Report[] }>('/reports/mine', {}, token);
      setReports(result.reports);
      setSelectedId((current) => result.reports.some((report) => report.id === current)
        ? current
        : result.reports[0]?.id ?? null);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Laporan belum dapat dimuat.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { void loadReports(); }, [loadReports]);

  return (
    <section className="form-page track-page">
      <div className="page-intro track-intro">
        <span className="eyebrow">PEMANTAUAN PRIBADI</span>
        <h1>Pantau laporan dengan aman.</h1>
        <p>Masuk ke akun untuk melihat daftar laporan. Tidak ada kode pelacak yang perlu diingat.</p>
      </div>

      {created && (
        <div className="track-recent-result" role="status">
          <span className="track-recent-icon"><Check size={18} /></span>
          <div>
            <strong>Laporan #{created.reportId} berhasil dikirim</strong>
            <span>Status: {statusLabels[created.status] || created.status}</span>
            <small>{created.message}</small>
          </div>
          <button type="button" className="track-recent-dismiss" aria-label="Tutup ringkasan laporan" onClick={onDismissCreated}>×</button>
        </div>
      )}

      <div className="track-layout">
        <section className="surface-card track-form track-report-list">
          {user && token ? (
            <>
              <div className="track-list-heading">
                <div>
                  <div className="track-icon"><BookOpenText size={23} /></div>
                  <h2>Laporan {user.name}</h2>
                  <p>Riwayat laporan yang terhubung ke akun Anda.</p>
                </div>
                <button className="button button-outline button-small" type="button" onClick={() => void loadReports()} disabled={loading} aria-label="Segarkan daftar laporan">
                  <RefreshCw size={14} /> {loading ? 'Memuat…' : 'Segarkan'}
                </button>
              </div>
              {loading && <p className="loading-text">Memuat laporan…</p>}
              {loadError && <p className="form-error" role="alert"><CircleAlert size={16} />{loadError}</p>}
              {!loading && !loadError && reports.length > 0 && (
                <div className="tracked-report-list">
                  {reports.map((report) => (
                    <button
                      type="button"
                      className={`tracked-report-option ${selectedReport?.id === report.id ? 'selected' : ''}`}
                      key={report.id}
                      onClick={() => setSelectedId(report.id)}
                    >
                      <span>
                        <strong>{categoryName(report.category)}</strong>
                        <small>Laporan #{report.id} · {safeDate(report.reportedAt)}</small>
                      </span>
                      <span className="tracked-report-status">{statusLabels[report.status] || report.status}</span>
                    </button>
                  ))}
                </div>
              )}
              {!loading && !loadError && reports.length === 0 && (
                <div className="track-empty-state">
                  <ShieldCheck size={24} />
                  <strong>Belum ada laporan di akun ini</strong>
                  <span>Laporan yang dikirim tanpa masuk akun tidak disimpan dalam riwayat akun.</span>
                </div>
              )}
            </>
          ) : (
            <div className="track-login-prompt">
              <div className="track-icon"><LockKeyhole size={23} /></div>
              <span className="eyebrow">RIWAYAT TANPA KODE</span>
              <h2>Masuk untuk memantau laporan.</h2>
              <p>Daftar laporan hanya ditampilkan kepada pemilik akun. Laporan anonim tetap bisa dikirim, tetapi ringkasan statusnya hanya terlihat setelah pengiriman.</p>
              <button
                type="button"
                className="button button-primary button-wide"
                onClick={() => window.dispatchEvent(new CustomEvent('inang-open-auth'))}
              >
                Masuk atau buat akun <ArrowRight size={17} />
              </button>
            </div>
          )}
        </section>

        <div className="track-side">
          {selectedReport ? <ReportStatusCard report={selectedReport} /> : created ? (
            <RecentReportCard result={created} />
          ) : (
            <div className="track-illustration">
              <div className="track-art-icon"><BookOpenText size={31} /></div>
              <h3>Perkembangan, dengan aman.</h3>
              <p>Masuk ke akun agar laporan Anda tersimpan dan bisa dipantau kembali tanpa kode pelacak.</p>
              <div className="status-preview"><span className="status-dot" /><span>Laporan diterima</span><span className="status-preview-line" /><span className="status-dot muted" /><span>Ditinjau petugas</span></div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function RecentReportCard({ result }: { result: SubmissionResult }) {
  return (
    <div className="surface-card recent-report-status">
      <span className="eyebrow">RINGKASAN PENGIRIMAN</span>
      <h2>Laporan #{result.reportId}</h2>
      <div className="status-current">
        <span className="status-dot" />
        <div><strong>{statusLabels[result.status] || result.status}</strong><small>Baru saja dikirim</small></div>
      </div>
      <p className="track-private-note"><LockKeyhole size={14} /> Laporan anonim tidak disimpan ke riwayat akun.</p>
    </div>
  );
}

function ReportStatusCard({ report }: { report: Report }) {
  const currentIndex = statusSequence.indexOf(report.status as Status);
  return (
    <div className="surface-card status-card">
      <span className="eyebrow">RINGKASAN LAPORAN #{report.id}</span>
      <h2>{categoryName(report.category)}</h2>
      <p className="status-updated">Terakhir diperbarui {safeDate(report.updatedAt)}</p>
      <div className="status-line">
        {statusSequence.map((status, index) => (
          <div className={`status-step ${index <= currentIndex ? 'step-done' : ''}`} key={status}>
            <span className="status-step-circle">{index < currentIndex ? <Check size={12} /> : index + 1}</span>
            <span>{statusLabels[status]}</span>
          </div>
        ))}
      </div>
      <div className="status-current"><span className="status-dot" /><div><strong>{statusLabels[report.status] || report.status}</strong><small>Dilaporkan {safeDate(report.reportedAt)}</small></div></div>
      <p className="track-private-note"><LockKeyhole size={14} /> Detail kronologi dan lokasi hanya tersedia bagi petugas berwenang.</p>
    </div>
  );
}

export default TrackScreen;
