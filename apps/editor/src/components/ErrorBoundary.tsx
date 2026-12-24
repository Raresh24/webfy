import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  /** A change of this value (compared by identity) tries the children again. */
  resetKey?: unknown;
  fallback?: (reset: () => void) => ReactNode;
};

type State = { failed: boolean };

/** Keeps a render error inside one part of the app, so the rest of the window stays. */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  componentDidUpdate(prev: Props, prevState: State) {
    // `prevState.failed`: the update that threw must not reset itself.
    if (prevState.failed && this.state.failed && !Object.is(prev.resetKey, this.props.resetKey)) this.reset();
  }

  reset = () => this.setState({ failed: false });

  render() {
    if (!this.state.failed) return this.props.children;
    if (this.props.fallback) return this.props.fallback(this.reset);
    return (
      <div className="crash" role="alert">
        <p>Something went wrong</p>
        <button type="button" className="btn btn--sm" onClick={this.reset}>
          Try again
        </button>
      </div>
    );
  }
}

/** The fallback when the whole app failed. A plain link: the router may be what broke. */
export function AppCrash() {
  return (
    <div className="page page--center crash" role="alert">
      <p>Something went wrong</p>
      <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
        Reload
      </button>
      <a href="/" className="btn">
        Back to your sites
      </a>
    </div>
  );
}
