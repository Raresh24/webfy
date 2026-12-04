import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import AuthLayout from "../components/AuthLayout";
import { ApiError, api } from "../lib/api";
import { clearDemoSession } from "../lib/demo";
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
      clearDemoSession();
      navigate("/");
    } catch (err) {
      setError(errorMessage(err instanceof ApiError ? err.code : "unknown", FORM_MESSAGES));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Create account"
      lede="Webfy is invite-only for now."
      footer={
        <>
          Already registered? <Link to="/login">Log in</Link>.
        </>
      }
    >
      <form onSubmit={onSubmit} className="form">
        <label className="field">
          <span className="field__label">Email</span>
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <div className="field">
          <label className="field__label" htmlFor="register-password">Password</label>
          <input
            id="register-password"
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
            aria-describedby="register-password-hint"
          />
          <span id="register-password-hint" className="field__hint">At least 8 characters.</span>
        </div>
        <label className="field">
          <span className="field__label">Invite code</span>
          <input className="input" value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} required autoComplete="off" />
        </label>
        {error && <p role="alert" className="form-error">{error}</p>}
        <button type="submit" className="btn btn--primary btn--block" disabled={busy}>Create account</button>
      </form>
    </AuthLayout>
  );
}
