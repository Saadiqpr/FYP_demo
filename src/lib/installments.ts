import {
  BuildingProject,
  ContractorPaymentStage,
  InstallmentStatus,
  MilestoneKey,
} from "@/types/buildops";

export interface InstallmentAssessment {
  status: InstallmentStatus;
  reason: string;
  blockingCount: number;
  grossPkr: number;
  withheldPkr: number;
  netPayablePkr: number;
  transferredPkr: number;
}

function latestEvidence(
  project: BuildingProject,
  roomId: string,
  milestoneKey?: MilestoneKey
) {
  return (project.evidenceSubmissions ?? [])
    .filter(
      (submission) =>
        submission.roomId === roomId &&
        (!milestoneKey || submission.milestoneKey === milestoneKey)
    )
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
}

export function assessInstallment(
  project: BuildingProject,
  stage: ContractorPaymentStage
): InstallmentAssessment {
  const linkedRoomIds = stage.linkedRoomIds ?? [];
  const linkedRooms = project.rooms.filter((room) =>
    linkedRoomIds.includes(room.id)
  );
  const linkedDefects = project.defects.filter(
    (defect) => !defect.resolved && linkedRoomIds.includes(defect.roomId)
  );
  const linkedMismatches = linkedRooms.filter(
    (room) => room.photoVerified === "mismatch"
  );
  const linkedClashes = linkedRooms.filter((room) => room.hasClash);
  const blockers = linkedDefects.length + linkedMismatches.length + linkedClashes.length;
  const grossPkr = stage.approvedGrossPkr ?? stage.amountPkr;
  const withheldPkr =
    stage.retentionWithheldPkr ?? (stage.approvedAt ? Math.round(grossPkr * 0.05) : 0);
  const netPayablePkr = Math.max(0, grossPkr - withheldPkr);
  const transfers = (project.paymentTransfers ?? []).filter(
    (transfer) => transfer.stageId === stage.id
  );
  const transferredPkr = transfers.reduce(
    (sum, transfer) => sum + transfer.amountPkr,
    0
  );

  if (stage.paid || (stage.approvedAt && transferredPkr >= netPayablePkr)) {
    return {
      status: "Paid",
      reason: "Net payable fully transferred",
      blockingCount: 0,
      grossPkr,
      withheldPkr,
      netPayablePkr,
      transferredPkr,
    };
  }

  if (blockers > 0) {
    const reason = linkedDefects.length
      ? `${linkedDefects[0].title} still open in Room ${linkedDefects[0].roomId.replace("R-", "")}`
      : linkedMismatches.length
        ? `Photo needs a new review in Room ${linkedMismatches[0].code}`
        : `Trade clash still open in Room ${linkedClashes[0].code}`;
    return {
      status: "On hold",
      reason: `On hold · ${reason}`,
      blockingCount: blockers,
      grossPkr,
      withheldPkr,
      netPayablePkr,
      transferredPkr,
    };
  }

  if (stage.approvedAt) {
    return {
      status: "Approved · awaiting payment",
      reason: `${formatPkrInline(netPayablePkr - transferredPkr)} remains to transfer`,
      blockingCount: 0,
      grossPkr,
      withheldPkr,
      netPayablePkr,
      transferredPkr,
    };
  }

  if (!stage.workReady) {
    return {
      status: "Awaiting evidence",
      reason: `${stage.stageName} work is not ready for certification`,
      blockingCount: 0,
      grossPkr,
      withheldPkr,
      netPayablePkr,
      transferredPkr,
    };
  }

  if (stage.requiresPhotoCheck) {
    const requirements: Array<{
      roomId: string;
      milestoneKey?: MilestoneKey;
    }> =
      stage.requiredEvidence?.length
        ? stage.requiredEvidence
        : linkedRoomIds.map((roomId) => ({ roomId }));
    const latest = requirements.map((requirement) =>
      latestEvidence(project, requirement.roomId, requirement.milestoneKey)
    );
    const returned = latest.find(
      (submission) => submission?.status === "Returned for re-photo"
    );
    if (returned) {
      const event = returned.reviewHistory[returned.reviewHistory.length - 1];
      return {
        status: "Awaiting evidence",
        reason: event?.reason
          ? `Awaiting evidence · ${event.reason}`
          : `Awaiting a replacement photo for ${returned.milestoneLabel}`,
        blockingCount: 0,
        grossPkr,
        withheldPkr,
        netPayablePkr,
        transferredPkr,
      };
    }

    if (latest.some((submission) => submission?.status === "Awaiting review")) {
      return {
        status: "Awaiting review",
        reason: "Submitted evidence is waiting for reviewer approval",
        blockingCount: 0,
        grossPkr,
        withheldPkr,
        netPayablePkr,
        transferredPkr,
      };
    }

    const hasAcceptedEvidence =
      latest.length > 0 &&
      latest.every((submission) => submission?.status === "Evidence accepted");
    const legacyApproved =
      stage.evidenceSubmitted &&
      linkedRooms.length > 0 &&
      linkedRooms.every((room) => room.photoVerified === "verified");
    if (!hasAcceptedEvidence && !legacyApproved) {
      const legacyPending =
        stage.evidenceSubmitted &&
        linkedRooms.some((room) => room.photoVerified === "pending");
      return {
        status: legacyPending ? "Awaiting review" : "Awaiting evidence",
        reason: legacyPending
          ? "Submitted evidence is waiting for reviewer approval"
          : `Awaiting site photo evidence for ${stage.stageName}`,
        blockingCount: 0,
        grossPkr,
        withheldPkr,
        netPayablePkr,
        transferredPkr,
      };
    }
  }

  return {
    status: "Eligible for approval",
    reason: "All linked evidence and blocking checks are clear",
    blockingCount: 0,
    grossPkr,
    withheldPkr,
    netPayablePkr,
    transferredPkr,
  };
}

function formatPkrInline(amount: number): string {
  return `PKR ${Math.max(0, Math.round(amount)).toLocaleString()}`;
}
