import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Icon from './Icon.jsx';

const studentLinks = [
  { to: '/dashboard', label: 'Overview', icon: 'grid', end: true },
  { to: '/my-courses', label: 'My courses', icon: 'book' },
  { to: '/courses', label: 'Explore courses', icon: 'explore' }
];
const adminLinks = [
  { to: '/admin', label: 'Overview', icon: 'grid', end: true },
  { to: '/admin/courses', label: 'Course management', icon: 'book' },
  { to: '/courses', label: 'Course catalog', icon: 'explore' }
];

export default function Layout() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const links = user?.role === 'ADMIN' ? adminLinks : studentLinks;
  const pageTitle = location.pathname.startsWith('/admin/courses') ? 'Course management'
    : location.pathname.startsWith('/admin') ? 'Overview'
      : location.pathname.startsWith('/dashboard') || location.pathname.startsWith('/my-courses') ? 'My learning'
        : location.pathname.includes('/learning') ? 'Course workspace'
          : location.pathname.startsWith('/quizzes/') ? 'Assessment results'
            : location.pathname.startsWith('/courses/') ? 'Course details' : 'Explore courses';

  function signOut() {
    logout();
    setSidebarOpen(false);
    navigate('/login');
  }

  return <div className={`workspace${user ? ' has-sidebar' : ''}`}>
    {user && sidebarOpen && <button className="sidebar-scrim" onClick={() => setSidebarOpen(false)} aria-label="Close navigation" />}
    {user && <aside className={`sidebar${sidebarOpen ? ' open' : ''}`}>
      <Link to="/" className="brand"><span className="brand-mark">L</span><span>learnwell<span className="brand-dot">.</span></span></Link>
      <div className="sidebar-label">{user.role === 'ADMIN' ? 'INSTRUCTOR SPACE' : 'LEARNING SPACE'}</div>
      <nav className="side-nav">
        {links.map(item => <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setSidebarOpen(false)}><Icon name={item.icon} /><span>{item.label}</span></NavLink>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-user"><span className="avatar">{user.name?.slice(0, 1).toUpperCase()}</span><div><strong>{user.name}</strong><small>{user.role === 'ADMIN' ? 'Instructor' : 'Student'}</small></div></div>
        <button className="signout-button" onClick={signOut}><Icon name="logout" /><span>Sign out</span></button>
      </div>
    </aside>}
    <div className="app-column">
      <header className="topbar">
        <div className="topbar-left">
          {user && <button className="icon-button mobile-menu" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Toggle navigation"><Icon name={sidebarOpen ? 'close' : 'menu'} /></button>}
          {!user && <Link className="brand public-brand" to="/"><span className="brand-mark">L</span><span>learnwell<span className="brand-dot">.</span></span></Link>}
          {user ? <div className="breadcrumb"><span>Learnwell</span><b>/</b><strong>{pageTitle}</strong></div> : <span className="topbar-tagline">Make learning your next superpower.</span>}
        </div>
        <div className="topbar-actions">
          <Link className="catalog-link" to="/courses">Explore catalog</Link>
          {user ? <button className="profile-chip" onClick={signOut} title="Sign out"><span className="avatar">{user.name?.slice(0, 1).toUpperCase()}</span><span>{user.name}</span><Icon name="logout" size={16} /></button> : <div className="auth-links"><Link to="/login">Sign in</Link><Link className="button button-primary small" to="/register">Get started</Link></div>}
        </div>
      </header>
      <main className="main-content"><Outlet /></main>
      <footer className="footer"><span>Learnwell</span><span>Learn at your own pace.</span></footer>
    </div>
  </div>;
}
