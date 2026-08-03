import { Route, Routes } from "react-router-dom";
import ErrorBoundary from "./components/ErrorBoundary";
import Layout from "./components/Layout";
import { ConfigProvider } from "./context/ConfigContext";
import { LiveProvider } from "./context/LiveContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import ComponentsPage from "./pages/Components";
import DashboardPage from "./pages/Dashboard";
import NotFoundPage from "./pages/NotFound";
import SettingsPage from "./pages/Settings";

// Provider order matters: toasts have no dependencies, config gates the
// rest of the app (splash screen until loaded), the theme reads the
// server default, and the live socket reports problems via toasts.
export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <ConfigProvider>
          <ThemeProvider>
            <LiveProvider>
              <Routes>
                <Route element={<Layout />}>
                  <Route index element={<DashboardPage />} />
                  <Route path="/components" element={<ComponentsPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </LiveProvider>
          </ThemeProvider>
        </ConfigProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
