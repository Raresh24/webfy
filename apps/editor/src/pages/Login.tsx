import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import AuthLayout from "../components/AuthLayout";
import { ApiError, api } from "../lib/api";
import { clearDemoSession } from "../lib/demo";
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
      title="Log in"
      lede="Build and publish your sites."
      footer={
        <>
          Have an invite? <Link to="/register">Create an account</Link> or <Link to="/try">try the editor</Link>.
        </>
      }
    >
      {notice && <p role="status" className="notice">{notice}</p>}
      <form onSubmit={onSubmit} className="form">
        <label className="field">
          <span className="field__label">Email</span>
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label className="field">
          <span className="field__label">Password</span>
          <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </label>
        {error && <p role="alert" className="form-error">{error}</p>}
        <button type="submit" className="btn btn--primary btn--block" disabled={busy}>Log in</button>
      </form>
    </AuthLayout>
  );
}
