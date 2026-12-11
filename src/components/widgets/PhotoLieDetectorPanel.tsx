"use client";

import React, { useMemo, useState } from "react";
import { Camera, CheckCircle2, ImagePlus, Upload } from "lucide-react";
import { useBuildOps } from "@/context/BuildOpsContext";
import { MilestoneKey } from "@/types/buildops";

export function PhotoLieDetectorPanel({ compact = false }: { compact?: boolean }) {
  const {
    project,
    persona,
    isReadOnly,
    submitEvidence,
    reviewEvidence,
    pushToast,
  } = useBuildOps();
  const [roomId, setRoomId] = useState(project.rooms[0]?.id ?? "");
  const [milestoneKey, setMilestoneKey] = useState<MilestoneKey>("tiling");
  const [rephotoReason, setRephotoReason] = useState("");

  const selectedRoom = project.rooms.find((room) => room.id === roomId);
  const milestoneOptions = selectedRoom?.milestones ?? [];
  const evidence = useMemo(
    () =>
      (project.evidenceSubmissions ?? [])
        .slice()
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
    [project.evidenceSubmissions]
  );
  const canReview = persona === "pm" || persona === "auditor";

  const handleUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      pushToast("Photo not submitted", "Choose an image file.", "warning");
      input.value = "";
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      pushToast("Photo not submitted", "Choose an image smaller than 8 MB.", "warning");
      input.value = "";
      return;
    }
    if (!selectedRoom || !selectedRoom.milestones.some((milestone) => milestone.key === milestoneKey)) {
      pushToast("Photo not submitted", "Choose a valid room and task.", "warning");
      input.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => {
      pushToast("Photo not submitted", "The selected image could not be read.", "warning");
      input.value = "";
    };
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        pushToast("Photo not submitted", "The selected image could not be read.", "warning");
        input.value = "";
        return;
      }
      const saved = submitEvidence({
        roomId: selectedRoom.id,
        milestoneKey,
        fileName: file.name,
        previewDataUrl: reader.result,
      });
      if (saved) input.value = "";
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-white sm:text-base">
            Site evidence submission & review
          </h3>
          <p className="text-xs text-slate-400">
            Photos are submitted for human review; no automated image verdict is claimed.
          </p>
        </div>
        <div className="rounded-xl bg-sky-500/15 p-2 text-sky-300">
          <Camera className="h-4 w-4" />
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <label className="text-[11px] font-bold text-slate-400">
          Room
          <select
            value={roomId}
            onChange={(event) => {
              const nextRoomId = event.target.value;
              setRoomId(nextRoomId);
              const nextRoom = project.rooms.find((room) => room.id === nextRoomId);
              setMilestoneKey(nextRoom?.milestones[0]?.key ?? "tiling");
            }}
            disabled={isReadOnly}
            className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
          >
            {project.rooms.map((room) => (
              <option key={room.id} value={room.id}>
                Floor {room.floor} · Room {room.code} · {room.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-[11px] font-bold text-slate-400">
          Task
          <select
            value={milestoneKey}
            onChange={(event) => setMilestoneKey(event.target.value as MilestoneKey)}
            disabled={isReadOnly || milestoneOptions.length === 0}
            className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
          >
            {milestoneOptions.map((milestone) => (
              <option key={milestone.key} value={milestone.key}>
                {milestone.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {!compact && (
        <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-4 text-center">
          <ImagePlus className="mx-auto h-6 w-6 text-sky-300" />
          <div className="mt-1 text-xs font-bold text-white">Attach a site photo</div>
          <p className="mt-1 text-[10px] text-slate-500">
            Image only · maximum 8 MB · stored in this in-memory prototype session
          </p>
        </div>
      )}

      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-2.5 text-xs font-bold text-sky-200 transition hover:bg-sky-500/20">
        <Upload className="h-4 w-4" />
        Submit photo for review
        <input
          type="file"
          accept="image/*"
          onChange={handleUpload}
          disabled={isReadOnly || !selectedRoom}
          className="hidden"
        />
      </label>

      <section className="space-y-2">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Evidence history
        </div>
        {evidence.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-500">
            No evidence submitted yet.
          </div>
        ) : (
          evidence.map((submission) => (
            <article key={submission.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-white">
                    Room {submission.roomId.replace("R-", "")} · {submission.milestoneLabel}
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-500">
                    {submission.fileName} · {new Date(submission.submittedAt).toLocaleString()}
                    {submission.planRevisionId ? ` · ${submission.planRevisionId}` : ""}
                  </div>
                </div>
                <span className="rounded-full bg-slate-800 px-2.5 py-1 text-[10px] font-bold text-slate-200">
                  {submission.status}
                </span>
              </div>
              {submission.previewDataUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={submission.previewDataUrl}
                  alt={`Submitted evidence for ${submission.milestoneLabel}`}
                  className="mt-2 h-28 w-full rounded-lg object-cover"
                />
              )}
              {submission.reviewHistory.map((review, index) => (
                <p key={`${submission.id}-${index}`} className="mt-1 text-[10px] text-slate-400">
                  {review.actor} · {review.action === "accept" ? "Accepted" : "Requested new photo"}
                  {review.reason ? ` · ${review.reason}` : ""}
                </p>
              ))}
              {canReview && submission.status === "Awaiting review" && (
                <div className="mt-2 space-y-2">
                  <input
                    value={rephotoReason}
                    onChange={(event) => setRephotoReason(event.target.value)}
                    placeholder="Reason if a new photo is needed"
                    aria-label="Reason for requesting a new photo"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-[11px] text-white"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => reviewEvidence(submission.id, "accept")}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-slate-950"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Accept evidence
                    </button>
                    <button
                      onClick={() => {
                        reviewEvidence(submission.id, "request_rephoto", rephotoReason);
                        setRephotoReason("");
                      }}
                      className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-[11px] font-bold text-amber-200"
                    >
                      Request new photo
                    </button>
                  </div>
                </div>
              )}
            </article>
          ))
        )}
      </section>
    </div>
  );
}
