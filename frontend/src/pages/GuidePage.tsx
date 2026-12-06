import { ArrowRight, EyeOff, KeyRound, LifeBuoy, LockKeyhole, ShieldCheck } from 'lucide-react';
import PageIntro from '../components/PageIntro';

function GuidePage({ onBack, onReport }: { onBack: () => void; onReport: () => void }) {
  const steps = [
    { icon: <ShieldCheck size={21} />, title: 'Pilih cara yang terasa aman', text: 'Anda dapat membuat akun atau mengirim laporan tanpa akun. Jangan isi nama korban jika hal itu dapat membahayakan.' },
    { icon: <EyeOff size={21} />, title: 'Bagikan seperlunya', text: 'Tulis kronologi dan perkiraan lokasi yang membantu petugas. Hindari memasukkan kata sandi, alamat rumah, atau data sensitif yang tidak diperlukan.' },
    { icon: <KeyRound size={21} />, title: 'Pantau dari akun Anda', text: 'Masuk sebelum mengirim laporan agar riwayat dan perkembangan laporan tersimpan di akun. Laporan anonim hanya menampilkan ringkasan saat baru dikirim.' },
    { icon: <LockKeyhole size={21} />, title: 'Jaga keamanan perangkat', text: 'Jika perangkat digunakan bersama, pertimbangkan menghapus riwayat penelusuran dan keluar dari akun setelah selesai.' },
  ];

  return (
    <section className="info-page">
      <PageIntro label="PANDUAN AMAN" title="Kamu tetap memegang kendali." description="Beberapa langkah sederhana untuk menggunakan INANG SAFE dengan lebih aman." onBack={onBack} />
      <div className="guide-emergency"><span><LifeBuoy size={22} /></span><div><strong>Jika bahaya sedang berlangsung</strong><p>Utamakan keselamatan, pergi ke tempat yang lebih aman bila memungkinkan, dan hubungi layanan darurat resmi setempat. Jangan menunggu balasan dari aplikasi ini.</p></div></div>
      <div className="guide-steps">{steps.map((step, index) => <article className="guide-step" key={step.title}><span className="guide-number">0{index + 1}</span><span className="info-icon">{step.icon}</span><div><h2>{step.title}</h2><p>{step.text}</p></div></article>)}</div>
      <div className="about-next-step"><div><strong>Siap menyampaikan laporan?</strong><span>Isi hanya informasi yang terasa aman untuk Anda bagikan.</span></div><button className="button button-primary" onClick={onReport}>Buat laporan <ArrowRight size={16} /></button></div>
    </section>
  );
}

export default GuidePage;
