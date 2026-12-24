import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./App";
import ErrorBoundary, { AppCrash } from "./components/ErrorBoundary";
import { assertProdConfig } from "./lib/config";
import "./styles/tokens.css";
import "./styles/app.css";

assertProdConfig(import.meta.env);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary fallback={() => <AppCrash />}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
);
