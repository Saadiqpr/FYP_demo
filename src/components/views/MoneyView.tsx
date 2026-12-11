"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Calculator,
  Coins,
  Lock,
  Package,
  Plus,
  Users,
} from "lucide-react";
import { useBuildOps } from "@/context/BuildOpsContext";
import { formatCroreLakh, formatPkr } from "@/lib/statusStyles";
import { assessInstallment } from "@/lib/installments";

const MATERIAL_UNITS = {
  cement: "50 kg bags",
  steel: "kg",
  bricks: "bricks",
} as const;

function statusStyle(status: string) {
  if (status === "Paid" || status === "Eligible for approval") {
    return "bg-emerald-500/15 text-emerald-300";
  }
  if (status === "On hold") return "bg-rose-500/15 text-rose-300";
  if (status === "Approved · awaiting payment") {
    return "bg-sky-500/15 text-sky-300";
  }
  return "bg-amber-500/15 text-amber-300";
}

export function MoneyView() {
  const {
    project,
    lang,
    persona,
    isReadOnly,
    budgetEstimatePkr,
    actualSpendRecorded,
    actualSpendToDatePkr,
    projectedFinalCostPkr,
    recordMaterialMovement,
    updateMaterialRate,
    adjustWorkersToday,
    approveInstallment,
    recordPaymentTransfer,
    releaseRetention,
    recordApprovedVariation,
  } = useBuildOps();
  const [transferAmounts, setTransferAmounts] = useState<Record<string, string>>({});
  const [transferReferences, setTransferReferences] = useState<Record<string, string>>({});
  const [retentionReference, setRetentionReference] = useState("");
  const [variationDescription, setVariationDescription] = useState("");
  const [variationAmount, setVariationAmount] = useState("");
  const [variationReference, setVariationReference] = useState("");

  const { greyTotalPkr, turnkeyTotalPkr } = useMemo(() => {
    const greyKeys = new Set(["cement", "steel", "bricks", "sand", "crush"]);
    const greyMatSum = project.materialEstimates
      .filter((material) => greyKeys.has(material.key))
      .reduce((sum, material) => sum + material.quantity * material.unitRatePkr, 0);
    const finishMatSum = project.materialEstimates
      .filter((material) => !greyKeys.has(material.key))
      .reduce((sum, material) => sum + material.quantity * material.unitRatePkr, 0);
    const grey = Math.round(greyMatSum * 1.18);
    return { greyTotalPkr: grey, turnkeyTotalPkr: Math.round(grey * 1.72 + finishMatSum) };
  }, [project.materialEstimates]);

  const recordedTransfers = project.paymentTransfers ?? [];
  const cashRecordedPkr = recordedTransfers.reduce(
    (sum, transfer) => sum + transfer.amountPkr,
    0
  );
  const openingPaidStages = project.paymentStages.filter(
    (stage) => stage.paid && !stage.approvedAt && !recordedTransfers.some(
      (transfer) => transfer.stageId === stage.id
    )
  );
  const materialStock = {
    cement: project.siteStore.cementBagsLeft,
    steel: project.siteStore.steelTonnesLeft * 1000,
    bricks: project.siteStore.bricksLeft,
  };
  const lowCement =
    project.siteStore.cementBagsLeft < project.siteStore.cementLowThreshold;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {lang === "ur" ? "Paisay, Godam aur Thekedar Payments" : "Money, Materials & Payment Ledger"}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Estimates, actual spend, approved variations, transfers, retention, and dated stock movements are shown separately.
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-2 text-right">
          <div className="text-[10px] font-bold uppercase text-slate-400">Project budget</div>
          <div className="text-base font-extrabold text-emerald-300">
            {formatCroreLakh(project.totalBudgetPkr)}
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Budget estimate" value={formatCroreLakh(budgetEstimatePkr)} />
        <MetricCard
          label="Actual spend to date"
          value={actualSpendRecorded ? formatCroreLakh(actualSpendToDatePkr) : "No actuals recorded"}
          detail="Reported site spend, not contractor transfers"
        />
        <MetricCard
          label="Forecast final cost"
          value={formatCroreLakh(projectedFinalCostPkr)}
          detail={
            actualSpendRecorded
              ? "Actual spend + remaining estimate + approved variations and current exposure"
              : "Estimate shown because no actual spending is recorded"
          }
        />
        <MetricCard
          label="Cash paid (recorded transfers)"
          value={formatCroreLakh(cashRecordedPkr)}
          detail="Opening paid-stage records are listed separately where transfer references are unavailable"
        />
      </div>

      {openingPaidStages.length > 0 && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <p>
            {openingPaidStages.length} legacy paid stage record(s) have no transfer reference. They are not included in recorded cash paid.
          </p>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-12">
        <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/90 p-5 xl:col-span-6">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-extrabold text-white">Site stock & material movements</h3>
            {lowCement && (
              <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                Low cement · {project.siteStore.cementBagsLeft} bags
              </span>
            )}
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            {(["cement", "steel", "bricks"] as const).map((material) => (
              <div key={material} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                <div className="text-xs font-bold capitalize text-slate-300">{material} stock</div>
                <div className="mt-1 font-mono text-lg font-extrabold text-amber-300">
                  {materialStock[material].toLocaleString()} {MATERIAL_UNITS[material]}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button
                    onClick={() =>
                      recordMaterialMovement({
                        material,
                        type: "delivery",
                        quantity: material === "cement" ? 50 : material === "steel" ? 1000 : 1000,
                        unit: MATERIAL_UNITS[material],
                        note: "Site delivery",
                      })
                    }
                    disabled={isReadOnly}
                    className="rounded-md bg-emerald-500/15 px-2 py-1 text-[10px] font-bold text-emerald-300 disabled:opacity-50"
                  >
                    Receive
                  </button>
                  <button
                    onClick={() =>
                      recordMaterialMovement({
                        material,
                        type: "issued",
                        quantity: material === "cement" ? 5 : material === "steel" ? 100 : 1000,
                        unit: MATERIAL_UNITS[material],
                        note: "Issued to site work",
                      })
                    }
                    disabled={isReadOnly}
                    className="rounded-md bg-sky-500/15 px-2 py-1 text-[10px] font-bold text-sky-300 disabled:opacity-50"
                  >
                    Issue
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-sky-400" />
              <div>
                <div className="text-xs font-bold text-slate-200">Workers on site today</div>
                <div className="text-[10px] text-slate-500">Attendance count</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => adjustWorkersToday(-1)}
                disabled={isReadOnly}
                aria-label="Decrease workers today"
                className="rounded-lg bg-slate-800 p-2 text-white disabled:opacity-50"
              >
                −
              </button>
              <span className="w-8 text-center font-mono font-bold text-sky-300">
                {project.siteStore.workersToday}
              </span>
              <button
                onClick={() => adjustWorkersToday(1)}
                disabled={isReadOnly}
                aria-label="Increase workers today"
                className="rounded-lg bg-sky-500 p-2 text-slate-950 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <LedgerTable
            title="Recent stock movements"
            headers={["When", "Movement", "Reference"]}
            rows={(project.materialMovements ?? [])
              .slice()
              .reverse()
              .slice(0, 8)
              .map((movement) => [
                new Date(movement.occurredAt).toLocaleString(),
                `${movement.type} ${Math.abs(movement.quantity).toLocaleString()} ${movement.unit} ${movement.material}`,
                movement.note ?? "—",
              ])}
            empty="No dated movements yet. Use Receive or Issue to create the first ledger entry."
          />
        </section>

        <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/90 p-5 xl:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-emerald-400" />
              <h3 className="text-sm font-extrabold text-white">Installment approval & transfer ledger</h3>
            </div>
            <span className="text-[11px] text-slate-400">
              Retention held: {formatPkr(project.retentionHoldPkr)}
            </span>
          </div>

          <div className="space-y-2.5">
            {project.paymentStages.map((stage) => {
              const assessment = assessInstallment(project, stage);
              const stageTransfers = recordedTransfers.filter(
                (transfer) => transfer.stageId === stage.id
              );
              const outstanding = Math.max(
                0,
                assessment.netPayablePkr - assessment.transferredPkr
              );
              return (
                <div key={stage.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="font-extrabold text-white">{stage.stageName}</div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        Gross {formatPkr(assessment.grossPkr)} · Retention {formatPkr(assessment.withheldPkr)} · Net {formatPkr(assessment.netPayablePkr)}
                      </div>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${statusStyle(assessment.status)}`}>
                      {assessment.status}
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-400">{assessment.reason}</p>

                  {assessment.status === "Eligible for approval" && (
                    <button
                      onClick={() => approveInstallment(stage.id)}
                      disabled={persona !== "pm"}
                      className="mt-3 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-extrabold text-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Approve gross installment
                    </button>
                  )}

                  {assessment.status === "Approved · awaiting payment" && (
                    <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
                      <input
                        type="number"
                        min={1}
                        max={outstanding}
                        value={transferAmounts[stage.id] ?? String(outstanding)}
                        onChange={(event) =>
                          setTransferAmounts((values) => ({
                            ...values,
                            [stage.id]: event.target.value,
                          }))
                        }
                        aria-label={`${stage.stageName} transfer amount`}
                        placeholder="Amount PKR"
                        className="min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 font-mono text-xs text-white"
                      />
                      <input
                        value={transferReferences[stage.id] ?? ""}
                        onChange={(event) =>
                          setTransferReferences((values) => ({
                            ...values,
                            [stage.id]: event.target.value,
                          }))
                        }
                        aria-label={`${stage.stageName} bank reference`}
                        placeholder="Bank / transaction reference"
                        className="min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white"
                      />
                      <button
                        onClick={() => {
                          const saved = recordPaymentTransfer(
                            stage.id,
                            Number(transferAmounts[stage.id] ?? outstanding),
                            transferReferences[stage.id] ?? ""
                          );
                          if (saved) {
                            setTransferReferences((values) => ({
                              ...values,
                              [stage.id]: "",
                            }));
                          }
                        }}
                        disabled={persona !== "pm"}
                        className="rounded-lg bg-sky-500 px-3 py-2 text-xs font-extrabold text-slate-950 disabled:opacity-50"
                      >
                        Record transfer
                      </button>
                    </div>
                  )}

                  {stageTransfers.length > 0 && (
                    <div className="mt-2 space-y-1 border-t border-slate-800 pt-2">
                      {stageTransfers.map((transfer) => (
                        <div key={transfer.id} className="flex flex-wrap justify-between gap-2 text-[10px] text-slate-400">
                          <span>{new Date(transfer.recordedAt).toLocaleString()} · {transfer.reference}</span>
                          <span className="font-mono text-emerald-300">{formatPkr(transfer.amountPkr)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {stage.paid && !stage.approvedAt && stageTransfers.length === 0 && (
                    <div className="mt-2 inline-flex items-center gap-1 text-[10px] text-slate-500">
                      <Lock className="h-3 w-3" />
                      Legacy paid status; transfer details unavailable
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-5 xl:col-span-6">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-sky-400" />
            <h3 className="text-sm font-extrabold text-white">Retention movement ledger</h3>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <MetricCard label="Opening balance" value={formatPkr(project.openingRetentionPkr ?? 0)} />
            <MetricCard label="Newly withheld" value={formatPkr(project.retentionWithheldPkr ?? 0)} />
            <MetricCard label="Released" value={formatPkr(project.retentionReleasedPkr ?? 0)} />
          </div>
          <LedgerTable
            title="Retention movements"
            headers={["When", "Type", "Amount", "Reference"]}
            rows={(project.retentionMovements ?? [])
              .slice()
              .reverse()
              .map((movement) => [
                movement.occurredAt
                  ? new Date(movement.occurredAt).toLocaleString()
                  : "Opening balance",
                movement.type,
                formatPkr(movement.amountPkr),
                movement.reference,
              ])}
            empty="No retention movements recorded."
          />
          <div className="flex flex-wrap gap-2">
            <input
              value={retentionReference}
              onChange={(event) => setRetentionReference(event.target.value)}
              placeholder="Retention release reference"
              aria-label="Retention release reference"
              className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <button
              onClick={() => {
                if (releaseRetention(retentionReference)) {
                  setRetentionReference("");
                }
              }}
              disabled={
                persona !== "pm" ||
                project.retentionHoldPkr <= 0 ||
                !project.paymentStages.every(
                  (stage) => assessInstallment(project, stage).status === "Paid"
                )
              }
              className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-200 disabled:opacity-50"
            >
              Release retention
            </button>
          </div>
        </section>

        <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-5 xl:col-span-6">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-cyan-400" />
            <h3 className="text-sm font-extrabold text-white">Cost estimate & approved variations</h3>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <MetricCard label="Grey-structure material estimate" value={formatCroreLakh(greyTotalPkr)} />
            <MetricCard label="Complete turnkey estimate" value={formatCroreLakh(turnkeyTotalPkr)} />
          </div>
          <div className="space-y-2">
            {project.materialEstimates.map((material) => (
              <div key={material.key} className="grid gap-2 rounded-lg border border-slate-800 bg-slate-950/50 p-2 text-[11px] sm:grid-cols-[1fr_auto_auto] sm:items-center">
                <span className="text-slate-300">{material.name} · {material.quantity.toLocaleString()} {material.unit}</span>
                <label className="flex items-center gap-1 text-slate-500">
                  PKR / unit
                  <input
                    type="number"
                    min={0}
                    value={material.unitRatePkr}
                    onChange={(event) => updateMaterialRate(material.key, Number(event.target.value))}
                    disabled={isReadOnly}
                    aria-label={`${material.name} unit rate`}
                    className="w-24 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-right font-mono text-slate-200 disabled:opacity-50"
                  />
                </label>
                <span className="font-mono font-bold text-emerald-300">{formatPkr(material.quantity * material.unitRatePkr)}</span>
              </div>
            ))}
          </div>
          <div className="space-y-2 border-t border-slate-800 pt-3">
            <div className="text-xs font-bold text-slate-300">Record approved variation</div>
            <input
              value={variationDescription}
              onChange={(event) => setVariationDescription(event.target.value)}
              placeholder="Approved change description"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <div className="grid gap-2 sm:grid-cols-[1fr_1.5fr_auto]">
              <input
                type="number"
                min={1}
                value={variationAmount}
                onChange={(event) => setVariationAmount(event.target.value)}
                placeholder="Amount PKR"
                aria-label="Variation amount"
                className="min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
              />
              <input
                value={variationReference}
                onChange={(event) => setVariationReference(event.target.value)}
                placeholder="Approval reference"
                aria-label="Variation approval reference"
                className="min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
              <button
                onClick={() => {
                  const saved = recordApprovedVariation(
                    variationDescription,
                    Number(variationAmount),
                    variationReference
                  );
                  if (saved) {
                    setVariationDescription("");
                    setVariationAmount("");
                    setVariationReference("");
                  }
                }}
                disabled={persona !== "pm"}
                className="rounded-lg bg-cyan-500 px-3 py-2 text-xs font-bold text-slate-950 disabled:opacity-50"
              >
                Add
              </button>
            </div>
          </div>
          {(project.approvedVariations ?? []).map((variation) => (
            <div key={variation.id} className="flex flex-wrap justify-between gap-2 text-[11px] text-slate-400">
              <span>{variation.description} · {variation.reference}</span>
              <span className="font-mono text-amber-300">+{formatPkr(variation.amountPkr)}</span>
            </div>
          ))}
          <p className="text-[10px] text-slate-500">
            Cost estimate is distinct from actual spend and transfer cashflow. Rates are editable material estimates, not supplier quotations.
          </p>
        </section>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
      <div className="text-[10px] font-bold uppercase text-slate-400">{label}</div>
      <div className="mt-1 text-sm font-extrabold text-white">{value}</div>
      {detail && <div className="mt-1 text-[10px] text-slate-500">{detail}</div>}
    </div>
  );
}

function LedgerTable({
  title,
  headers,
  rows,
  empty,
}: {
  title: string;
  headers: string[];
  rows: string[][];
  empty: string;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-800">
      <div className="bg-slate-950 px-3 py-2 text-[11px] font-bold text-slate-300">{title}</div>
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-[10px]">
            <thead className="bg-slate-950/70 text-slate-500">
              <tr>{headers.map((header) => <th key={header} className="px-3 py-2 font-semibold">{header}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={`${row[0]}-${rowIndex}`} className="border-t border-slate-800 text-slate-300">
                  {row.map((cell, cellIndex) => <td key={`${cellIndex}-${cell}`} className="px-3 py-2">{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="px-3 py-3 text-[10px] text-slate-500">{empty}</p>
      )}
    </div>
  );
}
