import { Component, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";

function showLoadError(message: string) {
  const root = document.getElementById("root");
  if (root) {
    root.innerHTML =
      '<div style="padding:24px;font-family:sans-serif;max-width:600px">' +
      '<h1 style="color:#c00">App failed to load</h1>' +
      '<pre style="background:#f5f5f5;padding:16px;overflow:auto;white-space:pre-wrap">' +
      String(message).replace(/</g, "&lt;") +
      "</pre>" +
      "<p style='color:#666'>Open DevTools (F12) → Console for full error.</p></div>";
  }
}

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 24, fontFamily: "sans-serif", maxWidth: 600 }}>
          <h1 style={{ color: "#c00" }}>Something went wrong</h1>
          <pre style={{ background: "#f5f5f5", padding: 16, overflow: "auto" }}>
            {this.state.error.message}
          </pre>
          <p style={{ color: "#666" }}>Check the browser console (F12) for more details.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById("root");
if (!rootEl) {
  document.body.innerHTML = "<div style='padding:24px'>Root element not found.</div>";
} else {
  import("./App.tsx")
    .then(({ default: App }) => {
      createRoot(rootEl).render(
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      );
    })
    .catch((err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("App load error:", err);
      showLoadError(msg);
    });
}
