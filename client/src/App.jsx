import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@/hooks/useTheme';
import ComponentGallery from '@/pages/gallery/ComponentGallery';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="system">
        <BrowserRouter>
          <Routes>
            {/* Dev-only component gallery */}
            <Route path="/dev/gallery" element={<ComponentGallery />} />

            {/* Placeholder for landing page (M2) */}
            <Route path="/" element={<LandingPlaceholder />} />

            {/* Catch-all */}
            <Route path="*" element={<NotFoundPlaceholder />} />
          </Routes>
        </BrowserRouter>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

function LandingPlaceholder() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[hsl(var(--background))] gradient-mesh">
      <div className="text-center space-y-6 max-w-lg px-4">
        <div className="flex justify-center">
          <div className="h-16 w-16 rounded-2xl bg-[hsl(var(--primary))] flex items-center justify-center shadow-[var(--shadow-glow-lg)]">
            <span className="text-white font-bold text-2xl">Q</span>
          </div>
        </div>
        <h1 className="text-4xl font-bold tracking-tight">Que</h1>
        <p className="text-lg text-[hsl(var(--muted-foreground))]">
          Know your turn before you arrive.
        </p>
        <div className="flex justify-center gap-3">
          <a
            href="/dev/gallery"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-md)] bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] text-sm font-medium shadow-[var(--shadow-sm)] hover:bg-[hsl(var(--primary-hover))] transition-all duration-[var(--duration-normal)]"
          >
            Component Gallery →
          </a>
        </div>
        <p className="text-xs text-[hsl(var(--foreground-subtle))]">M1 Foundation • Full landing page in M2</p>
      </div>
    </div>
  );
}

function NotFoundPlaceholder() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[hsl(var(--background))]">
      <div className="text-center space-y-4">
        <h1 className="text-6xl font-bold text-[hsl(var(--foreground-subtle))]">404</h1>
        <p className="text-lg text-[hsl(var(--muted-foreground))]">Page not found</p>
        <a
          href="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-[var(--radius-md)] bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] text-sm font-medium hover:bg-[hsl(var(--primary-hover))] transition-all"
        >
          Go Home
        </a>
      </div>
    </div>
  );
}

export default App;
