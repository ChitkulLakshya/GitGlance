import { Component, ReactNode } from "react";

/** Keeps a crash inside one page: the header and search stay usable. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="page max-w-2xl py-20 sm:py-28">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">This page broke</h1>
        <p className="mt-4 text-lg text-muted-foreground">That's a bug on our side. Reloading often fixes it, especially just after an update.</p>
        <button type="button" onClick={() => window.location.reload()} className="btn-primary mt-8 h-11 px-5">Reload</button>
      </div>
    );
  }
}
