import {
  BarChart3,
  CalendarDays,
  CalendarHeart,
  ChevronLeft,
  ChevronRight,
  HardHat,
  LayoutDashboard,
  Menu,
  Moon,
  Package,
  ReceiptIndianRupee,
  Settings,
  Sun,
  Truck,
  Users,
  Wallet,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useERP } from '../context/ERPContext';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { PageId } from '../types/erp';
import { Modal } from './ui/Modal';

interface NavEntry {
  id: PageId;
  label: string;
  shortLabel: string;
  subtitle: string;
  icon: React.ComponentType<{ size?: number }>;
}

export const NAV_ITEMS: NavEntry[] = [
  { id: 'dashboard', label: 'વ્યવસાય ડેશબોર્ડ', shortLabel: 'ડેશબોર્ડ', subtitle: 'આજના આંકડા, આવક, ખર્ચ અને સ્ટોક સારાંશ', icon: LayoutDashboard },
  { id: 'bookings', label: 'બુકિંગ વ્યવસ્થાપન', shortLabel: 'બુકિંગ', subtitle: 'નવું બુકિંગ, ભાડાનું કાર્ટ અને સ્ટોક ચકાસણી', icon: CalendarHeart },
  { id: 'customers', label: 'ગ્રાહક નોંધણી', shortLabel: 'ગ્રાહકો', subtitle: 'ગ્રાહક યાદી, ખાતું, WhatsApp અને કોલ શોર્ટકટ', icon: Users },
  { id: 'inventory', label: 'ભાડાના સામાનની યાદી', shortLabel: 'સામાન', subtitle: 'સ્ટોક, ભાડાના દર અને હલચલ ઇતિહાસ', icon: Package },
  { id: 'delivery', label: 'ડિલિવરી અને પરત ચલણ', shortLabel: 'ચલણ', subtitle: 'સામાન મોકલવા અને પરત લેવાની પાવતીઓ', icon: Truck },
  { id: 'payments', label: 'ચુકવણી અને ઉઘરાણી', shortLabel: 'ચુકવણી', subtitle: 'રસીદ, ડિપોઝિટ, રિફંડ અને બાકી ખાતું', icon: Wallet },
  { id: 'expenses', label: 'ખર્ચ નોંધણી', shortLabel: 'ખર્ચ', subtitle: 'બિલ, મજૂરી, ડીઝલ અને નફાનો હિસાબ', icon: ReceiptIndianRupee },
  { id: 'workers', label: 'કારીગર અને વાહન', shortLabel: 'કારીગર', subtitle: 'હાજરી, મજૂરી, વાહનો અને ફેરા વ્યવસ્થાપન', icon: HardHat },
  { id: 'calendar', label: 'પ્રસંગ કેલેન્ડર', shortLabel: 'કેલેન્ડર', subtitle: 'દૈનિક, સાપ્તાહિક અને માસિક પ્રસંગ યોજના', icon: CalendarDays },
  { id: 'reports', label: 'રિપોર્ટ અને નિકાસ', shortLabel: 'રિપોર્ટ', subtitle: 'આવક, નુકસાન, બાકી ઉઘરાણી અને Excel/CSV', icon: BarChart3 },
  { id: 'settings', label: 'સેટિંગ્સ અને બેકઅપ', shortLabel: 'સેટિંગ્સ', subtitle: 'વ્યવસાય વિગતો, GST, બેકઅપ અને રિસ્ટોર', icon: Settings },
];

const BOTTOM_NAV_IDS: PageId[] = ['dashboard', 'bookings', 'customers', 'inventory', 'payments'];

