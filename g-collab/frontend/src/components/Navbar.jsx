import { NavLink } from "react-router-dom";
import { useAuth } from "../auth.jsx";

export default function Navbar() {
  const { user, logout } = useAuth();
  return (
    <header className="nav">
      <NavLink to="/" className="brand">G-Collab</NavLink>
      <nav aria-label="Main">
        <NavLink to="/discover">Students</NavLink>
        <NavLink to="/projects">Projects</NavLink>
        <NavLink to="/wall">Community Wall</NavLink>
      </nav>
      <div className="nav-user">
        <NavLink to="/profile">{user.name.split(" ")[0]}</NavLink>
        <button className="btn ghost small" onClick={logout}>Log out</button>
      </div>
    </header>
  );
}
