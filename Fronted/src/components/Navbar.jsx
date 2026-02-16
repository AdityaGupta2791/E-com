import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import logo from '../assets/logo.png';
import { FiMenu, FiShoppingCart, FiUser, FiX } from 'react-icons/fi';

const linkClass = ({ isActive }) =>
  `rounded-full px-4 py-2 text-sm font-semibold transition ${
    isActive
      ? 'bg-teal-50 text-teal-700'
      : 'text-slate-600 hover:bg-white hover:text-slate-900'
  }`;

function Navbar() {
  const { isAuthed, signOut, user } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 px-3 pt-3">
      <div className="page-container">
        <div className="ui-panel flex items-center justify-between gap-3 bg-white/90 px-4 py-3 backdrop-blur">
          <Link
            to="/"
            className="flex items-center gap-2 text-lg font-semibold tracking-tight sm:text-xl"
          >
            <img src={logo} alt="Logo" className="h-9 w-9 object-contain" />
            <span>SHOPPER</span>
          </Link>
          <nav className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 p-1 md:flex">
            <NavLink to="/" className={linkClass} end>
              Home
            </NavLink>
            <NavLink to="/category/men" className={linkClass}>
              Men
            </NavLink>
            <NavLink to="/category/women" className={linkClass}>
              Women
            </NavLink>
            <NavLink to="/category/kids" className={linkClass}>
              Kids
            </NavLink>
          </nav>
          <div className="flex items-center gap-2">
            <NavLink
              to="/cart"
              className="relative rounded-full border border-slate-200 bg-white p-2.5 text-slate-700 hover:border-teal-200 hover:text-teal-700"
            >
              <FiShoppingCart className="h-5 w-5" />
              {itemCount > 0 ? (
                <span className="absolute -right-1 -top-1 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-900">
                  {itemCount}
                </span>
              ) : null}
            </NavLink>
            {isAuthed ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:border-teal-200 hover:text-teal-700"
                >
                  <FiUser className="h-4 w-4" />
                  {user?.name ? <span className="hidden sm:inline">{user.name}</span> : null}
                </button>
                {menuOpen ? (
                  <div className="absolute right-0 z-10 mt-2 w-44 rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        navigate('/orders');
                      }}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Orders
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        signOut();
                        navigate('/');
                      }}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"
                    >
                      Logout
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <NavLink
                to="/login"
                className="ui-btn-primary rounded-full px-5 py-2 text-sm"
              >
                Login
              </NavLink>
            )}
            <button
              type="button"
              className="rounded-full border border-slate-200 bg-white p-2.5 text-slate-700 md:hidden"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <FiX className="h-5 w-5" /> : <FiMenu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        {mobileOpen ? (
          <nav className="ui-panel stagger-in mt-2 grid grid-cols-2 gap-2 p-3 md:hidden">
            <NavLink onClick={() => setMobileOpen(false)} to="/" className={linkClass} end>
              Home
            </NavLink>
            <NavLink onClick={() => setMobileOpen(false)} to="/category/men" className={linkClass}>
              Men
            </NavLink>
            <NavLink
              onClick={() => setMobileOpen(false)}
              to="/category/women"
              className={linkClass}
            >
              Women
            </NavLink>
            <NavLink onClick={() => setMobileOpen(false)} to="/category/kids" className={linkClass}>
              Kids
            </NavLink>
          </nav>
        ) : null}
      </div>
    </header>
  );
}

export default Navbar;
