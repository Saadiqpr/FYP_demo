"use client";

import React, { useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, Copy, ExternalLink, Printer, QrCode, X } from "lucide-react";
import { useBuildOps } from "@/context/BuildOpsContext";
import { computeRoomProgress } from "@/data/projects";
import { roomClearDimensions } from "@/lib/roomGeometry";

export function QrPassportModal() {
  const {
    qrModalRoomId,
    setQrModalRoomId,
    project,
    selectRoom,
    setActiveView,
    addLog,
    pushToast,
  } = useBuildOps();

  const [copied, setCopied] = useState(false);

  const room = useMemo(
    () => project.rooms.find((r) => r.id === qrModalRoomId),
    [project.rooms, qrModalRoomId]
  );

  if (!qrModalRoomId || !room) return null;

  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const passportUrl = `${origin}/?room=${room.id}`;
  const pct = computeRoomProgress(room);
  const dimensions = roomClearDimensions(room);
  const roomEvidence = (project.evidenceSubmissions ?? [])
    .filter((submission) => submission.roomId === room.id)
    .slice()
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const latestEvidence = roomEvidence.filter(
    (submission, index) =>
      roomEvidence.findIndex(
        (candidate) => candidate.milestoneKey === submission.milestoneKey
      ) === index
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(passportUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      pushToast("Link Ready", passportUrl, "info");
    }
  };

  const handleSimulateScan = () => {
    setQrModalRoomId(null);
    setActiveView("planner");
    selectRoom(room.id, true);
    addLog(
      "QR Scan",
      "qr",
      `Scanned QR for Room ${room.code} (${room.name}).`,
      "info"
    );
    pushToast(
      `Opened Room ${room.code}`,
      "QR link jumped directly to this room.",
      "success"
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl">
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-cyan-500/15 p-2 text-cyan-300">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Show Room QR · Room {room.code}
              </h3>
              <p className="text-xs text-slate-400">
                Print & paste on the room door for instant worker check-in
              </p>
            </div>
          </div>
          <button
            onClick={() => setQrModalRoomId(null)}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close QR Modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mx-5 mt-5 flex flex-col items-center rounded-2xl border border-slate-800 bg-white p-5 text-slate-900">
          <QRCodeSVG
            value={passportUrl}
            size={188}
            level="M"
            includeMargin={false}
          />
          <div className="mt-3 text-center">
            <div className="font-mono text-xs font-bold tracking-wider text-slate-900">
              ROOM {room.code} • {room.name.toUpperCase()}
            </div>
            <div className="text-[11px] text-slate-600">
              {project.name} • Floor {room.floor} • {pct}% Done
            </div>
          </div>
        </div>

        <div className="mx-5 mt-4 grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-slate-950 p-3 text-[11px]">
          <div>
            <div className="text-slate-500">Clear internal size</div>
            <div className="font-bold text-white">{dimensions.widthText} × {dimensions.depthText}</div>
          </div>
          <div>
            <div className="text-slate-500">Plan revision</div>
            <div className="font-bold text-white">{room.planRevisionId ?? "Initial concept"}</div>
          </div>
          <div>
            <div className="text-slate-500">Openings</div>
            <div className="font-bold text-white">
              {room.geometryMm.openings.filter((opening) => opening.type === "door").length} doors ·{" "}
              {room.geometryMm.openings.filter((opening) => opening.type === "window").length} windows
            </div>
          </div>
          <div>
            <div className="text-slate-500">Latest evidence</div>
            <div className="font-bold text-white">
              {latestEvidence.length ? latestEvidence.map((item) => item.status).join(", ") : "None"}
            </div>
          </div>
        </div>

        <div className="mx-5 mt-4 flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2">
          <code className="flex-1 truncate text-xs text-cyan-300">
            {passportUrl}
          </code>
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy
              </>
            )}
          </button>
        </div>

        <div className="mx-5 mb-5 mt-4 flex gap-2.5">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
          >
            <Printer className="h-3.5 w-3.5" />
            Print
          </button>
          <button
            onClick={handleSimulateScan}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Test QR Scan
          </button>
        </div>
      </div>
    </div>
  );
}
