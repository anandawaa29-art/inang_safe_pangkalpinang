import { ArrowRight, HeartHandshake, ShieldCheck } from 'lucide-react';
import BrandMark from '../components/BrandMark';

function WelcomePage({ onStart, onLogin }: { onStart: () => void; onLogin: () => void }) {
  return (
    <main className="welcome-screen">
      <div className="welcome-decoration welcome-decoration-one" />
      <div className="welcome-decoration welcome-decoration-two" />
      <section className="welcome-card">
        <div className="welcome-brand"><BrandMark /><span><strong>INANG SAFE</strong><small>PANGKALPINANG</small></span></div>
        <div className="welcome-art" aria-hidden="true">
          <div className="welcome-art-sun" />
          <div className="welcome-art-roof" />
          <div className="welcome-art-house"><div /><div /><div /></div>
          <div className="welcome-art-plant welcome-art-plant-left">✦</div>
          <div className="welcome-art-plant welcome-art-plant-right">✦</div>
          <div className="welcome-art-heart"><HeartHandshake size={24} /></div>
        </div>
        <span className="welcome-eyebrow"><ShieldCheck size={15} /> RUANG AMAN UNTUK DIDENGAR</span>
        <h1>Selamat datang di <span>INANG SAFE</span></h1>
        <p className="welcome-subtitle">Rumah Perlindungan Pangkalpinang</p>
        <p className="welcome-description">Tempat untuk mencari informasi perlindungan, menyampaikan laporan dengan lebih aman, dan mengetahui langkah berikutnya—dengan tetap menghormati pilihan serta privasi Anda.</p>
        <button className="button button-primary welcome-start" onClick={onStart}>Mulai <ArrowRight size={18} /></button>
        <button className="welcome-login" onClick={onLogin}>Sudah punya akun? Masuk di sini</button>
        <p className="welcome-note">Jika Anda sedang dalam bahaya langsung, cari tempat aman dan hubungi layanan darurat resmi setempat.</p>
      </section>
    </main>
  );
}

export default WelcomePage;
