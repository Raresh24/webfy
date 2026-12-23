import { Link } from "react-router";
import Wordmark from "../components/Wordmark";

export default function NotFound() {
  return (
    <div className="app">
      <header className="topbar">
        <Wordmark />
      </header>
      <main className="page page--center crash">
        <h1 className="empty__title">Page not found</h1>
        <Link to="/" className="btn">
          Back to your sites
        </Link>
      </main>
    </div>
  );
}
