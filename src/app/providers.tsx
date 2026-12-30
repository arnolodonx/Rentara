"use client";

import { SessionProvider } from "next-auth/react";
import { Toaster } from "@/components/ui/toast";
import { OnboardingProvider } from "@/components/onboarding/onboarding-provider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <Toaster>
        <OnboardingProvider>{children}</OnboardingProvider>
      </Toaster>
    </SessionProvider>
  );
}
