import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, CreditCard, Heart, Landmark, LockKeyhole, QrCode, ShieldCheck } from 'lucide-react';
import PageIntro from '../components/PageIntro';
import { api } from '../services/api';

const MIN_DONATION_AMOUNT = 1000;
const suggestedAmounts = [1000, 5000, 10000, 25000, 50000, 100000];
const paymentMethods = ['BNI', 'BRI', 'BCA', 'MANDIRI', 'QRIS'] as const;
type PaymentMethod = (typeof paymentMethods)[number];

const formatRupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

interface DonationMethods {
  methods: PaymentMethod[];
}

interface DonationResult {
  transactionCode: string;
  amount: number;
  paymentMethod: PaymentMethod;
  status: 'WAITING_PAYMENT';
}

function DonationPage({ onBack }: { onBack: () => void }) {
  const [amount, setAmount] = useState(String(MIN_DONATION_AMOUNT));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | ''>('');
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [methodsError, setMethodsError] = useState('');
  const [formError, setFormError] = useState('');
  const [result, setResult] = useState<DonationResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const numericAmount = /^\d+$/.test(amount) ? Number(amount) : NaN;
  const validAmount = Number.isSafeInteger(numericAmount) && numericAmount >= MIN_DONATION_AMOUNT;

  useEffect(() => {
    let active = true;
    api<DonationMethods>('/donations/methods')
      .then(({ methods: availableMethods }) => {
        const supportedMethods = availableMethods.filter((method) => paymentMethods.includes(method));
        if (active) setMethods(supportedMethods);
      })
      .catch((error: unknown) => {
        if (active) setMethodsError(error instanceof Error ? error.message : 'Metode donasi belum dapat dimuat.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');
    setResult(null);
    if (!validAmount) {
      setFormError('Nominal donasi paling sedikit Rp1.000. Masukkan bilangan rupiah tanpa desimal.');
      return;
    }
    if (!paymentMethod) {
      setFormError('Pilih kanal donasi terlebih dahulu.');
      return;
    }

    setSaving(true);
    try {
      const donation = await api<DonationResult>('/donations/transactions', {
        method: 'POST',
        body: JSON.stringify({ amount: numericAmount, paymentMethod }),
      });
      setResult(donation);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Permintaan donasi belum dapat disimpan.');
    } finally {
      setSaving(false);
    }
  }

  function updateAmount(value: string) {
    setAmount(value);
    setFormError('');
    setResult(null);
  }

  return (
    <section className="form-page donation-page">
      <PageIntro
        label="BERBAGI KEBAIKAN"
        title="Dukunganmu berarti."
        description="Pilih nominal yang nyaman. Setiap donasi dicatat dengan kode referensi dan status yang jelas."
        onBack={onBack}
      />
      <div className="donation-hero">
        <div className="donation-hero-copy">
          <span className="donation-hero-kicker"><Heart size={15} /> DONASI INANG SAFE</span>
          <h2>Berbagi dengan<br /><em>sepenuh hati.</em></h2>
          <p>Mulai dari Rp1.000. Tentukan nominal dan kanal donasi sesuai pilihanmu.</p>
        </div>
        <div className="donation-hero-art" aria-hidden="true">
          <span className="donation-orbit donation-orbit-one" />
          <span className="donation-orbit donation-orbit-two" />
          <span className="donation-heart-mark"><Heart size={39} fill="currentColor" /></span>
          <span className="donation-spark donation-spark-one">✦</span>
          <span className="donation-spark donation-spark-two">✦</span>
        </div>
      </div>

      <div className="donation-layout">
        <form className="surface-card donation-form" onSubmit={submit} noValidate>
          <div className="donation-title">
            <span className="donation-icon"><Heart size={22} /></span>
            <div><h2>Rincian donasi</h2><p>Nominal minimum Rp1.000.</p></div>
          </div>

          <fieldset className="donation-amount-fieldset">
            <legend className="field-label">Pilih nominal donasi</legend>
            <div className="donation-presets" aria-label="Pilihan nominal donasi">
              {suggestedAmounts.map((suggestedAmount) => (
                <button
                  className={`donation-preset ${amount === String(suggestedAmount) ? 'selected' : ''}`}
                  key={suggestedAmount}
                  type="button"
                  aria-pressed={amount === String(suggestedAmount)}
                  onClick={() => updateAmount(String(suggestedAmount))}
                >
                  {formatRupiah.format(suggestedAmount)}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="field-label donation-own-amount-label" htmlFor="donation-amount">Atau tulis nominal sendiri</label>
          <div className="donation-input-wrap">
            <span aria-hidden="true">Rp</span>
            <input
              id="donation-amount"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              aria-invalid={Boolean(formError && !validAmount)}
              aria-describedby={formError && !validAmount ? 'donation-error' : undefined}
              value={amount}
              onChange={(event) => updateAmount(event.target.value)}
              placeholder="Contoh: 25000"
            />
          </div>

          <fieldset className="donation-method-fieldset">
            <legend className="field-label">Pilih kanal donasi</legend>
            <div className="donation-method-grid">
              {methods.map((method) => (
                <label className={`donation-method-option ${paymentMethod === method ? 'selected' : ''}`} key={method}>
                  <input
                    type="radio"
                    name="donation-method"
                    value={method}
                    checked={paymentMethod === method}
                    onChange={() => { setPaymentMethod(method); setResult(null); setFormError(''); }}
                    disabled={loading || saving}
                  />
                  <span className="donation-method-symbol">{method === 'QRIS' ? <QrCode size={20} /> : <Landmark size={20} />}</span>
                  <span>{method === 'MANDIRI' ? 'Mandiri' : method}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="donation-payment-note">
            <LockKeyhole size={17} />
            <p>Instruksi rekening atau QRIS harus diperoleh dari pengelola melalui kanal resmi. Aplikasi tidak membuat nomor pembayaran.</p>
          </div>
          {methodsError && <p className="form-error donation-method-error" role="alert">{methodsError}</p>}
          {formError && <p className="form-error donation-method-error" id="donation-error" role="alert">{formError}</p>}

          <div className="donation-summary">
            <span>Donasi pilihanmu</span>
            <strong>{validAmount ? formatRupiah.format(numericAmount) : '—'}</strong>
          </div>
          <button className="button button-primary button-wide donation-submit" type="submit" disabled={loading || saving || !methods.length}>
            {loading ? 'Memuat kanal donasi…' : saving ? 'Menyimpan…' : <>Kirim permintaan donasi <ArrowRight size={17} /></>}
          </button>

          {result && (
            <div className="donation-confirmation" role="status">
              <CheckCircle2 size={20} />
              <span>
                <strong>Permintaan donasi tercatat.</strong>
                <span>Kode: <b>{result.transactionCode}</b> · {formatRupiah.format(result.amount)} via {result.paymentMethod}.</span>
                <span>Status: menunggu pembayaran. Pengelola akan mengonfirmasi setelah dana diterima.</span>
              </span>
            </div>
          )}
        </form>

        <aside className="donation-info">
          <div className="donation-info-icon"><ShieldCheck size={23} /></div>
          <span className="eyebrow">AMAN & TRANSPARAN</span>
          <h2>Alur donasi yang jelas.</h2>
          <ol className="donation-steps">
            <li><span>01</span><div><strong>Tentukan dukungan</strong><small>Pilih nominal dan kanal pembayaran yang kamu inginkan.</small></div></li>
            <li><span>02</span><div><strong>Simpan kode referensi</strong><small>Kode digunakan untuk mencocokkan permintaan donasimu.</small></div></li>
            <li><span>03</span><div><strong>Admin memverifikasi</strong><small>Status diperbarui setelah pembayaran benar-benar diterima.</small></div></li>
          </ol>
          <div className="donation-safety-note"><CreditCard size={18} /><span>Jangan transfer ke nomor rekening atau QRIS yang tidak diberikan melalui kanal resmi pengelola.</span></div>
        </aside>
      </div>
      <p className="donation-disclaimer">Permintaan donasi bukan bukti pembayaran. Status hanya berubah menjadi diterima setelah admin memeriksa dana masuk.</p>
    </section>
  );
}

export default DonationPage;
