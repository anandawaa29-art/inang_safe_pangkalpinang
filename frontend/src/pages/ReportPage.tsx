import { useState } from 'react';
import { ArrowRight, Check, CircleAlert, HeartHandshake, KeyRound, LockKeyhole, MapPin, ShieldCheck, UserRound } from 'lucide-react';
import MapView from '../components/MapView';
import PageIntro from '../components/PageIntro';
import { api, type User } from '../services/api';
import { categoryLabels, type Category, type MapData, type Screen, type SubmissionResult } from '../domain';

function ReportScreen({
  token,
  user,
  mapData,
  onNavigate,
  onSubmitted,
}: {
  token: string | null;
  user: User | null;
  mapData: MapData;
  onNavigate: (screen: Screen) => void;
  onSubmitted: (result: SubmissionResult) => void;
}) {
  const [category, setCategory] = useState<Category>('DOMESTIC_VIOLENCE');
  const [urgency, setUrgency] = useState<'NORMAL' | 'URGENT'>('NORMAL');
  const [notes, setNotes] = useState('');
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationDescription, setLocationDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');
    if (!location) {
      setFormError('Pilih perkiraan lokasi kejadian pada peta.');
      return;
    }
    if (notes.trim().length < 10) {
      setFormError('Tambahkan sedikitnya 10 karakter agar petugas memahami kebutuhan Anda.');
      return;
    }
    setLoading(true);
    try {
      const result = await api<SubmissionResult>('/reports', {
        method: 'POST',
        body: JSON.stringify({ category, urgency, notes, location, locationDescription }),
      }, token);
      onSubmitted(result);
    } catch (submitError) {
      setFormError(submitError instanceof Error ? submitError.message : 'Laporan belum dapat dikirim.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="form-page">
      <PageIntro
        label="LAPORAN RAHASIA"
        title="Mulai dari yang terasa aman."
        description="Ceritakan yang perlu diketahui petugas. Anda boleh melapor tanpa akun; identitas korban tidak diminta."
        onBack={() => onNavigate('home')}
      />
      <div className="form-layout">
        <form className="surface-card report-form" onSubmit={submit}>
          <div className="form-section-title"><span>01</span><div><h2>Tentang kejadian</h2><p>Pilih kategori dan tingkat kebutuhan.</p></div></div>
          <label className="field-label" htmlFor="category">Jenis laporan</label>
          <select id="category" value={category} onChange={(event) => setCategory(event.target.value as Category)}>
            {Object.entries(categoryLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>

          <label className="field-label" htmlFor="urgency">Prioritas bantuan</label>
          <select id="urgency" value={urgency} onChange={(event) => setUrgency(event.target.value as 'NORMAL' | 'URGENT')}>
            <option value="NORMAL">Saya membutuhkan tindak lanjut</option>
            <option value="URGENT">Situasi mendesak / perlu perhatian segera</option>
          </select>

          <label className="field-label" htmlFor="notes">Ceritakan kronologi singkat</label>
          <textarea
            id="notes"
            rows={5}
            maxLength={10000}
            placeholder="Apa yang terjadi, kapan, dan bantuan apa yang dibutuhkan? Jangan tulis nama lengkap korban jika tidak aman."
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
          <span className="field-hint">Bagikan hanya informasi yang aman untuk Anda. Maksimal 10.000 karakter.</span>

          <div className="form-section-title location-title"><span>02</span><div><h2>Titik kejadian</h2><p>Klik peta untuk memilih perkiraan lokasi.</p></div></div>
          <div className="report-map"><MapView
            servicePoints={mapData.servicePoints}
            zones={mapData.zones}
            selectedPoint={location}
            onPick={setLocation}
            height="260px"
          /></div>
          {location && <div className="selected-location"><MapPin size={15} /> Koordinat dipilih: {location.lat.toFixed(5)}, {location.lng.toFixed(5)}</div>}
          <label className="field-label" htmlFor="location-description">Keterangan lokasi tambahan <span className="optional">(opsional)</span></label>
          <textarea
            id="location-description"
            rows={3}
            maxLength={500}
            placeholder="Contoh: patokan jalan atau fasilitas publik terdekat."
            value={locationDescription}
            onChange={(event) => setLocationDescription(event.target.value)}
          />
          <span className="field-hint">Jelaskan petunjuk yang membantu petugas menemukan titik. Jangan tulis alamat rumah aman atau identitas korban. Maksimal 500 karakter.</span>
          <p className="privacy-inline"><LockKeyhole size={15} /> Lokasi ini hanya terlihat oleh petugas berwenang, bukan di peta publik.</p>

          <div className="reporting-mode">
            <div className="mode-icon">{user ? <UserRound size={18} /> : <KeyRound size={18} />}</div>
            <div><strong>{user ? `Laporan terhubung ke akun ${user.name}` : 'Lapor tanpa akun'}</strong><span>{user ? 'Pantau perkembangan melalui menu Pantau Laporan atau Profil.' : 'Ringkasan status ditampilkan setelah laporan dikirim. Untuk melihat riwayat berikutnya tanpa kode, masuk ke akun sebelum melapor.'}</span></div>
            {!user && <button type="button" className="text-link" onClick={() => onNavigate('auth')}>Masuk</button>}
          </div>

          {formError && <p className="form-error" role="alert"><CircleAlert size={16} />{formError}</p>}
          <button className="button button-primary button-wide" type="submit" disabled={loading}>
            {loading ? 'Mengirim laporan…' : 'Kirim laporan dengan aman'} {!loading && <ArrowRight size={17} />}
          </button>
          <p className="form-footnote">Jika bahaya sedang berlangsung, jangan menunggu balasan dari aplikasi ini. Cari tempat aman dan hubungi layanan darurat resmi.</p>
        </form>

        <aside className="privacy-card">
          <div className="privacy-card-icon"><ShieldCheck size={22} /></div>
          <h3>Privasi Anda penting</h3>
          <ul>
            <li><Check size={15} /> Tidak perlu mengisi identitas korban.</li>
            <li><Check size={15} /> Laporan hanya bisa dilihat petugas yang berwenang.</li>
            <li><Check size={15} /> Riwayat laporan anonim tidak dapat dibuka kembali setelah meninggalkan sesi.</li>
          </ul>
          <div className="privacy-divider" />
          <div className="safety-reminder"><CircleAlert size={17} /><span>Gunakan perangkat yang aman. Hapus riwayat bila ada risiko orang lain melihatnya.</span></div>
          <div className="small-illustration"><HeartHandshake size={27} /><span>Pelan-pelan saja.<br />Kamu yang menentukan.</span></div>
        </aside>
      </div>
    </section>
  );
}

export default ReportScreen;
