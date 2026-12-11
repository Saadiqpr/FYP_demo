import { VoiceCommandDraft } from "@/types/buildops";

export const VOICE_DEMO_PRESETS: Array<{
  id: string;
  label: string;
  transcript: string;
}> = [
  {
    id: "delay-204",
    label: "3 Days Late (Room 204 Plaster)",
    transcript:
      "Floor 2 Room 204 ka plaster 3 din delay ho gaya, cement nahi aya",
  },
  {
    id: "done-201",
    label: "Work Done (Room 201 Tiles)",
    transcript: "Room 201 ki tiling complete ho gayi hai",
  },
  {
    id: "defect-204",
    label: "Crack & Seepage (Room 204)",
    transcript: "Floor 2 Room 204 mein seepage aur crack mila hai",
  },
  {
    id: "cement-delivery",
    label: "Cement Delivery",
    transcript: "50 bags cement received on site",
  },
];

export function parseUrduEnglishTranscript(
  rawTranscript: string
): VoiceCommandDraft {
  const text = rawTranscript.trim();
  const lower = text.toLowerCase();

  const roomMatch = text.match(/\b([1-6]0[1-6])\b/);
  const roomCode = roomMatch ? roomMatch[1] : "204";
  const targetRoomId = `R-${roomCode}`;
  const targetFloor = Number(roomCode[0]) || 2;

  const dayMatch = text.match(/(\d+)\s*(din|day|days)/i);
  const days = dayMatch ? Number(dayMatch[1]) : 3;
  const quantityMatch = text.match(
    /(\d+(?:\.\d+)?)\s*(50\s*kg\s*bags?|bags?|kilograms?|kg|tonnes?|tons?|bricks?)\b/i
  );
  const quantity = quantityMatch ? Number(quantityMatch[1]) : undefined;

  if (
    quantity !== undefined &&
    (lower.includes("cement") ||
      lower.includes("steel") ||
      lower.includes("sariya") ||
      lower.includes("brick") ||
      lower.includes("eent"))
  ) {
    const material = lower.includes("cement")
      ? "cement"
      : lower.includes("steel") || lower.includes("sariya")
        ? "steel"
        : "bricks";
    const unit =
      material === "cement"
        ? "50 kg bags"
        : material === "steel"
          ? "kg"
          : "bricks";
    const materialMovementType =
      /receive|received|delivery|delivered|add|aya|aayi/i.test(lower)
        ? "delivery"
        : "issued";
    const taskLabel = `${material[0].toUpperCase()}${material.slice(1)} ${materialMovementType}`;
    return {
      transcript: text,
      targetRoomId,
      targetFloor,
      action: "record_material",
      taskLabel,
      quantity,
      unit,
      material,
      materialMovementType,
      costImpactPkr: 0,
      reason: `${materialMovementType} ${quantity} ${unit} of ${material}`,
      jsonPayload: {
        intent: "RECORD_MATERIAL_MOVEMENT",
        material,
        movement: materialMovementType,
        quantity,
        unit,
      },
    };
  }

  if (
    lower.includes("damp") ||
    lower.includes("seep") ||
    lower.includes("seelan") ||
    lower.includes("crack") ||
    lower.includes("darar")
  ) {
    const reason = "Seepage & wall crack reported";
    return {
      transcript: text,
      targetRoomId,
      targetFloor,
      action: "flag_defect",
      taskLabel: "Seepage and wall crack inspection",
      costImpactPkr: 28000,
      reason,
      jsonPayload: {
        intent: "REPORT_QUALITY_DEFECT",
        room_id: targetRoomId,
        floor: targetFloor,
        defects: ["seepage", "wall_crack"],
        est_repair_pkr: 28000,
      },
    };
  }

  if (
    lower.includes("100%") ||
    lower.includes("mukammal") ||
    lower.includes("complete") ||
    lower.includes("done") ||
    lower.includes("ho gayi") ||
    lower.includes("hogayi")
  ) {
    let milestoneKey: VoiceCommandDraft["milestoneKey"] = "tiling";
    if (lower.includes("paint") || lower.includes("rang")) milestoneKey = "painting";
    else if (lower.includes("plaster")) milestoneKey = "plastering";
    else if (lower.includes("plumb") || lower.includes("pipe")) milestoneKey = "plumbing";
    else if (lower.includes("electr") || lower.includes("wire")) milestoneKey = "electrical";

    return {
      transcript: text,
      targetRoomId,
      targetFloor,
      action: "complete_milestone",
      milestoneKey,
      taskLabel: milestoneKey,
      quantity: 100,
      unit: "%",
      costImpactPkr: 0,
      reason: `${milestoneKey} work finished 100%`,
      jsonPayload: {
        intent: "MARK_WORK_DONE",
        room_id: targetRoomId,
        floor: targetFloor,
        work: milestoneKey,
        done_pct: 100,
      },
    };
  }

  const costImpactPkr = days * 8000;
  const reason = lower.includes("cement")
    ? `Plaster ${days} days late (no cement)`
    : `${days} days late`;

  return {
    transcript: text,
    targetRoomId,
    targetFloor,
    action: "report_delay",
    milestoneKey: "plastering",
    taskLabel: "Plastering delay",
    quantity: days,
    unit: "days",
    delayDays: days,
    costImpactPkr,
    reason,
    jsonPayload: {
      intent: "LOG_DELAY",
      room_id: targetRoomId,
      floor: targetFloor,
      delay_days: days,
      extra_cost_pkr: costImpactPkr,
    },
  };
}
