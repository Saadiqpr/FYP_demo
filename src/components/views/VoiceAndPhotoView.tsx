"use client";

import React from "react";
import { VoiceUpdaterPanel } from "@/components/widgets/VoiceUpdaterPanel";
import { PhotoLieDetectorPanel } from "@/components/widgets/PhotoLieDetectorPanel";

export function VoiceAndPhotoView() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
          Speak Update &amp; Photo Check
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Update rooms with Urdu voice notes &amp; catch fake contractor bills with photos
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <VoiceUpdaterPanel />
        <PhotoLieDetectorPanel />
      </div>
    </div>
  );
}
