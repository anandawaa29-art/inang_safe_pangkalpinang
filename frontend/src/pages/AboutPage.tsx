import { ArrowRight, HeartHandshake, Leaf, ShieldCheck, UsersRound } from 'lucide-react';
import PageIntro from '../components/PageIntro';

function AboutPage({ onBack }: { onBack: () => void }) {
  return (
    <section className="info-page">
      <PageIntro label="TENTANG INANG SAFE" title="Ruang aman dimulai dari didengar." description="Mengenal tujuan dan nilai di balik INANG SAFE Pangkalpinang." onBack={onBack} />
      <div className="about-hero">
        <span className="eyebrow">LATAR BELAKANG</span>
        <h2>Mencari bantuan seharusnya terasa lebih mudah dan manusiawi.</h2>
        <p>INANG SAFE dirancang sebagai ruang digital yang membantu perempuan, anak, keluarga, dan warga Pangkalpinang menemukan informasi perlindungan, menyampaikan laporan dengan lebih aman, serta memantau tindak lanjut. Kami percaya setiap orang berhak didengarkan tanpa dihakimi dan berhak menentukan informasi apa yang nyaman untuk dibagikan.</p>
        <div className="about-quote"><HeartHandshake size={20} /><span>“Pelan-pelan saja. Kamu yang menentukan langkah berikutnya.”</span></div>
      </div>
      <div className="info-card-grid">
        <article className="info-card"><span className="info-icon"><ShieldCheck size={21} /></span><h3>Perlindungan dengan privasi</h3><p>Pelaporan anonim tersedia. Informasi identitas dan titik kejadian tidak ditampilkan pada peta publik.</p></article>
        <article className="info-card"><span className="info-icon"><UsersRound size={21} /></span><h3>Ruang untuk semua</h3><p>Warga dapat mencari informasi dan memilih cara melapor yang sesuai dengan rasa aman masing-masing.</p></article>
        <article className="info-card"><span className="info-icon"><Leaf size={21} /></span><h3>Langkah yang bertanggung jawab</h3><p>Informasi layanan perlu diverifikasi pengelola. Aplikasi ini tidak menggantikan tenaga pendamping atau layanan darurat.</p></article>
      </div>
      <div className="about-next-step"><div><strong>Butuh bantuan untuk memulai?</strong><span>Baca panduan aman atau kirim laporan sesuai kenyamanan Anda.</span></div><button className="button button-primary" onClick={onBack}>Kembali ke beranda <ArrowRight size={16} /></button></div>
      <p className="info-disclaimer">INANG SAFE merupakan prototipe layanan digital. Laporan tidak otomatis mengirim petugas; untuk keadaan darurat, hubungi layanan resmi setempat.</p>
    </section>
  );
}

export default AboutPage;
