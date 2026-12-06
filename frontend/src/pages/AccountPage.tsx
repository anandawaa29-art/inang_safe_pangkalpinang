import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, CircleAlert, MessageCircleHeart, ShieldCheck } from 'lucide-react';
import { api, type Report, type User } from '../services/api';
import { categoryName, safeDate, statusLabels } from '../domain';

function AccountScreen({ user, token, onNewReport }: { user: User; token: string; onNewReport: () => void }) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadReports = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const result = await api<{ reports: Report[] }>('/reports/mine', {}, token);
      setReports(result.reports);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Laporan belum dapat dimuat.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { void loadReports(); }, [loadReports]);

  return (
    <section className="dashboard-page">
      <div className="dashboard-top"><div><span className="eyebrow">AKUN PELAPOR</span><h1>Halo, {user.name}.</h1><p>Berikut laporan yang terhubung dengan akun ini.</p></div><button className="button button-primary" onClick={onNewReport}>Buat laporan <ArrowRight size={17} /></button></div>
      <div className="account-safety-note"><ShieldCheck size={19} /><span>Jangan bagikan tangkapan layar atau informasi laporan kepada orang yang tidak Anda percaya.</span></div>
      <section className="surface-card report-list-card">
        <div className="list-heading"><div><h2>Laporan akun</h2><p>{reports.length} laporan tercatat di akun</p></div><div className="report-list-actions"><button className="button button-outline button-small" disabled={loading} onClick={() => void loadReports()}>{loading ? 'Memuat…' : 'Segarkan'}</button><button className="button button-outline button-small" onClick={onNewReport}>+ Laporan baru</button></div></div>
        {loading && <p className="loading-text">Memuat laporan…</p>}
        {loadError && <p className="form-error" role="alert"><CircleAlert size={16} />{loadError}<button className="text-link" onClick={() => void loadReports()}>Coba lagi</button></p>}
        {!loading && !loadError && reports.length === 0 && <div className="empty-state"><MessageCircleHeart size={29} /><strong>Belum ada laporan yang terhubung ke akun ini</strong><span>Agar riwayat laporan dapat dipantau tanpa kode, masuk ke akun sebelum mengirim laporan berikutnya.</span><button className="text-link" onClick={onNewReport}>Buat laporan akun →</button></div>}
        {!loading && reports.length > 0 && <div className="reports-table-wrap"><table className="reports-table"><thead><tr><th>Laporan</th><th>Status</th><th>Dibuat</th><th>Prioritas</th></tr></thead><tbody>{reports.map((report) => <tr key={report.id}><td><strong>#{report.id}</strong><span>{categoryName(report.category)}</span></td><td><span className="pill-status">{statusLabels[report.status] || report.status}</span></td><td>{safeDate(report.reportedAt)}</td><td>{report.urgency === 'URGENT' ? <span className="pill-urgent">Mendesak</span> : 'Normal'}</td></tr>)}</tbody></table></div>}
      </section>
    </section>
  );
}

export default AccountScreen;
