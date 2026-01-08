import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import logo from "../assets/epauros_logo.png";

export default function Login() {
  const nav = useNavigate();
  const { login, register, token, role } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("admin@epausor.com");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setSubmitting(true);
    if (mode === "register" && !name.trim()) {
      setErr("Name is required.");
      setSubmitting(false);
      return;
    }
    try {
      const nextRole =
        mode === "login" ? await login(email, password) : await register(name, email, password);
      const target = mode === "register" ? "/projects" : nextRole === "ADMIN" ? "/projects" : "/tasks";
      nav(target);
    } catch (e: any) {
      setErr(e?.response?.data?.message ?? (mode === "login" ? "Login failed" : "Registration failed"));
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    if (token) nav(role === "ADMIN" ? "/projects" : "/tasks");
  }, [token, role, nav]);

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <img className="brand__logo" src={logo} alt="EPAUROS logo" />
          <div>
            <div className="brand__name">EPAUROS</div>
            <div className="brand__tag">Secure project operations</div>
          </div>
        </div>
        <h2>{mode === "login" ? "Sign in" : "Create account"}</h2>
        <p className="muted">
          {mode === "login"
            ? "Use your university project credentials to continue."
            : "Create your account to start a new project."}
        </p>
        <form onSubmit={submit} className="form">
          {mode === "register" && (
            <>
              <label className="form__label">Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
            </>
          )}
          <label className="form__label">Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@epauros.edu" />
          <label className="form__label">Password</label>
          <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="********" type="password" />
          <button className="btn" type="submit" disabled={submitting}>
            {submitting ? (mode === "login" ? "Signing in..." : "Creating...") : mode === "login" ? "Login" : "Register"}
          </button>
          {err && <div className="alert">{err}</div>}
        </form>
        <div className="row">
          <button
            className="btn btn--ghost"
            type="button"
            onClick={() => {
              setErr("");
              setMode(mode === "login" ? "register" : "login");
            }}
          >
            {mode === "login" ? "Create account" : "Back to login"}
          </button>
        </div>
      </div>
    </div>
  );
}
