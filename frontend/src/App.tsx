import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Check, CircleAlert, Heart, LogOut, Menu, ShieldCheck, UserRound, X } from 'lucide-react';
import BrandMark from './components/BrandMark';
import HomeScreen from './pages/HomePage';
import WelcomeScreen from './pages/WelcomePage';
import { api, type User } from './services/api';
import type { MapData, Screen, SubmissionResult } from './domain';

const AboutScreen = lazy(() => import('./pages/AboutPage'));
const AccountScreen = lazy(() => import('./pages/AccountPage'));
const AdminScreen = lazy(() => import('./pages/AdminPage'));
const AuthScreen = lazy(() => import('./pages/AuthPage'));
const GuideScreen = lazy(() => import('./pages/GuidePage'));
const DonationScreen = lazy(() => import('./pages/DonationPage'));
const MapScreen = lazy(() => import('./pages/MapPage'));
const ProfileScreen = lazy(() => import('./pages/ProfilePage'));
const ReportScreen = lazy(() => import('./pages/ReportPage'));
const TrackScreen = lazy(() => import('./pages/TrackPage'));

const screens: Screen[] = ['home', 'map', 'about', 'guide', 'report', 'track', 'auth', 'account', 'profile', 'donate', 'admin'];

function screenFromHash(hash: string): Screen {
  const candidate = hash.slice(1) as Screen;
  return screens.includes(candidate) ? candidate : 'home';
}

