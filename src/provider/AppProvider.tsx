"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SessionProvider } from "next-auth/react";
import { ReactNode, useEffect, useState } from "react";
import { Toaster } from "sonner";
import { AdminRealtimeProvider } from "@/components/admin/AdminRealtimeProvider";
import { detectCountryCurrency, initCurrencySync, useCurrency } from "@/lib/currency";
interface Props {
  children: ReactNode;
}

function CurrencyBootstrap({ children }: { children: ReactNode }) {
  useCurrency();
  useEffect(() => {
    initCurrencySync();
    void detectCountryCurrency();
  }, []);
  return <>{children}</>;
}

const AppProvider = ({ children }: Props) => {
  // one client for the whole app lifetime (creating it during render would reset the cache on every re-render)
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1 } } }));
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider><AdminRealtimeProvider><CurrencyBootstrap>{children}</CurrencyBootstrap></AdminRealtimeProvider></SessionProvider>

      <Toaster richColors position="top-right" />
    </QueryClientProvider>
  );
};

export default AppProvider;
