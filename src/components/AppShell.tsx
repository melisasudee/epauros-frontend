import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import logo from "../assets/epauros_logo.png";

function NavItem({ to, label }: { to: string; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) => (isActive ? "nav__link nav__link--active" : "nav__link")}
    >
      {label}
    </NavLink>
  );
}

export default function AppShell() {
  const { user, role, logout } = useAuth();

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <img className="brand__logo" src={logo} alt="EPAUROS logo" />
          <div>
            <div className="brand__name">EPAUROS</div>
            <div className="brand__tag">Full-stack project hub</div>
          </div>
        </div>
        <nav className="nav">
          <NavItem to="/projects" label="Projects" />
          <NavItem to="/tasks" label="Tasks" />
          <NavItem to="/notifications" label="Notifications" />
        </nav>
        <div className="user-panel">
          <div className="user-panel__info">
            <div className="user-panel__name">{user?.name ?? "User"}</div>
            <div className="badge">{role}</div>
          </div>
          <button className="btn btn--ghost" onClick={logout}>
            Logout
          </button>
        </div>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </div>
  );
}
