import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  createRepositoryFromEnv,
  DataRepositoryProvider,
  type RepositoryEnvVars,
} from "@knee-oa/shared-storage";
import "./index.css";
import { App } from "./App";

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error('Root element "#root" was not found.');
}

const { repository } = createRepositoryFromEnv(
  (import.meta as { env?: RepositoryEnvVars }).env
);

createRoot(rootElement).render(
  <StrictMode>
    <DataRepositoryProvider repository={repository}>
      <App />
    </DataRepositoryProvider>
  </StrictMode>
);
