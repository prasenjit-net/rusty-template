// Fetches /api/config once at startup and gates the app on it: children
// render only after the server config has arrived, so every consumer can
// read it synchronously. Shows a splash while loading and a retry screen
// when the backend is unreachable.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import Logo from "../components/Logo";
import { api, type ServerConfig } from "../lib/api";

const ConfigContext = createContext<ServerConfig | null>(null);

export function ConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<ServerConfig | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    api
      .config()
      .then(setConfig)
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : String(err)),
      );
  }, []);

  useEffect(load, [load]);

  useEffect(() => {
    if (config) document.title = config.ui.appName;
  }, [config]);

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
        <Logo size={52} />
        <h1 className="text-lg font-semibold">Cannot reach the server</h1>
        <p className="max-w-md text-ink-muted">{error}</p>
        <button className="btn btn-primary" onClick={load}>
          Retry
        </button>
      </div>
    );
  }

  if (!config) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8">
        <Logo size={52} />
        <div className="spinner" aria-label="Loading" />
      </div>
    );
  }

  return <ConfigContext.Provider value={config}>{children}</ConfigContext.Provider>;
}

export function useConfig(): ServerConfig {
  const ctx = useContext(ConfigContext);
  if (!ctx) throw new Error("useConfig must be used inside <ConfigProvider>");
  return ctx;
}
