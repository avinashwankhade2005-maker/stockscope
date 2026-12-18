import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  Bookmark,
  FileText,
  Filter,
  GitCompare,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Search,
  TrendingUp,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/', label: 'Market Overview', icon: LayoutDashboard },
  { to: '/stock/AAPL', label: 'Stock Analysis', icon: Activity },
  { to: '/screener', label: 'Stock Screener', icon: Filter },
  { to: '/compare', label: 'Company Compare', icon: GitCompare },
  { to: '/watchlist', label: 'Watchlist', icon: Bookmark },
  { to: '/alerts', label: 'Price Alerts', icon: Bell },
  { to: '/reports', label: 'Research Reports', icon: FileText },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const data = await api.searchStocks(q);
        setResults(data.results || []);
        setDropdownOpen(true);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSelectSymbol = (symbol) => {
    setDropdownOpen(false);
    setQuery('');
    setSidebarOpen(false);
    navigate(`/stock/${encodeURIComponent(symbol)}`);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      handleSelectSymbol(query.trim().toUpperCase());
    }
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <TrendingUp size={18} />
          </div>
          <div className="brand-text">
            <h1>StockScope</h1>
            <span>Market Terminal</span>
          </div>
        </div>

        <nav className="nav-links">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setSidebarOpen(false)}
            >
              <Icon size={17} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          {user ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ padding: '0 6px' }}>
                <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>{user.full_name || user.username}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{user.email}</div>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={logout}>
                <LogOut size={14} /> Sign Out
              </button>
            </div>
          ) : (
            <button
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={() => {
                setSidebarOpen(false);
                navigate('/auth');
              }}
            >
              <LogIn size={15} /> Sign In / Register
            </button>
          )}
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <button className="mobile-menu-btn" onClick={() => setSidebarOpen((v) => !v)} aria-label="Toggle Menu">
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>

          <div className="search-wrapper" ref={searchRef}>
            <form onSubmit={handleSearchSubmit} className="search-input-box">
              <Search size={16} color="var(--text-muted)" />
              <input
                type="text"
                placeholder="Search live ticker or company (e.g. AAPL, NVDA, Tesla)..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => results.length && setDropdownOpen(true)}
              />
              {searching && <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>...</span>}
            </form>

            {dropdownOpen && results.length > 0 && (
              <div className="search-dropdown">
                {results.map((item) => (
                  <div
                    key={item.symbol}
                    className="search-item"
                    onClick={() => handleSelectSymbol(item.symbol)}
                  >
                    <div>
                      <span className="mono" style={{ fontWeight: 700, color: 'var(--accent)', marginRight: 8 }}>
                        {item.symbol}
                      </span>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>{item.name}</span>
                    </div>
                    <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{item.exchange}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="badge badge-bullish">Live Market Feed</span>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
