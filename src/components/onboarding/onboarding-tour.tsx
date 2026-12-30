"use client";

import { useEffect, useState, useCallback } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  LayoutDashboard,
  Package,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  computeTourCardPosition,
  formatOnboardingProgress,
  type OnboardingStep,
  type OnboardingStepId,
  type RectBox,
} from "@/lib/onboarding";

interface OnboardingTourProps {
  open: boolean;
  steps: OnboardingStep[];
  currentStepIndex: number;
  saving?: boolean;
  onStepChange: (nextIndex: number) => void;
  onSkip: () => void;
  onComplete: () => void;
}

const STEP_ICONS: Record<OnboardingStepId, typeof Sparkles> = {
  welcome: Sparkles,
  dashboard: LayoutDashboard,
  "my-products": Package,
  "orders-rentals": CalendarCheck,
  complete: CheckCircle2,
};

function findVisibleTargetRect(selectors: string[]): {
  element: HTMLElement;
  rect: RectBox;
} | null {
  if (typeof window === "undefined" || selectors.length === 0) return null;

  for (const selector of selectors) {
    const el = document.querySelector(selector);
    if (!(el instanceof HTMLElement)) continue;
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") continue;
    const box = el.getBoundingClientRect();
    if (box.width > 0 && box.height > 0) {
      return {
        element: el,
        rect: {
          top: box.top,
          left: box.left,
          width: box.width,
          height: box.height,
        },
      };
    }
  }
  return null;
}

export function OnboardingTour({
  open,
  steps,
  currentStepIndex,
  saving = false,
  onStepChange,
  onSkip,
  onComplete,
}: OnboardingTourProps) {
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);
  const [viewport, setViewport] = useState({ width: 1280, height: 800 });

  const step = steps[currentStepIndex];

  const measureTarget = useCallback(() => {
    if (!open || !step) {
      setTargetRect(null);
      return;
    }

    setViewport({
      width: window.innerWidth,
      height: window.innerHeight,
    });

    const found = findVisibleTargetRect(step.targetSelectors);
    setTargetRect(found ? found.rect : null);
  }, [open, step]);

  // Measure target when step changes and keep synchronized on resize/scroll
  useEffect(() => {
    if (!open || !step) {
      setTargetRect(null);
      return;
    }

    const found = findVisibleTargetRect(step.targetSelectors);
    if (found) {
      found.element.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    const initialTimer = window.setTimeout(measureTarget, 80);
    const settleTimer = window.setTimeout(measureTarget, 320);

    window.addEventListener("resize", measureTarget);
    window.addEventListener("scroll", measureTarget, true);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearTimeout(settleTimer);
      window.removeEventListener("resize", measureTarget);
      window.removeEventListener("scroll", measureTarget, true);
    };
  }, [open, step, measureTarget]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onSkip();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onSkip]);

  if (!open || !step) return null;

  const totalSteps = steps.length;
  const isFirst = currentStepIndex === 0;
  const isLast = currentStepIndex === totalSteps - 1;
  const progressText = formatOnboardingProgress(currentStepIndex, totalSteps);
  const StepIcon = STEP_ICONS[step.id];

  const placement = computeTourCardPosition({
    targetRect,
    viewportWidth: viewport.width,
    viewportHeight: viewport.height,
  });

  const spotlightPad = 8;

  return (
    <div
      className="fixed inset-0 z-[70]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-tour-title"
    >
      {/* Dimmed overlay / spotlight */}
      {targetRect ? (
        <>
          <div
            className="fixed inset-0 z-[70] bg-transparent"
            onClick={onSkip}
            aria-hidden="true"
          />
          <div
            aria-hidden="true"
            style={{
              top: `${Math.max(4, targetRect.top - spotlightPad)}px`,
              left: `${Math.max(4, targetRect.left - spotlightPad)}px`,
              width: `${targetRect.width + spotlightPad * 2}px`,
              height: `${targetRect.height + spotlightPad * 2}px`,
              boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.58)",
            }}
            className="pointer-events-none fixed z-[71] rounded-xl ring-2 ring-brand-400 bg-transparent transition-all duration-300 ease-out"
          />
        </>
      ) : (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-[1px] transition-opacity duration-300"
          onClick={onSkip}
          aria-hidden="true"
        />
      )}

      {/* Card wrapper (centered or anchored near spotlighted element) */}
      <div
        className={cn(
          "z-[72] pointer-events-none",
          placement.centered
            ? "fixed inset-0 flex items-center justify-center p-4"
            : "fixed"
        )}
        style={
          placement.centered
            ? undefined
            : {
                top: `${placement.top}px`,
                left: `${placement.left}px`,
                width: `${placement.width}px`,
              }
        }
      >
        <div
          onClick={(e) => e.stopPropagation()}
          style={placement.centered ? { maxWidth: `${placement.width}px` } : undefined}
          className="pointer-events-auto w-full bg-white rounded-2xl border border-brand-100 shadow-modal p-5 sm:p-6 space-y-4 transition-all duration-300 animate-fade-in max-h-[calc(100vh-2rem)] overflow-y-auto"
        >
          {/* Header: Step badge, progress pill & close */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100 flex items-center justify-center shrink-0">
                <StepIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-full">
                    {step.badge}
                  </span>
                  <span
                    className="text-xs font-semibold text-text-secondary bg-surface-secondary px-2 py-0.5 rounded-full"
                    aria-label={`Langkah ${progressText}`}
                  >
                    {progressText}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onSkip}
              aria-label="Lewati panduan"
              className="p-1.5 rounded-lg text-text-tertiary hover:text-text-primary hover:bg-surface-secondary transition-colors shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Segmented progress bar */}
          <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
            {steps.map((s, idx) => (
              <div
                key={s.id}
                className={cn(
                  "h-1.5 rounded-full transition-colors duration-300",
                  idx <= currentStepIndex ? "bg-brand-600" : "bg-brand-100"
                )}
              />
            ))}
          </div>

          {/* Title & Description */}
          <div className="space-y-2">
            <h2
              id="onboarding-tour-title"
              className="text-h4 text-text-primary leading-snug"
            >
              {step.title}
            </h2>
            <p className="text-sm text-text-secondary leading-relaxed">
              {step.description}
            </p>
          </div>

          {/* Structured Highlights */}
          {step.highlights.length > 0 && (
            <ul className="space-y-2 rounded-xl bg-surface-secondary/70 border border-border/80 p-3.5">
              {step.highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-xs sm:text-[13px] text-text-primary leading-relaxed"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-600 mt-1.5 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}

          {step.note && (
            <p className="text-xs text-brand-700 bg-brand-50/70 border border-brand-100 rounded-lg px-3 py-2">
              {step.note}
            </p>
          )}

          {/* Footer Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
            <div>
              {!isLast && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={onSkip}
                  disabled={saving}
                >
                  Lewati
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 ml-auto">
              {!isFirst && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => onStepChange(currentStepIndex - 1)}
                  disabled={saving}
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Kembali
                </Button>
              )}

              {isFirst && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => onStepChange(1)}
                  disabled={saving}
                >
                  Mulai Panduan
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              )}

              {!isFirst && !isLast && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => onStepChange(currentStepIndex + 1)}
                  disabled={saving}
                >
                  Lanjutkan
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              )}

              {isLast && (
                <>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={onComplete}
                    disabled={saving}
                  >
                    Selesai
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={onComplete}
                    loading={saving}
                  >
                    Mulai Menggunakan Rentara
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
