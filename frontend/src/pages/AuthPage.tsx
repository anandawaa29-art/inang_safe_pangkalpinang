import { useState } from 'react';
import { ArrowRight, CircleAlert, HeartHandshake, LockKeyhole, ShieldCheck } from 'lucide-react';
import PageIntro from '../components/PageIntro';
import { api, type User } from '../services/api';

function AuthScreen({ onAuthenticated, onBack }: { onAuthenticated: (token: string, user: User) => void; onBack: () => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError('');
    setLoading(true);
    try {
      const result = await api<{ token: string; user: User }>(`/auth/${mode === 'login' ? 'login' : 'register'}`, {
        method: 'POST',
        body: JSON.stringify({ username, password, fullName, phoneNumber: phoneNumber || undefined }),
      });
      onAuthenticated(result.token, result.user);
    } catch (submitError) {
      setAuthError(submitError instanceof Error ? submitError.message : 'Akun belum dapat diproses.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="form-page auth-page">
      <PageIntro label="AKUN INANG SAFE" title={mode === 'login' ? 'Selamat datang kembali.' : 'Buat ruang aman milikmu.'} description={mode === 'login' ? 'Masuk untuk melihat laporan yang terhubung dengan akun Anda.' : 'Akun membantu Anda mengelola laporan sendiri. Anda tetap bisa melapor tanpa membuat akun.'} onBack={onBack} />
      <div className="auth-layout">
        <div className="surface-card auth-card">
          <div className="auth-tabs"><button className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Masuk</button><button className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>Daftar akun</button></div>
          <form onSubmit={submit}>
            {mode === 'register' && <>
              <label className="field-label" htmlFor="fullname">Nama yang ingin ditampilkan</label>
              <input id="fullname" autoComplete="name" required maxLength={100} value={fullName} onChange={(event) => setFullName(event.target.value)} />
            </>}
            <label className="field-label" htmlFor="username">Nama pengguna</label>
            <input id="username" autoComplete="username" required minLength={3} maxLength={50} value={username} onChange={(event) => setUsername(event.target.value)} />
            {mode === 'register' && <>
              <label className="field-label" htmlFor="phone">Nomor telepon <span className="optional">(opsional)</span></label>
              <input id="phone" type="tel" autoComplete="tel" maxLength={20} value={phoneNumber} onChange={(event) => setPhoneNumber(event.target.value)} />
            </>}
            <label className="field-label" htmlFor="password">Kata sandi</label>
            <input id="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={mode === 'register' ? 12 : 1} value={password} onChange={(event) => setPassword(event.target.value)} />
            {mode === 'register' && <span className="field-hint">Gunakan sedikitnya 12 karakter.</span>}
            {authError && <p className="form-error" role="alert"><CircleAlert size={16} />{authError}</p>}
            <button className="button button-primary button-wide" disabled={loading}>{loading ? 'Memproses…' : mode === 'login' ? 'Masuk ke akun' : 'Buat akun'} <ArrowRight size={17} /></button>
          </form>
          <p className="auth-privacy"><LockKeyhole size={14} /> Jangan gunakan kata sandi yang sama dengan akun penting lainnya.</p>
        </div>
        <aside className="auth-aside"><div className="auth-aside-icon"><HeartHandshake size={29} /></div><h2>Akun atau anonim,<br />kamu tetap berhak didengar.</h2><p>Pilih cara yang paling nyaman. Riwayat yang dapat dipantau kembali tersimpan di akun; laporan anonim hanya menampilkan ringkasan setelah dikirim.</p><div className="auth-aside-tag"><ShieldCheck size={16} /> Perlindungan dimulai dari rasa aman</div></aside>
      </div>
    </section>
  );
}

export default AuthScreen;