export default function App() {
  const [screen, setScreen] = useState<Screen>(() => screenFromHash(window.location.hash));
  const [showWelcome, setShowWelcome] = useState(true);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('inang-token'));
  const [user, setUser] = useState<User | null>(null);
  const [mapData, setMapData] = useState<MapData>({ servicePoints: [], zones: [] });
  const [recentSubmission, setRecentSubmission] = useState<SubmissionResult | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [mobileMenu, setMobileMenu] = useState(false);
  const isAdmin = user?.role === 'ADMIN_UPTD_PPA';

  const loadMap = useCallback(async () => {
    try {
      setMapData(await api<MapData>('/map'));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Peta belum dapat dimuat.');
    }
  }, []);

  useEffect(() => { void loadMap(); }, [loadMap]);
  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }
    api<{ user: User }>('/auth/me', {}, token)
      .then(({ user: currentUser }) => setUser(currentUser))
      .catch(() => {
        localStorage.removeItem('inang-token');
        setToken(null);
        setUser(null);
      });
  }, [token]);

  useEffect(() => {
    function restoreScreen() {
      const nextScreen = screenFromHash(window.location.hash);
      setScreen(nextScreen);
      setMobileMenu(false);
      setError('');
      setNotice('');
      if (nextScreen !== 'track') setRecentSubmission(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    window.addEventListener('popstate', restoreScreen);
    return () => window.removeEventListener('popstate', restoreScreen);
  }, []);

  useEffect(() => {
    const needsAccount = ['account', 'profile', 'admin'].includes(screen);
    if (needsAccount && !token) {
      setScreen('auth');
      window.history.replaceState({}, '', '#auth');
      return;
    }
    if (screen === 'admin' && user && !isAdmin) {
      setScreen('account');
      window.history.replaceState({}, '', '#account');
    }
  }, [screen, token, user, isAdmin]);

  useEffect(() => {
    const openAuth = () => setScreen('auth');
    const openAccount = () => setScreen('account');
    window.addEventListener('inang-open-auth', openAuth);
    window.addEventListener('inang-open-account', openAccount);
    return () => {
      window.removeEventListener('inang-open-auth', openAuth);
      window.removeEventListener('inang-open-account', openAccount);
    };
  }, []);

  function navigate(next: Screen) {
    if (next !== 'track') setRecentSubmission(null);
    if (window.location.hash !== `#${next}`) {
      window.history.pushState({ screen: next }, '', `#${next}`);
    }
    setScreen(next);
    setError('');
    setNotice('');
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openProtectionMap() {
    setMobileMenu(false);
    navigate('map');
  }

  function signOut() {
    localStorage.removeItem('inang-token');
    setToken(null);
    setUser(null);
    navigate('home');
  }

  function handleAuthenticated(nextToken: string, nextUser: User) {
    localStorage.setItem('inang-token', nextToken);
    setShowWelcome(false);
    setToken(nextToken);
    setUser(nextUser);
    navigate(nextUser.role === 'ADMIN_UPTD_PPA' ? 'admin' : 'account');
  }

  if (showWelcome) {
    return (
      <WelcomeScreen
        onStart={() => setShowWelcome(false)}
        onLogin={() => { setShowWelcome(false); navigate('auth'); }}
      />
    );
  }

  return (
    <div className="app-shell">
      <div className="safety-strip"><ShieldCheck size={15} /><span>Ruang aman untuk mencari bantuan. Informasi laporan hanya dapat diakses pihak berwenang.</span><span className="safety-strip-right">Pangkalpinang <span>·</span> INANG SAFE</span></div>
      <header className="site-header">
        <button className="brand-button" onClick={() => navigate('about')} aria-label="Tentang INANG SAFE"><BrandMark /><span className="brand-copy"><strong>INANG SAFE</strong><small>PANGKALPINANG</small></span></button>
        <button className="mobile-menu-button" onClick={() => setMobileMenu(!mobileMenu)} aria-label={mobileMenu ? 'Tutup menu' : 'Buka menu'} aria-expanded={mobileMenu} aria-controls="main-navigation">{mobileMenu ? <X size={23} /> : <Menu size={23} />}</button>
        <nav id="main-navigation" className={`main-nav ${mobileMenu ? 'nav-open' : ''}`} aria-label="Navigasi utama">
          <button className={screen === 'home' ? 'nav-active' : ''} aria-current={screen === 'home' ? 'page' : undefined} onClick={() => navigate('home')}>Beranda</button>
          <button className={screen === 'report' ? 'nav-active' : ''} aria-current={screen === 'report' ? 'page' : undefined} onClick={() => navigate('report')}>Buat laporan</button>
          <button className={screen === 'track' ? 'nav-active' : ''} aria-current={screen === 'track' ? 'page' : undefined} onClick={() => navigate('track')}>Pantau laporan</button>
          <button className={screen === 'map' ? 'nav-active' : ''} aria-current={screen === 'map' ? 'page' : undefined} onClick={openProtectionMap}>Peta perlindungan</button>
          <button className={screen === 'donate' ? 'nav-active' : ''} aria-current={screen === 'donate' ? 'page' : undefined} onClick={() => navigate('donate')}>Donasi</button>
          <button className={screen === 'guide' ? 'nav-active' : ''} aria-current={screen === 'guide' ? 'page' : undefined} onClick={() => navigate('guide')}>Panduan aman</button>
          <button className={screen === 'about' ? 'nav-active' : ''} aria-current={screen === 'about' ? 'page' : undefined} onClick={() => navigate('about')}>Tentang</button>
          <button className={screen === 'profile' || screen === 'auth' ? 'nav-active' : ''} aria-current={screen === 'profile' || screen === 'auth' ? 'page' : undefined} onClick={() => navigate(user ? 'profile' : 'auth')}>Profil</button>
          {isAdmin && <button onClick={() => navigate('admin')}>Panel admin</button>}
        </nav>
        <div className="header-actions">{user ? <><button className="user-chip" onClick={() => navigate('profile')} aria-label="Buka profil saya"><UserRound size={16} /><span>{user.name}</span></button><button className="icon-button" onClick={signOut} aria-label="Keluar"><LogOut size={18} /></button></> : <button className="button button-outline button-small" onClick={() => navigate('auth')}>Masuk akun</button>}</div>
      </header>
      <main>
        {error && <div className="global-alert" role="alert"><CircleAlert size={18} /><span>{error}</span><button onClick={() => setError('')} aria-label="Tutup pesan">×</button></div>}
        {notice && <div className="global-success" role="status"><Check size={18} />{notice}</div>}
        <div key={screen} className="page-transition">
          {screen === 'home' && <HomeScreen onNavigate={navigate} />}
          <Suspense fallback={<div className="loading-text" role="status">Memuat halaman...</div>}>
            {screen === 'about' && <AboutScreen onBack={() => navigate('home')} />}
            {screen === 'guide' && <GuideScreen onBack={() => navigate('home')} onReport={() => navigate('report')} />}
            {screen === 'donate' && <DonationScreen onBack={() => navigate('home')} />}
            {screen === 'map' && <MapScreen mapData={mapData} />}
            {screen === 'report' && <ReportScreen token={token} user={user} mapData={mapData} onNavigate={navigate} onSubmitted={(result) => { setRecentSubmission(result); navigate('track'); }} />}
            {screen === 'track' && <TrackScreen user={user} token={token} created={recentSubmission} onDismissCreated={() => setRecentSubmission(null)} />}
            {screen === 'auth' && <AuthScreen onAuthenticated={handleAuthenticated} onBack={() => navigate('home')} />}
            {screen === 'account' && user && token && <AccountScreen user={user} token={token} onNewReport={() => navigate('report')} />}
            {screen === 'profile' && user && token && <ProfileScreen user={user} token={token} onBack={() => navigate('home')} onViewReports={() => navigate('account')} onUpdated={setUser} />}
            {screen === 'admin' && user && token && isAdmin && <AdminScreen token={token} mapData={mapData} onMapDataChanged={loadMap} />}
          </Suspense>
        </div>
      </main>
      <footer className="site-footer"><div className="footer-brand"><BrandMark /><span><strong>INANG SAFE</strong><small>PANGKALPINANG</small></span></div><p>Ruang yang aman dimulai dari didengar. Jaga kerahasiaan dan keselamatan Anda.</p><button className="footer-donate-link" onClick={() => navigate('donate')}><Heart size={14} /> Donasi sukarela</button><span className="footer-note">Prototipe layanan perlindungan · Bukan pengganti layanan darurat</span></footer>
    </div>
  );
}
