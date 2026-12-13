"use client";

import { useState } from "react";
import { Compass } from "lucide-react";
import { cn } from "@/lib/utils";
import { UserAvatar } from "@/components/ui/user-avatar";

export interface NearbyRadarUser {
  id: string;
  name: string;
  avatarUrl: string | null;
  distanceKm: number;
  distanceLabel: string;
  bearingDeg: number;
  universityName: string | null;
}

interface NearbyRadarProps {
  users: NearbyRadarUser[];
  selectedUserId: string | null;
  onSelectUser: (id: string) => void;
}

export function NearbyRadar({
  users,
  selectedUserId,
  onSelectUser,
}: NearbyRadarProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const maxDist = Math.max(...users.map((u) => u.distanceKm), 1);
  const activeId = hoveredId ?? selectedUserId;
  const activeUser = users.find((u) => u.id === activeId) ?? null;

  return (
    <div className="card p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Compass className="h-5 w-5 text-brand-600" />
          <h2 className="text-h4 text-text-primary">Radar Jarak</h2>
        </div>
        <span className="text-xs text-text-secondary">
          {users.length} pengguna terdeteksi
        </span>
      </div>

      {/* Concentric proximity radar */}
      <div className="relative mx-auto w-full max-w-[280px] aspect-square my-2">
        <div className="absolute inset-0 rounded-full border border-brand-200 bg-brand-50/40" />
        <div className="absolute inset-[18%] rounded-full border border-dashed border-brand-200 bg-white/40" />
        <div className="absolute inset-[36%] rounded-full border border-dashed border-brand-300/70 bg-brand-50/50" />

        {/* Crosshairs */}
        <div className="absolute inset-y-0 left-1/2 w-px bg-brand-200/50" />
        <div className="absolute inset-x-0 top-1/2 h-px bg-brand-200/50" />

        {/* Cardinal labels */}
        <span className="absolute top-1.5 left-1/2 -translate-x-1/2 text-[10px] font-semibold text-brand-700/70">
          U
        </span>
        <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[10px] font-semibold text-brand-700/70">
          S
        </span>
        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-brand-700/70">
          T
        </span>
        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-brand-700/70">
          B
        </span>

        {/* Center user pin ("Saya") */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center">
          <div className="w-4 h-4 rounded-full bg-brand-600 ring-4 ring-brand-200 shadow-sm" />
          <span className="mt-1 px-1.5 py-0.5 rounded bg-brand-700 text-white text-[10px] font-semibold">
            Saya
          </span>
        </div>

        {/* Nearby user pins */}
        {users.slice(0, 12).map((u) => {
          const normalizedRatio =
            maxDist > 0 ? Math.min(1, Math.max(0.18, u.distanceKm / maxDist)) : 0.5;
          const radiusPercent = normalizedRatio * 42; // keep pins inside circle border
          const rad = ((u.bearingDeg - 90) * Math.PI) / 180;
          const left = 50 + radiusPercent * Math.cos(rad);
          const top = 50 + radiusPercent * Math.sin(rad);
          const isSelected = activeId === u.id;

          return (
            <button
              key={u.id}
              type="button"
              onMouseEnter={() => setHoveredId(u.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => onSelectUser(u.id)}
              style={{ left: `${left}%`, top: `${top}%` }}
              className={cn(
                "absolute -translate-x-1/2 -translate-y-1/2 z-20 rounded-full transition-transform focus:outline-none",
                isSelected ? "scale-125 z-30" : "hover:scale-110"
              )}
              title={`${u.name} (${u.distanceLabel})`}
              aria-label={`${u.name}, jarak ${u.distanceLabel}`}
            >
              <UserAvatar
                src={u.avatarUrl}
                name={u.name}
                size="sm"
                className={cn(
                  "ring-2 shadow-sm",
                  isSelected ? "ring-brand-600" : "ring-white"
                )}
              />
            </button>
          );
        })}
      </div>

      {/* Active pin details */}
      <div className="mt-2 rounded-lg bg-brand-50/70 border border-brand-100 px-3 py-2 text-xs min-h-[38px] flex items-center justify-between gap-2">
        {activeUser ? (
          <>
            <span className="font-semibold text-brand-900 truncate">
              {activeUser.name}
              {activeUser.universityName ? ` · ${activeUser.universityName}` : ""}
            </span>
            <span className="font-semibold text-brand-700 shrink-0">
              {activeUser.distanceLabel}
            </span>
          </>
        ) : (
          <span className="text-text-secondary">
            Ketuk atau arahkan kursor ke titik pengguna pada radar untuk melihat jarak.
          </span>
        )}
      </div>
    </div>
  );
}
