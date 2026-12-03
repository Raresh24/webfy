import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { ApiError, api } from "../lib/api";
import { errorMessage } from "../lib/errors";

const FORM_MESSAGES = {
  invalid_request: "Check your email, and use a password of at least 8 characters.",
};

export default function Register() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.register(email, password, inviteCode);
      navigate("/");
    } catch (err) {
      setError(errorMessage(err instanceof ApiError ? err.code : "unknown", FORM_MESSAGES));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="card">
      <h1>Create account</h1>
      <form onSubmit={onSubmit}>
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" />
        </label>
        <label>
          Invite code
          <input value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} required autoComplete="off" />
        </label>
        {error && <p role="alert" className="error">{error}</p>}
        <button type="submit" disabled={busy}>Create account</button>
      </form>
      <p className="muted">
        Already registered? <Link to="/login">Log in</Link>.
      </p>
    </main>
  );
}
