import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, BadgeCheck, BookOpenText, Check, ChevronDown, CircleAlert, HeartHandshake, House, LockKeyhole, MapPin, MessageCircleHeart, Shield, ShieldCheck, UserRound, UsersRound } from 'lucide-react';
import MapView from '../components/MapView';
import { api, type DonationRecord, type PublicServicePoint, type Report, type Shelter } from '../services/api';
import { categoryName, safeDate, statusLabels, statusSequence, type AdminDetail, type AdminOverview, type AdminShelter, type MapData, type Status } from '../domain';

function AdminScreen({ token, mapData, onMapDataChanged }: { token: string; mapData: MapData; onMapDataChanged: () => Promise<void> }) {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [managedShelters, setManagedShelters] = useState<AdminShelter[]>([]);
  const [managedServicePoints, setManagedServicePoints] = useState<PublicServicePoint[]>([]);
  const [donations, setDonations] = useState<DonationRecord[]>([]);
  const [incidents, setIncidents] = useState<Report[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<AdminDetail | null>(null);
  const [filter, setFilter] = useState('');
  const [showMap, setShowMap] = useState(false);
  const [showShelterForm, setShowShelterForm] = useState(false);
  const [showServicePointForm, setShowServicePointForm] = useState(false);
  const [showZoneForm, setShowZoneForm] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAdminData = useCallback(async () => {
    setAdminError('');
    setLoading(true);
    try {
      const statusQuery = filter ? `?status=${encodeURIComponent(filter)}` : '';
      const [nextOverview, nextReports, shelterResult, servicePointResult, donationResult] = await Promise.all([
        api<AdminOverview>('/admin/overview', {}, token),
        api<{ reports: Report[] }>(`/admin/reports${statusQuery}`, {}, token),
        api<{ shelters: AdminShelter[] }>('/admin/shelters', {}, token),
        api<{ servicePoints: PublicServicePoint[] }>('/admin/service-points', {}, token),
        api<{ donations: DonationRecord[] }>('/admin/donations', {}, token),
      ]);
      setOverview(nextOverview);
      setReports(nextReports.reports);
      setManagedShelters(shelterResult.shelters.map((shelter) => ({ ...shelter, isActive: Boolean(shelter.isActive) })));
      setManagedServicePoints(servicePointResult.servicePoints.map((point) => ({ ...point, isActive: Boolean(point.isActive) })));
      setDonations(donationResult.donations.map((donation) => ({ ...donation, amount: Number(donation.amount) })));
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : 'Data admin belum dapat dimuat.');
    } finally {
      setLoading(false);
    }
  }, [filter, token]);

  useEffect(() => { void loadAdminData(); }, [loadAdminData]);

  useEffect(() => {
    if (selectedId === null) {
      setDetail(null);
      return;
    }
    api<AdminDetail>(`/admin/reports/${selectedId}`, {}, token)
      .then((result) => setDetail(result))
      .catch((error) => setAdminError(error instanceof Error ? error.message : 'Detail laporan belum dapat dimuat.'));
  }, [selectedId, token]);

  async function loadIncidents() {
    setAdminError('');
    try {
      const result = await api<{ incidents: Report[] }>('/admin/map/incidents', {}, token);
      setIncidents(result.incidents);
      setShowMap(true);
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : 'Peta admin belum dapat dimuat.');
    }
  }

  async function updateStatus(status: string) {
    if (!detail) return;
    const note = window.prompt('Catatan tindak lanjut (opsional):') || '';
    setAdminError('');
    try {
      await api(`/admin/reports/${detail.report.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, note }),
      }, token);
      setToast('Status laporan berhasil diperbarui.');
      await loadAdminData();
      const result = await api<AdminDetail>(`/admin/reports/${detail.report.id}`, {}, token);
      setDetail(result);
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : 'Status belum dapat diperbarui.');
    }
  }

  async function dispatch(teamName: string, shelterId: number | null, summary: string) {
    if (!detail) return;
    setAdminError('');
    try {
      await api(`/admin/reports/${detail.report.id}/dispatch`, {
        method: 'POST',
        body: JSON.stringify({ teamName, shelterId, summary }),
      }, token);
      setToast('Penugasan tim dicatat. Pastikan koordinasi dilakukan melalui kanal operasional resmi.');
      await loadAdminData();
      const result = await api<AdminDetail>(`/admin/reports/${detail.report.id}`, {}, token);
      setDetail(result);
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : 'Penugasan belum dapat dicatat.');
    }
  }

  async function processDonation(donation: DonationRecord, status: 'PAID' | 'CANCELLED') {
    if (status === 'PAID' && !window.confirm('Pastikan dana donasi ini benar-benar sudah diterima dan cocok dengan nominalnya sebelum mengonfirmasi.')) return;
    if (status === 'CANCELLED' && !window.confirm('Batalkan permintaan donasi ini?')) return;
    setAdminError('');
    try {
      await api(`/admin/donations/${donation.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }, token);
      setToast(status === 'PAID' ? 'Penerimaan donasi dikonfirmasi.' : 'Permintaan donasi dibatalkan.');
      await loadAdminData();
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : 'Status donasi belum dapat diperbarui.');
    }
  }

  return (
    <section className="dashboard-page admin-page">
      <div className="dashboard-top"><div><span className="eyebrow">RUANG KERJA PETUGAS</span><h1>Ringkasan penanganan</h1><p>Data sensitif hanya untuk admin yang berwenang.</p></div><button className={`button ${showMap ? 'button-outline' : 'button-primary'}`} onClick={() => showMap ? setShowMap(false) : void loadIncidents()}><MapPin size={17} />{showMap ? 'Tutup peta' : 'Peta titik laporan'}</button></div>
      {toast && <div className="global-success"><Check size={17} />{toast}<button onClick={() => setToast('')}>Tutup</button></div>}
      {adminError && <div className="form-error admin-error"><CircleAlert size={17} />{adminError}</div>}
      <div className="admin-privacy-banner"><LockKeyhole size={16} /><span>Lokasi presisi dan kronologi dapat mengidentifikasi korban. Jangan unduh, salin, atau bagikan informasi tanpa kebutuhan penanganan.</span></div>

      <div className="stats-grid">
        <StatCard label="Laporan diterima" value={overview?.statusCounts.reduce((sum, item) => sum + Number(item.total), 0) || 0} icon={<MessageCircleHeart size={19} />} />
        <StatCard label="Menunggu tindak lanjut" value={overview?.statusCounts.filter((item) => ['REPORTED', 'VERIFIED_URGENT'].includes(item.status)).reduce((sum, item) => sum + Number(item.total), 0) || 0} icon={<CircleAlert size={19} />} />
        <StatCard label="Shelter aktif" value={`${overview?.shelters.active || 0}/${overview?.shelters.total || 0}`} icon={<House size={19} />} />
        <StatCard label="Kapasitas tersedia" value={overview?.shelters.availableBeds || 0} icon={<UsersRound size={19} />} />
      </div>

      {showMap && <div className="surface-card admin-map-card"><div className="list-heading"><div><h2>Peta laporan internal</h2><p>Lokasi presisi terlihat pada halaman khusus admin ini.</p></div><span className="pill-urgent">INTERNAL</span></div><MapView servicePoints={mapData.servicePoints} zones={mapData.zones} incidents={incidents} height="390px" /></div>}

      <div className="admin-content-grid">
        <section className="surface-card admin-list-card">
          <div className="list-heading admin-list-heading"><div><h2>Antrean laporan</h2><p>Pilih laporan untuk meninjau tindak lanjut.</p></div><select aria-label="Filter status" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="">Semua status</option>{statusSequence.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select></div>
          {loading && <p className="loading-text">Memuat antrean…</p>}
          {!loading && reports.length === 0 && <div className="empty-state"><ShieldCheck size={27} /><strong>Belum ada laporan pada filter ini</strong></div>}
          <div className="admin-report-list">{reports.map((report) => (
            <button key={report.id} className={`admin-report-row ${selectedId === report.id ? 'selected' : ''}`} onClick={() => setSelectedId(report.id)}>
              <span className={`priority-mark ${report.urgency === 'URGENT' ? 'priority-high' : ''}`} />
              <span className="admin-row-main"><strong>#{report.id} · {categoryName(report.category)}</strong><small>{report.reporterName || 'Pelapor anonim'} · {safeDate(report.reportedAt)}</small></span>
              <span className="pill-status">{statusLabels[report.status] || report.status}</span>
              <ChevronDown size={16} />
            </button>
          ))}</div>
        </section>

        <section className="surface-card admin-detail-card">
          {!detail ? <div className="empty-detail"><div className="detail-emblem"><Shield size={24} /></div><h2>Pilih laporan</h2><p>Kronologi dan lokasi presisi hanya akan dimuat setelah Anda memilih kasus.</p></div> : (
            <AdminReportDetail
              detail={detail}
              shelters={managedShelters}
              onStatus={updateStatus}
              onDispatch={dispatch}
            />
          )}
        </section>
      </div>

      <section className="surface-card admin-management">
        <div className="list-heading"><div><h2>Informasi perlindungan</h2><p>Tambahkan titik yang sudah diverifikasi oleh pengelola.</p></div><div className="management-actions"><button className="button button-outline button-small" onClick={() => setShowShelterForm(!showShelterForm)}>+ Tambah shelter</button><button className="button button-outline button-small" onClick={() => setShowZoneForm(!showZoneForm)}>+ Tambah zona</button></div></div>
        {showShelterForm && <ShelterForm token={token} onSaved={async () => { setShowShelterForm(false); setToast('Shelter berhasil ditambahkan.'); await onMapDataChanged(); await loadAdminData(); }} />}
        {showZoneForm && <ZoneForm token={token} onSaved={async () => { setShowZoneForm(false); setToast('Zona risiko berhasil ditambahkan.'); await onMapDataChanged(); }} />}
        <div className="shelter-admin-list">{managedShelters.map((shelter) => <div key={shelter.id}><House size={16} /><span><strong>{shelter.title} {!shelter.isActive && <em className="inactive-label">Nonaktif</em>}</strong><small>{shelter.occupied}/{shelter.capacity} kapasitas digunakan · {shelter.hotline}</small></span><ShelterAvailability token={token} shelter={shelter} onSaved={async () => { await loadAdminData(); await onMapDataChanged(); }} /></div>)}</div>
        {managedShelters.length === 0 && <p className="empty-shelters">Belum ada shelter terverifikasi yang ditambahkan.</p>}
      </section>

      <section className="surface-card admin-management">
        <div className="list-heading"><div><h2>Titik layanan pada peta publik</h2><p>Hanya kantor atau pos layanan yang memang terbuka untuk publik.</p></div><button className="button button-outline button-small" onClick={() => setShowServicePointForm(!showServicePointForm)}>{showServicePointForm ? 'Tutup formulir' : '+ Tambah titik publik'}</button></div>
        <p className="public-point-warning"><LockKeyhole size={15} />Jangan masukkan alamat rumah aman, tempat tinggal korban, atau lokasi rahasia. Titik yang disimpan di bagian ini akan terlihat oleh semua pengunjung.</p>
        {showServicePointForm && <PublicServicePointForm token={token} onSaved={async () => { setShowServicePointForm(false); setToast('Titik layanan publik tersimpan.'); await onMapDataChanged(); await loadAdminData(); }} />}
        <div className="shelter-admin-list">{managedServicePoints.map((point) => <PublicServicePointRow key={point.id} token={token} point={point} onSaved={async () => { await loadAdminData(); await onMapDataChanged(); }} />)}</div>
        {managedServicePoints.length === 0 && <p className="empty-shelters">Belum ada titik layanan publik terverifikasi. Alamat rumah aman tetap dirahasiakan.</p>}
      </section>

      <section className="surface-card admin-management donation-admin-section">
        <div className="list-heading"><div><h2>Donasi masuk</h2><p>Konfirmasi “diterima” hanya setelah memeriksa dana melalui kanal resmi.</p></div><span className="donation-admin-count">{donations.filter((donation) => donation.status === 'WAITING_PAYMENT').length} menunggu</span></div>
        <div className="donation-admin-list">
          {donations.map((donation) => (
            <article className="donation-admin-row" key={donation.id}>
              <span className={`donation-admin-icon donation-status-${donation.status.toLowerCase()}`}><HeartHandshake size={18} /></span>
              <div className="donation-admin-details">
                <strong>{formatAdminRupiah(donation.amount)} · {donation.paymentMethod}</strong>
                <span>Kode {donation.donationCode} · {safeDate(donation.createdAt)}</span>
                <small className={`donation-status-label donation-status-label-${donation.status.toLowerCase()}`}>{donationStatusLabel(donation.status)}{donation.confirmedAt ? ` · dikonfirmasi ${safeDate(donation.confirmedAt)}` : ''}</small>
              </div>
              {donation.status === 'WAITING_PAYMENT' && (
                <div className="donation-admin-actions">
                  <button className="button button-primary button-small" onClick={() => void processDonation(donation, 'PAID')}>Konfirmasi diterima</button>
                  <button className="button button-outline button-small" onClick={() => void processDonation(donation, 'CANCELLED')}>Batalkan</button>
                </div>
              )}
            </article>
          ))}
          {donations.length === 0 && <p className="empty-shelters">Belum ada permintaan donasi.</p>}
        </div>
      </section>
    </section>
  );
}

const adminRupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });

function formatAdminRupiah(amount: number) {
  return adminRupiah.format(amount);
}

function donationStatusLabel(status: DonationRecord['status']) {
  if (status === 'PAID') return 'Diterima admin';
  if (status === 'CANCELLED') return 'Dibatalkan';
  return 'Menunggu pembayaran';
}

function PublicServicePointForm({ token, onSaved }: { token: string; onSaved: () => Promise<void> }) {
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');
    const form = new FormData(event.currentTarget);
    const confirmedPublicLocation = form.get('confirmedPublicLocation') === 'on';
    if (!confirmedPublicLocation) {
      setFormError('Konfirmasikan bahwa lokasi ini memang terbuka untuk publik.');
      return;
    }
    setBusy(true);
    try {
      await api('/admin/service-points', {
        method: 'POST',
        body: JSON.stringify({
          name: String(form.get('name')),
          type: String(form.get('type')),
          address: String(form.get('address')),
          hotline: String(form.get('hotline')),
          officialUrl: String(form.get('officialUrl')),
          lat: Number(form.get('lat')),
          lng: Number(form.get('lng')),
          confirmedPublicLocation,
        }),
      }, token);
      await onSaved();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Titik layanan belum dapat disimpan.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="management-form public-service-point-form" onSubmit={submit}>
      <label>Nama kantor/pos layanan<input name="name" required minLength={3} maxLength={120} /></label>
      <label>Jenis layanan<select name="type" required><option value="DPPPAKB">DPPPAKB</option><option value="UPTD_PPA">UPTD PPA</option><option value="POLICE">Kepolisian</option><option value="HOSPITAL">Fasilitas kesehatan</option><option value="OTHER">Layanan publik lainnya</option></select></label>
      <label>Alamat publik<input name="address" required minLength={5} maxLength={255} /></label>
      <label>Telepon resmi (opsional)<input name="hotline" type="tel" minLength={5} maxLength={20} placeholder="Kosongkan jika belum terverifikasi" /></label>
      <label>Sumber resmi (URL)<input name="officialUrl" type="url" required maxLength={500} placeholder="https://..." /></label>
      <label>Latitude<input name="lat" type="number" step="any" min="-90" max="90" required /></label>
      <label>Longitude<input name="lng" type="number" step="any" min="-180" max="180" required /></label>
      <label className="public-point-confirm"><input name="confirmedPublicLocation" type="checkbox" required />Saya sudah memverifikasi sumber resmi dan memastikan titik ini boleh ditampilkan ke publik. Ini bukan alamat rumah aman.</label>
      {formError && <p className="form-error">{formError}</p>}
      <button className="button button-primary button-small" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan titik publik'}</button>
    </form>
  );
}

