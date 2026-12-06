import { ArrowDownRight, ArrowRight, BadgeCheck, BookOpenText, Heart, HeartHandshake, Leaf, LockKeyhole, MapPin, MessageCircleHeart, Shield, ShieldCheck, Siren, UsersRound } from 'lucide-react';
import type { Screen } from '../domain';

function HomeIllustration() {
  return (
    <svg className="hero-illustration" viewBox="0 0 520 390" role="img" aria-label="Ilustrasi rumah aman dikelilingi tanaman">
      <ellipse cx="273" cy="345" rx="196" ry="20" fill="#d9e3ce" />
      <path d="M92 184 257 51l168 133v142H92z" fill="#f3e5c9" />
      <path d="m63 185 194-154 193 154-17 20L257 67 79 205z" fill="#62836b" />
      <path d="M129 200h256v124H129z" fill="#fffdf5" />
      <path d="M225 244h63v80h-63z" fill="#b48663" />
      <circle cx="274" cy="285" r="3" fill="#f1d9a8" />
      <path d="M153 224h44v42h-44zM316 224h44v42h-44z" fill="#d4e4d3" stroke="#79987e" strokeWidth="5" />
      <path d="M175 224v42m-22-21h44m141-21v42m-22-21h44" stroke="#79987e" strokeWidth="4" />
      <path d="M79 326h356" stroke="#bd9b79" strokeWidth="7" strokeLinecap="round" />
      <path d="M102 327c-4-49 14-75 34-88 8 34 8 61-5 88m22 0c-1-38 15-61 36-73 5 31-2 53-18 73m223 0c1-44-13-68-34-82-9 29-8 56 6 82m-21 0c-1-32-14-53-33-64-4 26 2 47 16 64" fill="#9bbd91" />
      <path d="M113 308c12-12 22-25 29-43m18 39c11-12 20-26 27-43m212 45c-10-12-19-27-25-47m-14 40c-10-10-18-22-23-37" fill="none" stroke="#618267" strokeWidth="4" strokeLinecap="round" />
      <path d="M225 157c0-17 14-31 31-31s31 14 31 31" fill="none" stroke="#a57f5b" strokeWidth="6" strokeLinecap="round" />
      <circle cx="256" cy="159" r="19" fill="#c78561" />
      <path d="M218 226c3-37 18-51 38-51s35 14 38 51" fill="#88a98b" />
      <circle cx="371" cy="94" r="29" fill="#e1edd6" />
      <path d="M371 80v28m-14-14h28" stroke="#62836b" strokeWidth="5" strokeLinecap="round" />
      <path d="M121 105c16-16 38-17 54-3-15 17-38 19-54 3Zm227 40c16-16 38-17 54-3-15 17-38 19-54 3Z" fill="#d2a775" opacity=".8" />
    </svg>
  );
}

function HomeScreen({ onNavigate }: { onNavigate: (screen: Screen) => void }) {
  return (
    <>
      <section className="hero-section">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-dot" /> BERSAMA MENJAGA KESELAMATAN</span>
          <h1>Ruang aman.<br /><em>Suara didengar.</em></h1>
          <p>INANG SAFE membantu perempuan dan anak di Pangkalpinang mencari perlindungan, melaporkan kekerasan, dan memantau tindak lanjut dengan lebih aman.</p>
          <div className="hero-actions">
            <button className="button button-primary" onClick={() => onNavigate('report')}>
              <Shield size={18} /> Buat laporan aman <ArrowRight size={17} />
            </button>
            <button className="button button-text" onClick={() => onNavigate('track')}>
              Pantau laporan <ArrowDownRight size={17} />
            </button>
          </div>
          <div className="hero-trust"><LockKeyhole size={15} /> Anda dapat melapor tanpa membuat akun</div>
        </div>
        <div className="hero-art-wrap">
          <div className="hero-art-backdrop" />
          <HomeIllustration />
          <div className="floating-note"><span className="floating-icon"><HeartHandshake size={20} /></span><span><strong>Kamu tidak sendiri</strong><small>Langkah kecil menuju aman</small></span></div>
          <div className="floating-leaf"><Leaf size={20} /></div>
        </div>
      </section>

      <section className="quick-actions" aria-label="Layanan utama">
        <button className="quick-card" onClick={() => onNavigate('report')}>
          <span className="quick-icon icon-sage"><MessageCircleHeart size={21} /></span>
          <span className="quick-copy"><strong>Laporkan kejadian</strong><small>Bagikan informasi dengan aman dan rahasia.</small></span>
          <ArrowRight className="quick-arrow" size={18} />
        </button>
        <button className="quick-card" onClick={() => onNavigate('track')}>
          <span className="quick-icon icon-cream"><BookOpenText size={20} /></span>
          <span className="quick-copy"><strong>Pantau laporan</strong><small>Lihat perkembangan laporan yang terhubung ke akun.</small></span>
          <ArrowRight className="quick-arrow" size={18} />
        </button>
        <button className="quick-card" onClick={() => onNavigate('map')}>
          <span className="quick-icon icon-clay"><MapPin size={20} /></span>
          <span className="quick-copy"><strong>Peta perlindungan</strong><small>Buka peta titik layanan publik.</small></span>
          <ArrowRight className="quick-arrow" size={18} />
        </button>
        <button className="quick-card" onClick={() => onNavigate('donate')}>
          <span className="quick-icon icon-sage"><Heart size={20} /></span>
          <span className="quick-copy"><strong>Dukung layanan</strong><small>Pilih nominal donasi secara sukarela.</small></span>
          <ArrowRight className="quick-arrow" size={18} />
        </button>
      </section>

      <section className="help-note">
        <div className="help-icon"><Siren size={20} /></div>
        <div><strong>Dalam bahaya langsung?</strong><span>Utamakan keselamatan dan hubungi layanan darurat resmi setempat. Aplikasi ini tidak mengirimkan tim secara otomatis.</span></div>
        <BadgeCheck size={22} className="help-check" />
      </section>

      <section className="steps-section">
        <div className="section-heading">
          <div><span className="eyebrow">TETAP DALAM KENDALI</span><h2>Cara kerja yang sederhana</h2></div>
          <p>Anda menentukan informasi yang ingin dibagikan dan kapan perlu menindaklanjuti.</p>
        </div>
        <div className="steps-grid">
          <article className="step-card"><span className="step-number">01</span><ShieldCheck size={22} /><h3>Ceritakan seperlunya</h3><p>Bagikan kronologi dan titik kejadian yang dibutuhkan petugas untuk memahami situasi.</p></article>
          <article className="step-card"><span className="step-number">02</span><BookOpenText size={22} /><h3>Pantau dari akunmu</h3><p>Masuk sebelum melapor agar riwayat dan perkembangan laporan tersimpan di akun.</p></article>
          <article className="step-card"><span className="step-number">03</span><UsersRound size={22} /><h3>Petugas menindaklanjuti</h3><p>Admin yang berwenang meninjau laporan dan memperbarui status penanganan.</p></article>
        </div>
      </section>
    </>
  );
}

export default HomeScreen;
