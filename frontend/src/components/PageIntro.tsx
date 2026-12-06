import { ArrowLeft } from 'lucide-react';

function PageIntro({ label, title, description, onBack }: { label: string; title: string; description: string; onBack: () => void }) {
  return (
    <div className="page-intro">
      <button className="back-link" onClick={onBack}><ArrowLeft size={16} /> Kembali</button>
      <span className="eyebrow">{label}</span>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  );
}

export default PageIntro;