function PublicServicePointRow({ token, point, onSaved }: { token: string; point: PublicServicePoint; onSaved: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function toggleVisibility() {
    setBusy(true);
    setError('');
    try {
      await api(`/admin/service-points/${point.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !point.isActive }),
      }, token);
      await onSaved();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Status titik layanan belum dapat diperbarui.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="public-service-point-row">
      <MapPin size={16} />
      <span><strong>{point.name} {!point.isActive && <em className="inactive-label">Tidak ditampilkan</em>}</strong><small>{point.address} · {point.hotline || 'Kontak publik belum tersedia'}</small></span>
      <button className="button button-outline button-small" disabled={busy} onClick={() => void toggleVisibility()}>{point.isActive ? 'Sembunyikan' : 'Tampilkan'}</button>
      {error && <small className="shelter-error">{error}</small>}
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string; value: string | number; icon: React.ReactNode }) {
  return <div className="surface-card stat-card"><span className="stat-icon">{icon}</span><span className="stat-value">{value}</span><span className="stat-label">{label}</span></div>;
}

function AdminReportDetail({
  detail,
  shelters,
  onStatus,
  onDispatch,
}: {
  detail: AdminDetail;
  shelters: Shelter[];
  onStatus: (status: string) => void;
  onDispatch: (teamName: string, shelterId: number | null, summary: string) => void;
}) {
  const [teamName, setTeamName] = useState('');
  const [shelterId, setShelterId] = useState('');
  const [summary, setSummary] = useState('');
  const report = detail.report;
  const currentIndex = statusSequence.indexOf(report.status as Status);
  const nextStatus = statusSequence[currentIndex + 1];

  return (
    <div className="admin-detail-content">
      <div className="detail-heading"><div><span className="eyebrow">KASUS #{report.id}</span><h2>{categoryName(report.category)}</h2></div><span className={report.urgency === 'URGENT' ? 'pill-urgent' : 'pill-status'}>{report.urgency === 'URGENT' ? 'PRIORITAS' : 'NORMAL'}</span></div>
      <div className="reporter-meta"><span><UserRound size={15} />{report.reporterName || 'Pelapor anonim'}</span><span><BookOpenText size={15} />{safeDate(report.reportedAt)}</span></div>
      <div className="detail-notes"><strong>Kronologi dari pelapor</strong><p>{report.notes}</p></div>
      <div className="detail-notes"><strong>Keterangan lokasi tambahan</strong><p>{report.locationDescription || 'Pelapor tidak menambahkan keterangan lokasi.'}</p></div>
      <div className="detail-map">
        <MapView servicePoints={[]} zones={[]} incidents={[report]} height="220px" />
        <div><MapPin size={15} />Lokasi kejadian — akses internal</div>
      </div>
      <div className="detail-section-title"><h3>Perbarui tindak lanjut</h3><span>{statusLabels[report.status] || report.status}</span></div>
      {report.status !== 'CLOSED_RESOLVED' && report.status !== 'TEAM_DISPATCHED' && (
        <div className="status-actions">
          {report.status === 'REPORTED' && <button className="button button-outline button-small" onClick={() => onStatus('VERIFIED_URGENT')}>Tandai prioritas</button>}
          {nextStatus && <button className="button button-primary button-small" onClick={() => onStatus(nextStatus)}>{nextStatus === 'RESCUED_SAFE' ? 'Tandai aman' : 'Lanjutkan status'} <ArrowRight size={15} /></button>}
        </div>
      )}
      {['REPORTED', 'VERIFIED_URGENT'].includes(report.status) && (
        <form className="dispatch-form" onSubmit={(event) => {
          event.preventDefault();
          if (!teamName.trim()) return;
          onDispatch(teamName, shelterId ? Number(shelterId) : null, summary);
        }}>
          <strong><UsersRound size={16} /> Catat penugasan tim</strong>
          <input required minLength={2} maxLength={100} value={teamName} onChange={(event) => setTeamName(event.target.value)} placeholder="Nama tim yang telah dikoordinasikan" />
          <select value={shelterId} onChange={(event) => setShelterId(event.target.value)}><option value="">Belum ada shelter penugasan</option>{shelters.map((shelter) => <option key={shelter.id} value={shelter.id}>{shelter.title}</option>)}</select>
          <textarea maxLength={5000} rows={2} value={summary} onChange={(event) => setSummary(event.target.value)} placeholder="Catatan koordinasi (opsional)" />
          <button className="button button-outline button-small">Simpan penugasan</button>
          <small>Form ini mencatat koordinasi; tidak menghubungi atau mengirim tim otomatis.</small>
        </form>
      )}
      {detail.operations.map((operation) => <div className="operation-row" key={operation.id}><BadgeCheck size={17} /><span><strong>{operation.teamName}</strong><small>{operation.shelterName || 'Tanpa shelter'} · {safeDate(operation.dispatchedAt)}{operation.summary ? ` · ${operation.summary}` : ''}</small></span></div>)}
      <div className="history-list"><strong>Jejak status</strong>{detail.history.map((item, index) => <div key={`${item.changedAt}-${index}`}><span className="history-dot" /><span><b>{statusLabels[item.status] || item.status}</b><small>{safeDate(item.changedAt)} · {item.changedBy || 'Sistem'}</small>{item.note && <small>{item.note}</small>}</span></div>)}</div>
    </div>
  );
}

function ShelterForm({ token, onSaved }: { token: string; onSaved: () => void }) {
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');
    const form = new FormData(event.currentTarget);
    const body = {
      title: String(form.get('title')),
      hotline: String(form.get('hotline')),
      maxOccupancy: Number(form.get('capacity')),
      currentOccupancy: Number(form.get('occupied')),
      lat: Number(form.get('lat')),
      lng: Number(form.get('lng')),
    };
    setBusy(true);
    try {
      await api('/admin/shelters', { method: 'POST', body: JSON.stringify(body) }, token);
      onSaved();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Shelter belum dapat disimpan.');
    } finally {
      setBusy(false);
    }
  }
  return <form className="management-form" onSubmit={submit}><label>Nama shelter<input name="title" required maxLength={120} /></label><label>Hotline<input name="hotline" required maxLength={20} /></label><label>Kapasitas<input name="capacity" type="number" min="1" defaultValue="10" required /></label><label>Penghuni saat ini<input name="occupied" type="number" min="0" defaultValue="0" required /></label><label>Latitude<input name="lat" type="number" step="any" min="-90" max="90" required /></label><label>Longitude<input name="lng" type="number" step="any" min="-180" max="180" required /></label>{formError && <p className="form-error">{formError}</p>}<button className="button button-primary button-small" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan shelter'}</button></form>;
}

function ZoneForm({ token, onSaved }: { token: string; onSaved: () => void }) {
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');
    const form = new FormData(event.currentTarget);
    let coordinates: unknown;
    try {
      coordinates = JSON.parse(String(form.get('coordinates')));
      if (!Array.isArray(coordinates)) throw new Error('Gunakan format array koordinat JSON.');
    } catch {
      setFormError('Format koordinat tidak valid. Contoh: [[106.1,-2.1],[106.2,-2.1],[106.2,-2.2],[106.1,-2.1]]');
      return;
    }
    setBusy(true);
    try {
      await api('/admin/zones', {
        method: 'POST',
        body: JSON.stringify({
          label: String(form.get('label')),
          riskLevel: String(form.get('riskLevel')),
          coordinates,
        }),
      }, token);
      onSaved();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Zona belum dapat disimpan.');
    } finally {
      setBusy(false);
    }
  }
  return <form className="management-form zone-form" onSubmit={submit}><label>Nama zona<input name="label" required maxLength={100} /></label><label>Tingkat risiko<select name="riskLevel"><option value="LOW_RISK">Risiko rendah</option><option value="MEDIUM_RISK">Risiko sedang</option><option value="HIGH_ALERT_HOTSPOT">Waspada tinggi</option></select></label><label className="zone-coordinates">Batas poligon [longitude, latitude] <textarea name="coordinates" required rows={2} placeholder="[[106.1,-2.1],[106.2,-2.1],[106.2,-2.2],[106.1,-2.1]]" /></label>{formError && <p className="form-error">{formError}</p>}<button className="button button-primary button-small" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan zona'}</button></form>;
}

function ShelterAvailability({ token, shelter, onSaved }: { token: string; shelter: AdminShelter; onSaved: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [occupied, setOccupied] = useState(String(shelter.occupied));
  const [error, setError] = useState('');
  async function update(values: { isActive?: boolean; currentOccupancy?: number }) {
    setError('');
    setBusy(true);
    try {
      await api(`/admin/shelters/${shelter.id}`, {
        method: 'PATCH',
        body: JSON.stringify(values),
      }, token);
      await onSaved();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Data shelter belum dapat diperbarui.');
    } finally {
      setBusy(false);
    }
  }
  return <div className="shelter-controls">
    <label className="occupancy-control" aria-label="Jumlah penghuni"><input type="number" min="0" max={shelter.capacity} value={occupied} onChange={(event) => setOccupied(event.target.value)} /><button className="button button-outline button-small" disabled={busy || Number(occupied) === shelter.occupied} onClick={() => void update({ currentOccupancy: Number(occupied) })}>Simpan</button></label>
    <button className="button button-outline button-small" disabled={busy} onClick={() => void update({ isActive: !shelter.isActive })}>{shelter.isActive ? 'Nonaktifkan' : 'Aktifkan'}</button>
    {error && <small className="shelter-error">{error}</small>}
  </div>;
}

export default AdminScreen;
