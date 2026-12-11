import { Outlet } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';
import WhatsAppFloatingButton from './WhatsAppFloatingButton.jsx';

function Layout() {
  return (
    <div className="min-h-screen text-slate-900">
      <div className="no-print">
        <Navbar />
      </div>
      <main className="relative overflow-hidden pt-24 pb-12">
        <div className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-teal-200/30 blur-3xl" />
        <div className="pointer-events-none absolute top-24 -right-20 h-72 w-72 rounded-full bg-amber-200/30 blur-3xl" />
        <div className="page-container relative">
          <Outlet />
        </div>
      </main>
      <div className="no-print">
        <Footer />
        <WhatsAppFloatingButton />
      </div>
    </div>
  );
}

export default Layout;
