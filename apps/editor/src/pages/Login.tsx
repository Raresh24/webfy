import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { ApiError, api } from "../lib/api";
import { errorMessage } from "../lib/errors";

const FORM_MESSAGES = { invalid_request: "Enter your email and password." };

export default function Login() {
  const navigate = useNavigate();
  const notice = (useLocation().state as { message?: string } | null)?.message;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.login(email, password);
      navigate("/");
    } catch (err) {
      setError(errorMessage(err instanceof ApiError ? err.code : "unknown", FORM_MESSAGES));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="card">
      <h1>Log in</h1>
      {notice && <p role="status" className="muted">{notice}</p>}
      <form onSubmit={onSubmit}>
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </label>
        {error && <p role="alert" className="error">{error}</p>}
        <button type="submit" disabled={busy}>Log in</button>
      </form>
      <p className="muted">
        Have an invite? <Link to="/register">Create an account</Link> or <Link to="/try">try the editor</Link>.
      </p>
    </main>
  );
}
