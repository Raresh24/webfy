import type { ReactNode } from "react";
import Wordmark from "./Wordmark";

interface Props {
  title: string;
  lede?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

/** Shared frame for log in, create account and the demo screen. */
export default function AuthLayout({ title, lede, children, footer }: Props) {
  return (
    <div className="auth">
      <header className="auth__top">
        <Wordmark />
      </header>
      <main className="auth__main">
        <section className="auth__card" aria-labelledby="auth-title">
          <h1 id="auth-title" className="auth__title">{title}</h1>
          {lede && <p className="auth__lede">{lede}</p>}
          {children}
        </section>
        {footer && <p className="auth__footer">{footer}</p>}
      </main>
    </div>
  );
}
