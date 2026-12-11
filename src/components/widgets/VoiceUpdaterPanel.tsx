"use client";

import React, { useState } from "react";
import { CheckCircle2, Mic, MicOff, Send, Volume2 } from "lucide-react";
import { useBuildOps } from "@/context/BuildOpsContext";
import {
  parseUrduEnglishTranscript,
  VOICE_DEMO_PRESETS,
} from "@/lib/voiceParser";
import { VoiceCommandDraft } from "@/types/buildops";
import { formatPkr } from "@/lib/statusStyles";
import { UI_TEXT } from "@/lib/i18n";
import { InfoPopover } from "@/components/InfoPopover";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechCtor = new () => SpeechRecognitionInstance;

export function VoiceUpdaterPanel({ compact = false }: { compact?: boolean }) {
  const { applyVoiceCommand, isReadOnly, pushToast, lang } = useBuildOps();
  const t = UI_TEXT[lang];

  const [listening, setListening] = useState(false);
  const [customInput, setCustomInput] = useState("");
  const [draft, setDraft] = useState<VoiceCommandDraft | null>(() =>
    parseUrduEnglishTranscript(VOICE_DEMO_PRESETS[0].transcript)
  );
  const [confirmedText, setConfirmedText] = useState<string | null>(null);

  const handleSelectTranscript = (text: string) => {
    setConfirmedText(null);
    setCustomInput(text);
    setDraft(parseUrduEnglishTranscript(text));
  };

  const handleMicToggle = () => {
    if (listening) {
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechCtor;
      webkitSpeechRecognition?: SpeechCtor;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!Rec) {
      pushToast(
        "Mic Ready (Demo Mode)",
        "Loaded sample Urdu voice note below — tap Confirm.",
        "info"
      );
      handleSelectTranscript(VOICE_DEMO_PRESETS[0].transcript);
      return;
    }

    try {
      const recognition = new Rec();
      recognition.lang = "en-PK";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      setListening(true);

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || "";
        if (transcript) {
          handleSelectTranscript(transcript);
        }
        setListening(false);
      };
      recognition.onerror = () => {
        setListening(false);
        pushToast(
          "Tap Any Sample Button",
          "Browser mic blocked — tap a 1-tap Urdu sample below.",
          "warning"
        );
      };
      recognition.onend = () => setListening(false);
      recognition.start();
    } catch {
      setListening(false);
      handleSelectTranscript(VOICE_DEMO_PRESETS[0].transcript);
    }
  };

  const handleConfirm = () => {
    if (!draft) return;
    applyVoiceCommand(draft);
    setConfirmedText(draft.transcript);
  };

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-white sm:text-base">
            {lang === "ur" ? "Urdu / English Awaz Update" : "Speak Update (Urdu / English)"}
          </h3>
          <p className="text-xs text-slate-400">
            Tap the big blue mic or tap a sample Urdu recording
          </p>
        </div>
        <InfoPopover
          title="Voice Parsing Details"
          details="Uses Web Speech API (en-PK) with Roman-Urdu intent extraction and human-in-the-loop confirmation before pushing live."
        />
      </div>

      {/* Big Round Blue Microphone Button */}
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-slate-800 bg-slate-950/70 py-4">
        <button
          onClick={handleMicToggle}
          className={`flex h-20 w-20 items-center justify-center rounded-full shadow-xl transition active:scale-95 ${
            listening
              ? "animate-pulse bg-rose-500 text-white shadow-rose-950/50"
              : "bg-sky-500 text-slate-950 shadow-sky-950/50 hover:bg-sky-400"
          }`}
          aria-label="Speak Update"
        >
          {listening ? <MicOff className="h-9 w-9" /> : <Mic className="h-9 w-9" />}
        </button>
        <span className="text-xs font-extrabold text-sky-300">
          {listening ? "Listening... Speak Now" : "Tap to Speak (Urdu / English)"}
        </span>
      </div>

      {/* 3 Big 1-Tap Urdu Sample Buttons */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          1-Tap Site Update Samples
        </div>
        <div className="grid grid-cols-1 gap-2">
          {VOICE_DEMO_PRESETS.map((preset) => {
            const active = draft?.transcript === preset.transcript;
            return (
              <button
                key={preset.id}
                onClick={() => handleSelectTranscript(preset.transcript)}
                className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition ${
                  active
                    ? "border-sky-500/70 bg-sky-500/15 text-sky-100"
                    : "border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700"
                }`}
              >
                <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-sky-300">
                    {preset.label}
                  </div>
                  <div className="text-xs italic text-slate-200">
                    &ldquo;{preset.transcript}&rdquo;
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {!compact && (
        <div className="flex gap-2">
          <input
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Or type Roman Urdu note..."
            className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
          />
          <button
            onClick={() => customInput.trim() && handleSelectTranscript(customInput)}
            className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700"
          >
            Read
          </button>
        </div>
      )}

      {/* Plain Impact Preview + Confirm Button */}
      {draft && (
        <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/85 p-4">
          <div className="text-xs text-slate-300">
            <span className="font-bold text-slate-400">Heard: </span>
            <span className="italic text-white">&ldquo;{draft.transcript}&rdquo;</span>
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            <label className="text-[10px] font-bold text-slate-400">
              Task
              <input
                value={draft.taskLabel}
                onChange={(event) => {
                  setConfirmedText(null);
                  setDraft({ ...draft, taskLabel: event.target.value });
                }}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white"
              />
            </label>
            <label className="text-[10px] font-bold text-slate-400">
              Quantity
              <input
                type="number"
                min={0}
                value={draft.quantity ?? ""}
                onChange={(event) => {
                  setConfirmedText(null);
                  const quantity = event.target.value === "" ? undefined : Number(event.target.value);
                  setDraft({ ...draft, quantity });
                }}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white"
              />
            </label>
            <label className="text-[10px] font-bold text-slate-400">
              Unit
              <input
                value={draft.unit ?? ""}
                onChange={(event) => {
                  setConfirmedText(null);
                  setDraft({ ...draft, unit: event.target.value });
                }}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs font-extrabold text-amber-200">
            <span>
              {draft.action === "record_material"
                ? `${draft.materialMovementType} · ${draft.material}`
                : `Room ${draft.targetRoomId.replace("R-", "")}: ${draft.taskLabel}`}
            </span>
            <span className="font-mono">
              {draft.costImpactPkr > 0
                ? `+${formatPkr(draft.costImpactPkr)}`
                : "PKR 0"}
            </span>
          </div>

          <button
            onClick={handleConfirm}
            disabled={isReadOnly}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {confirmedText === draft.transcript ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Updated Live in 2D, 3D & Home!
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                {t.confirmUpdateLive}
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
