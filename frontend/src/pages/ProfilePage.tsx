import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowLeft, Camera, CircleAlert, MessageCircleHeart, Save, ShieldCheck, UserRound, X } from 'lucide-react';
import { api, type User } from '../services/api';

const MAX_SOURCE_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_PROFILE_PHOTO_DATA_LENGTH = 700_000;

function resizeProfilePhoto(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    return Promise.reject(new Error('Pilih foto berformat JPG, PNG, atau WebP.'));
  }
  if (file.size > MAX_SOURCE_PHOTO_BYTES) {
    return Promise.reject(new Error('Ukuran foto maksimal 5 MB.'));
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) {
        reject(new Error('Foto belum dapat diproses di browser ini.'));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const photoData = canvas.toDataURL('image/jpeg', 0.78);
      if (photoData.length > MAX_PROFILE_PHOTO_DATA_LENGTH) {
        reject(new Error('Foto masih terlalu besar setelah diperkecil. Pilih foto lain.'));
        return;
      }
      resolve(photoData);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('File foto tidak dapat dibuka.'));
    };
    image.src = objectUrl;
  });
}

function ProfilePage({ user, token, onBack, onViewReports, onUpdated }: {
  user: User;
  token: string;
  onBack: () => void;
  onViewReports: () => void;
  onUpdated: (user: User) => void;
}) {
  const [profile, setProfile] = useState(user);
  const [name, setName] = useState(user.name);
  const [username, setUsername] = useState(user.username || '');
  const [phoneNumber, setPhoneNumber] = useState(user.phoneNumber || '');
  const [ageYears, setAgeYears] = useState(user.ageYears ? String(user.ageYears) : '');
  const [photoData, setPhotoData] = useState<string | null | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const photoInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    api<{ user: User }>('/auth/me/profile', {}, token)
      .then(({ user: currentUser }) => {
        if (!active) return;
        setProfile(currentUser);
        setName(currentUser.name);
        setUsername(currentUser.username || '');
        setPhoneNumber(currentUser.phoneNumber || '');
        setAgeYears(currentUser.ageYears ? String(currentUser.ageYears) : '');
        setPhotoData(undefined);
      })
      .catch((loadError) => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Profil belum dapat dimuat.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [token]);

  async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setPhotoError('');
    try {
      setPhotoData(await resizeProfilePhoto(file));
    } catch (photoLoadError) {
      setPhotoError(photoLoadError instanceof Error ? photoLoadError.message : 'Foto belum dapat diproses.');
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    const age = ageYears.trim() ? Number(ageYears) : null;
    if (age !== null && (!Number.isInteger(age) || age < 1 || age > 120)) {
      setError('Umur harus berupa angka antara 1 dan 120 tahun.');
      return;
    }

    setSaving(true);
    try {
      const result = await api<{ user: User }>('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          username,
          phoneNumber: phoneNumber.trim() || null,
          ageYears: age,
          profilePhotoData: photoData === undefined ? profile.profilePhotoData || null : photoData,
        }),
      }, token);
      const savedPhoto = photoData === undefined ? profile.profilePhotoData || null : photoData;
      setProfile({ ...result.user, profilePhotoData: savedPhoto });
      setName(result.user.name);
      setUsername(result.user.username || '');
      setPhoneNumber(result.user.phoneNumber || '');
      setAgeYears(result.user.ageYears ? String(result.user.ageYears) : '');
      setPhotoData(undefined);
      onUpdated(result.user);
      setNotice('Profil berhasil disimpan.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Profil belum dapat disimpan.');
    } finally {
      setSaving(false);
    }
  }

  const displayedPhoto = photoData === undefined ? profile.profilePhotoData : photoData;

  return (
    <section className="info-page profile-page">
      <button className="back-link profile-back" onClick={onBack}><ArrowLeft size={15} /> Kembali</button>
      <div className="profile-heading">
        <span className="eyebrow">RUANG PRIBADI</span><h1>Profil saya</h1><p>Perbarui biodata akun yang ingin Anda simpan.</p>
        {user.role === 'CITIZEN' && <button className="button button-outline profile-reports-link" onClick={onViewReports}><MessageCircleHeart size={16} /> Lihat laporan akun</button>}
      </div>
      <div className="profile-layout">
        <aside className="profile-side surface-card">
          <div className="profile-avatar">
            {displayedPhoto ? <img src={displayedPhoto} alt={`Foto profil ${profile.name}`} /> : <UserRound size={48} />}
          </div>
          <strong>{profile.name}</strong>
          <span>@{profile.username || 'nama-pengguna'}</span>
          <label className="button button-outline profile-photo-button" htmlFor="profile-photo" aria-disabled={loading || saving}><Camera size={16} /> Pilih foto</label>
          <input ref={photoInput} id="profile-photo" className="profile-photo-input" type="file" accept="image/jpeg,image/png,image/webp" disabled={loading || saving} onChange={handlePhotoChange} />
          {displayedPhoto && <button className="text-link profile-remove-photo" type="button" onClick={() => setPhotoData(null)}><X size={14} /> Hapus foto</button>}
          {photoError && <p className="form-error" role="alert"><CircleAlert size={15} />{photoError}</p>}
          <p className="profile-privacy"><ShieldCheck size={16} /> Profil hanya dapat dibuka setelah masuk ke akun. Foto diperkecil sebelum disimpan.</p>
        </aside>
        <form className="profile-form surface-card" onSubmit={saveProfile}>
          <div className="form-section-title"><span>01</span><div><h2>Biodata akun</h2><p>Nomor handphone, umur, dan foto profil bersifat opsional.</p></div></div>
          <label className="field-label" htmlFor="profile-name">Nama</label>
          <input id="profile-name" autoComplete="name" required minLength={2} maxLength={100} disabled={loading || saving} value={name} onChange={(event) => setName(event.target.value)} />
          <label className="field-label" htmlFor="profile-username">Nama pengguna</label>
          <input id="profile-username" autoComplete="username" required minLength={3} maxLength={50} disabled={loading || saving} value={username} onChange={(event) => setUsername(event.target.value)} />
          <span className="field-hint">Gunakan 3–50 karakter: huruf, angka, titik, garis bawah, atau tanda hubung.</span>
          <label className="field-label" htmlFor="profile-phone">Nomor handphone <span className="optional">(opsional)</span></label>
          <input id="profile-phone" type="tel" autoComplete="tel" maxLength={20} disabled={loading || saving} value={phoneNumber} onChange={(event) => setPhoneNumber(event.target.value)} />
          <label className="field-label" htmlFor="profile-age">Umur <span className="optional">(opsional)</span></label>
          <input id="profile-age" type="number" min="1" max="120" inputMode="numeric" disabled={loading || saving} value={ageYears} onChange={(event) => setAgeYears(event.target.value)} />
          <span className="field-hint">Kami menyimpan umur, bukan tanggal lahir. Isi hanya jika Anda merasa aman.</span>
          {error && <p className="form-error" role="alert"><CircleAlert size={16} />{error}</p>}
          {notice && <p className="profile-success" role="status"><ShieldCheck size={16} />{notice}</p>}
          <div className="profile-actions"><button className="button button-primary" disabled={saving || loading}><Save size={16} />{saving ? 'Menyimpan…' : loading ? 'Memuat profil…' : 'Simpan perubahan'}</button></div>
          <p className="profile-privacy-note">Jangan unggah foto atau data yang dapat membahayakan Anda bila perangkat ini digunakan orang lain.</p>
        </form>
      </div>
    </section>
  );
}

export default ProfilePage;