export function Layout({ children }: { children: React.ReactNode }) {
  const { activePage, setActivePage, settings, toggleTheme, isOnline, toasts, dismissToast, showToast } =
    useERP();
  const { isInstalled, promptInstall } = usePWAInstall();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [installHelpOpen, setInstallHelpOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((n) => n.id === activePage) || NAV_ITEMS[0];

  // Lock background dashboard scrolling & allow Escape key close when mobile drawer is open
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const handleInstallClick = async () => {
    const result = await promptInstall();
    if (result === 'accepted') {
      showToast('Khodiyar Mandap ERP તમારા ડિવાઇસમાં ઇન્સ્ટોલ થઈ ગઈ છે!');
    } else if (result === 'manual') {
      setInstallHelpOpen(true);
    }
  };

  const handleNav = (id: PageId) => {
    setActivePage(id);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="app-shell">
      {/* Mobile overlay — sits strictly behind sidebar (z-index 45 < 50) */}
      <div
        className={`mobile-drawer-overlay ${mobileOpen ? 'open' : ''}`}
        aria-hidden="true"
        onClick={() => setMobileOpen(false)}
      />

      {/* Sidebar */}
      <aside
        className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}
        aria-label="મુખ્ય સાઇડબાર મેનુ"
      >
        <div className="sidebar-brand">
          <img
            src="./icons/icon-192.png"
            alt="આઈ શ્રી ખોડિયાર મંડપ સર્વિસ"
            className="sidebar-logo"
          />
          {(!collapsed || mobileOpen) && (
            <div className="sidebar-brand-text">
              <div className="sidebar-religious">{settings.religiousHeader}</div>
              <div className="sidebar-title">{settings.businessName}</div>
              <div className="sidebar-sub">Khodiyar Mandap ERP</div>
            </div>
          )}
          {mobileOpen && (
            <button
              type="button"
              className="sidebar-close-btn"
              onClick={() => setMobileOpen(false)}
              aria-label="મેનુ બંધ કરો"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <nav className="sidebar-nav" aria-label="મુખ્ય મેનુ">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'active' : ''}`}
                title={collapsed ? item.label : undefined}
                onClick={() => handleNav(item.id)}
              >
                <Icon size={20} />
                {(!collapsed || mobileOpen) && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          {(!collapsed || mobileOpen) && (
            <div className="sidebar-owners">
              <div className="sidebar-owner-line">
                <span>{settings.owner1Name}</span>
                <span>{settings.owner1Phone}</span>
              </div>
              <div className="sidebar-owner-line">
                <span>{settings.owner2Name}</span>
                <span>{settings.owner2Phone}</span>
              </div>
            </div>
          )}
          <button
            type="button"
            className="collapse-btn"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? 'મેનુ વિસ્તૃત કરો' : 'મેનુ સંકોચો'}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            {!collapsed && <span>મેનુ નાનું કરો</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className={`main-area ${collapsed ? 'sidebar-collapsed' : ''}`}>
        <header className="top-header">
          <div className="traditional-divider" />
          <div className="top-header-inner">
            <div className="header-left">
              <button
                type="button"
                className="icon-btn mobile-menu-btn"
                onClick={() => setMobileOpen(true)}
                aria-label="મેનુ ખોલો"
              >
                <Menu size={20} />
              </button>
              <img
                src="./icons/icon-192.png"
                alt="લોગો"
                className="header-mobile-logo"
              />
              <div className="header-title-wrap">
                <div className="header-religious-inline">{settings.religiousHeader}</div>
                <h1 className="header-page-title">{currentNav.label}</h1>
                <p className="header-subtitle">{currentNav.subtitle}</p>
              </div>
            </div>

            <div className="header-actions">
              {!isInstalled && (
                <button
                  type="button"
                  id="pwa-install-btn"
                  className="btn btn-gold btn-sm"
                  onClick={handleInstallClick}
                  title="મોબાઇલ અથવા કોમ્પ્યુટરમાં ઓફલાઇન એપ તરીકે ઇન્સ્ટોલ કરો"
                  style={{ minHeight: 38, padding: '6px 12px', fontSize: '0.82rem' }}
                >
                  📲 એપ ઇન્સ્ટોલ કરો
                </button>
              )}

              <div
                className={isOnline ? 'status-pill-online' : 'status-pill-offline'}
                title={isOnline ? 'ઓનલાઇન (ડેટા લોકલ સંગ્રહિત)' : 'ઓફલાઇન મોડમાં ચાલુ'}
              >
                {isOnline ? <Wifi size={14} /> : <WifiOff size={14} />}
                <span>{isOnline ? 'ઓનલાઇન' : 'ઓફલાઇન'}</span>
              </div>

              <button
                type="button"
                className="icon-btn"
                onClick={toggleTheme}
                aria-label={settings.theme === 'dark' ? 'લાઇટ મોડ' : 'ડાર્ક મોડ'}
                title={settings.theme === 'dark' ? 'લાઇટ મોડ ચાલુ કરો' : 'ડાર્ક મોડ ચાલુ કરો'}
              >
                {settings.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              </button>
            </div>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="bottom-nav" aria-label="મોબાઇલ નેવિગેશન">
        <div className="bottom-nav-inner">
          {BOTTOM_NAV_IDS.map((id) => {
            const item = NAV_ITEMS.find((n) => n.id === id)!;
            const Icon = item.icon;
            return (
              <button
                key={id}
                type="button"
                className={`bottom-nav-btn ${activePage === id ? 'active' : ''}`}
                onClick={() => handleNav(id)}
              >
                <Icon size={20} />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Container */}
      <div className="toast-container" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            <span style={{ flex: 1 }}>{t.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="બંધ કરો"
              style={{
                background: 'transparent',
                border: 'none',
                color: '#FFF9EF',
                cursor: 'pointer',
                padding: 2,
                opacity: 0.75,
              }}
            >
              <X size={15} />
            </button>
          </div>
        ))}
      </div>

      {/* PWA Install Guidance Modal (for browsers without native prompt trigger) */}
      <Modal
        open={installHelpOpen}
        onClose={() => setInstallHelpOpen(false)}
        title="📲 એપ ઇન્સ્ટોલ કરો (Android / iPhone / PC)"
        size="sm"
        footer={
          <button type="button" className="btn btn-primary" onClick={() => setInstallHelpOpen(false)}>
            સમજાઈ ગયું
          </button>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: '0.92rem', lineHeight: 1.6 }}>
          <div className="summary-box">
            <strong>Android (Google Chrome):</strong>
            <ol style={{ margin: '6px 0 0', paddingLeft: 20 }}>
              <li>ઉપર જમણી બાજુના <strong>⋮ (ત્રણ ટપકાં)</strong> મેનુ પર ક્લિક કરો.</li>
              <li><strong>"Install app"</strong> અથવા <strong>"Add to Home screen"</strong> પસંદ કરો.</li>
              <li><strong>"Install"</strong> દબાવો — હોમ સ્ક્રીન પર <strong>ખોડિયાર ERP</strong> આઈકન આવી જશે.</li>
            </ol>
          </div>
          <div className="summary-box">
            <strong>iPhone (Safari):</strong>
            <ol style={{ margin: '6px 0 0', paddingLeft: 20 }}>
              <li>નીચે આપેલા <strong>Share</strong> બટન પર ક્લિક કરો.</li>
              <li><strong>"Add to Home Screen"</strong> પસંદ કરો.</li>
            </ol>
          </div>
          <p className="text-xs text-muted">
            એકવાર ઇન્સ્ટોલ થયા પછી આ એપ ઇન્ટરનેટ વગર પણ ઓફલાઇન કામ કરશે અને તમારો ડેટા તમારા ફોનમાં સુરક્ષિત રહેશે.
          </p>
        </div>
      </Modal>
    </div>
  );
}
