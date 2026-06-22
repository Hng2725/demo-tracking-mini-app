import { PrivosAppProvider, usePrivosContext } from '@privos/app-react';
import { ThemeProvider } from './theme-provider';
import XTrackingDashboard from './x-tracking-jsx';

function ThemedApp() {
  const { theme } = usePrivosContext();

  return (
    <ThemeProvider hostTheme={theme}>
      <XTrackingDashboard />
    </ThemeProvider>
  );
}

export default function App() {
  return (
    <PrivosAppProvider>
      <ThemedApp />
    </PrivosAppProvider>
  );
}
