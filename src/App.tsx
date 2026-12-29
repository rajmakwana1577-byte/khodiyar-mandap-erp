import { AlertTriangle } from 'lucide-react';
import { Layout } from './components/Layout';
import { PrintModal } from './components/PrintModal';
import { ERPProvider, useERP } from './context/ERPContext';
import { Bookings } from './pages/Bookings';
import { CalendarView } from './pages/CalendarView';
import { Customers } from './pages/Customers';
import { Dashboard } from './pages/Dashboard';
import { DeliveryReturns } from './pages/DeliveryReturns';
import { Expenses } from './pages/Expenses';
import { Inventory } from './pages/Inventory';
import { Payments } from './pages/Payments';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';
import { WorkersTransport } from './pages/WorkersTransport';

function ERPRouter() {
  const { activePage, loading, error, refreshAll } = useERP();

  if (loading) {
    return (
      <div className="loading-screen">
        <img
          src="./icons/icon-192.png"
          alt="લોગો"
          style={{ width: 68, height: 68, borderRadius: 14, border: '2px solid #C9A24D' }}
        />
        <div className="spinner" />
        <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>॥ જય મા ખોડિયાર ॥</div>
        <div style={{ fontSize: '0.88rem', opacity: 0.8 }}>Khodiyar Mandap ERP લોડ થઈ રહ્યું છે...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="loading-screen" style={{ padding: 24, textAlign: 'center' }}>
        <AlertTriangle size={38} color="#B42318" />
        <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{error}</div>
        <button type="button" className="btn btn-primary" onClick={refreshAll}>
          ફરી પ્રયાસ કરો
        </button>
      </div>
    );
  }

  let page;
  switch (activePage) {
    case 'dashboard':
      page = <Dashboard />;
      break;
    case 'customers':
      page = <Customers />;
      break;
    case 'bookings':
      page = <Bookings />;
      break;
    case 'inventory':
      page = <Inventory />;
      break;
    case 'delivery':
      page = <DeliveryReturns />;
      break;
    case 'payments':
      page = <Payments />;
      break;
    case 'expenses':
      page = <Expenses />;
      break;
    case 'workers':
      page = <WorkersTransport />;
      break;
    case 'calendar':
      page = <CalendarView />;
      break;
    case 'reports':
      page = <Reports />;
      break;
    case 'settings':
      page = <Settings />;
      break;
    default:
      page = <Dashboard />;
  }

  return (
    <>
      <Layout>{page}</Layout>
      <PrintModal />
    </>
  );
}

export default function App() {
  return (
    <ERPProvider>
      <ERPRouter />
    </ERPProvider>
  );
}
