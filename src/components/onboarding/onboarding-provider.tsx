"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSession } from "next-auth/react";
import { usePathname, useRouter } from "next/navigation";
import { getOnboardingSteps } from "@/lib/onboarding";
import { OnboardingTour } from "@/components/onboarding/onboarding-tour";

interface OnboardingContextValue {
  isOpen: boolean;
  hasCompleted: boolean | null;
  openOnboarding: () => void;
}

const OnboardingContext = createContext<OnboardingContextValue>({
  isOpen: false,
  hasCompleted: null,
  openOnboarding: () => {},
});

export function useOnboarding() {
  return useContext(OnboardingContext);
}

const DASHBOARD_TOUR_PREFIXES = [
  "/dashboard",
  "/my-products",
  "/owner-bookings",
  "/earnings",
  "/my-rentals",
  "/nearby",
  "/messages",
  "/notifications",
  "/profile",
  "/admin",
];

export function OnboardingProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [hasCompleted, setHasCompleted] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);

  const autoCheckedUserRef = useRef<string | null>(null);
  const pendingNavigateOpenRef = useRef(false);

  const user = session?.user;
  const userId = user?.id ?? null;

  const steps = useMemo(
    () =>
      getOnboardingSteps({
        role: user?.role,
        status: user?.status,
        name: user?.name,
      }),
    [user?.role, user?.status, user?.name]
  );

  // Reset tracking when signed out
  useEffect(() => {
    if (status === "unauthenticated") {
      autoCheckedUserRef.current = null;
      pendingNavigateOpenRef.current = false;
      setHasCompleted(null);
      setIsOpen(false);
      setCurrentStepIndex(0);
    }
  }, [status]);

  // Open pending tour once /dashboard route becomes active
  useEffect(() => {
    if (pendingNavigateOpenRef.current && pathname === "/dashboard") {
      pendingNavigateOpenRef.current = false;
      setCurrentStepIndex(0);
      const timer = window.setTimeout(() => setIsOpen(true), 220);
      return () => window.clearTimeout(timer);
    }
  }, [pathname]);

  // Automatically check onboarding completion on first login
  useEffect(() => {
    if (status !== "authenticated" || !userId) return;
    const isDashboardArea = DASHBOARD_TOUR_PREFIXES.some((prefix) =>
      pathname.startsWith(prefix)
    );
    if (!isDashboardArea) return;
    if (autoCheckedUserRef.current === userId) return;

    let cancelled = false;
    let openTimer: number | undefined;

    async function checkOnboardingStatus() {
      try {
        const res = await fetch("/api/v1/me/onboarding");
        if (!res.ok || cancelled) return;
        const json = await res.json();
        if (cancelled || !json?.data) return;

        autoCheckedUserRef.current = userId;
        const completed = Boolean(json.data.hasCompletedOnboarding);
        setHasCompleted(completed);

        if (!completed) {
          openTimer = window.setTimeout(() => {
            if (!cancelled) {
              setCurrentStepIndex(0);
              setIsOpen(true);
            }
          }, 250);
        }
      } catch {
        // Silent fallback when onboarding status endpoint is unavailable
      }
    }

    checkOnboardingStatus();
    return () => {
      cancelled = true;
      if (openTimer !== undefined) window.clearTimeout(openTimer);
    };
  }, [status, userId, pathname]);

  const persistCompletion = useCallback(async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/v1/me/onboarding", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: true }),
      });
      if (res.ok) {
        setHasCompleted(true);
      }
    } catch {
      // Allow UI to close even on transient network errors
    } finally {
      setSaving(false);
      setIsOpen(false);
      setCurrentStepIndex(0);
    }
  }, []);

  const openOnboarding = useCallback(() => {
    if (pathname === "/dashboard") {
      setCurrentStepIndex(0);
      setIsOpen(true);
      return;
    }

    pendingNavigateOpenRef.current = true;
    router.push("/dashboard");
  }, [pathname, router]);

  const contextValue = useMemo(
    () => ({
      isOpen,
      hasCompleted,
      openOnboarding,
    }),
    [isOpen, hasCompleted, openOnboarding]
  );

  return (
    <OnboardingContext.Provider value={contextValue}>
      {children}
      <OnboardingTour
        open={isOpen}
        steps={steps}
        currentStepIndex={currentStepIndex}
        saving={saving}
        onStepChange={(idx) => {
          const bounded = Math.max(0, Math.min(steps.length - 1, idx));
          setCurrentStepIndex(bounded);
        }}
        onSkip={persistCompletion}
        onComplete={persistCompletion}
      />
    </OnboardingContext.Provider>
  );
}
