"use client";

// Client Component: o menu "⋯" de um perfil ou de uma visita, com denunciar e bloquear.

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import {
  blockUser,
  reportContent,
  type ReportResult,
} from "@/app/moderacao/actions";
import { strings } from "@/content/pt-BR";
import {
  REPORT_REASONS,
  type ReportReason,
  type ReportTarget,
} from "@/lib/moderation";

const text = strings.moderation;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const menuItem = `flex min-h-11 w-full items-center px-4 text-left text-sm font-medium hover:bg-glow ${focusRing}`;
const primary = `min-h-11 rounded-control bg-accent px-4 text-sm font-semibold text-on-accent aria-disabled:opacity-60 ${focusRing}`;
const secondary = `min-h-11 rounded-control border border-line px-4 text-sm font-semibold ${focusRing}`;
const danger = `min-h-11 rounded-control bg-danger px-4 text-sm font-semibold text-on-accent aria-disabled:opacity-60 ${focusRing}`;
const dialogClass =
  "m-auto w-[min(100%-2rem,28rem)] rounded-card bg-surface p-5 text-ink backdrop:bg-ink/50";

export type ReportableItem = {
  target: ReportTarget;
  id: string;
  label: string;
};

/**
 * Denunciar e bloquear estão em qualquer perfil ou visita (seção 7.13). O menu é um `details` sem
 * JavaScript extra; as duas ações abrem um `dialog` nativo. Depois de bloquear, a pessoa some, então
 * a tela vai para o Feed.
 */
export function ModerationMenu({
  userId,
  person,
  items,
  afterBlock = "feed",
}: {
  userId: string;
  person: { id: string; name: string };
  items: readonly ReportableItem[];
  afterBlock?: "feed" | "refresh";
}) {
  const router = useRouter();
  const menuRef = useRef<HTMLDetailsElement>(null);
  const reportRef = useRef<HTMLDialogElement>(null);
  const blockRef = useRef<HTMLDialogElement>(null);
  const [reporting, setReporting] = useState<ReportableItem | null>(null);
  const [reason, setReason] = useState<ReportReason>("spam");
  const [reportStatus, setReportStatus] = useState<
    "idle" | "sending" | "sent" | "failed"
  >("idle");
  const [reportMessage, setReportMessage] = useState<string | null>(null);
  const [blockStatus, setBlockStatus] = useState<
    "idle" | "blocking" | "blocked" | "failed"
  >("idle");
  const [, startTransition] = useTransition();

  function closeMenu() {
    if (menuRef.current) menuRef.current.open = false;
  }

  function openReport(item: ReportableItem) {
    closeMenu();
    setReporting(item);
    setReason("spam");
    setReportStatus("idle");
    setReportMessage(null);
    reportRef.current?.showModal();
  }

  function openBlock() {
    closeMenu();
    setBlockStatus("idle");
    blockRef.current?.showModal();
  }

  function sendReport() {
    if (!reporting) return;
    setReportStatus("sending");
    startTransition(async () => {
      const result: ReportResult = await reportContent(
        reporting.target,
        reporting.id,
        reason,
        userId,
      );
      if (result.ok) {
        setReportStatus("sent");
        setReportMessage(text.sent);
        return;
      }
      if ("sessionChanged" in result && result.sessionChanged) {
        window.location.reload();
        return;
      }
      const error = "error" in result ? result.error : "failed";
      setReportStatus(error === "alreadyReported" ? "sent" : "failed");
      setReportMessage(
        error === "alreadyReported"
          ? text.alreadyReported
          : error === "ownContent"
            ? text.cannotReportOwn
            : error === "notFound"
              ? text.notFound
              : text.failed,
      );
    });
  }

  function confirmBlock() {
    setBlockStatus("blocking");
    startTransition(async () => {
      const result = await blockUser(person.id, userId);
      if (!result.ok) {
        if ("sessionChanged" in result && result.sessionChanged) {
          window.location.reload();
          return;
        }
        setBlockStatus("failed");
        return;
      }
      setBlockStatus("blocked");
      if (afterBlock === "feed") router.push("/feed");
      else {
        blockRef.current?.close();
        router.refresh();
      }
    });
  }

  return (
    <>
      <details ref={menuRef} className="relative">
        <summary
          aria-label={text.menuLabel(person.name)}
          className={`flex size-11 cursor-pointer list-none items-center justify-center rounded-control border border-line text-xl font-bold leading-none ${focusRing}`}
        >
          <span aria-hidden="true">⋯</span>
        </summary>
        <div
          role="group"
          aria-label={text.menuLabel(person.name)}
          className="absolute right-0 z-10 mt-2 w-56 overflow-hidden rounded-card border border-line bg-surface py-1 shadow-lg"
        >
          {items.map((item) => (
            <button
              key={`${item.target}:${item.id}`}
              type="button"
              className={menuItem}
              onClick={() => openReport(item)}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            className={`${menuItem} text-danger`}
            onClick={openBlock}
          >
            {text.block}
          </button>
        </div>
      </details>

      <dialog
        ref={reportRef}
        aria-labelledby="report-title"
        className={dialogClass}
        onClose={() => setReporting(null)}
      >
        <h2 id="report-title" className="text-lg font-semibold">
          {reporting?.label ?? text.reportTitle}
        </h2>
        <p className="mt-1 text-sm text-ink-muted">{text.reportIntro}</p>
        {reportStatus === "sent" ? (
          <>
            <p
              role="status"
              className="mt-4 rounded-card bg-glow p-3 text-sm text-on-glow"
            >
              {reportMessage}
            </p>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                className={secondary}
                onClick={() => reportRef.current?.close()}
              >
                {text.close}
              </button>
            </div>
          </>
        ) : (
          <form
            method="dialog"
            onSubmit={(event) => {
              event.preventDefault();
              sendReport();
            }}
          >
            <fieldset className="mt-4 flex flex-col gap-2">
              <legend className="sr-only">{text.reportTitle}</legend>
              {REPORT_REASONS.map((option) => (
                <label
                  key={option}
                  className="flex min-h-11 items-center gap-3"
                >
                  <input
                    type="radio"
                    name="reason"
                    value={option}
                    checked={reason === option}
                    onChange={() => setReason(option)}
                    className={`size-5 accent-accent ${focusRing}`}
                  />
                  <span>{text.reasons[option]}</span>
                </label>
              ))}
            </fieldset>
            {reportStatus === "failed" ? (
              <p role="alert" className="mt-3 text-sm font-medium text-danger">
                {reportMessage}
              </p>
            ) : null}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                className={secondary}
                onClick={() => reportRef.current?.close()}
              >
                {text.cancel}
              </button>
              <button
                type="submit"
                className={primary}
                aria-disabled={reportStatus === "sending"}
              >
                {reportStatus === "sending" ? text.sending : text.send}
              </button>
            </div>
          </form>
        )}
      </dialog>

      <dialog
        ref={blockRef}
        aria-labelledby="block-title"
        className={dialogClass}
      >
        <h2 id="block-title" className="text-lg font-semibold">
          {text.blockTitle(person.name)}
        </h2>
        {blockStatus === "blocked" ? (
          <p role="status" className="mt-3 text-sm">
            {text.blocked(person.name)}
          </p>
        ) : (
          <>
            <p className="mt-2 text-sm text-ink-muted">{text.blockText}</p>
            {blockStatus === "failed" ? (
              <p role="alert" className="mt-3 text-sm font-medium text-danger">
                {text.blockFailed}
              </p>
            ) : null}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                className={secondary}
                onClick={() => blockRef.current?.close()}
              >
                {text.cancel}
              </button>
              <button
                type="button"
                className={danger}
                aria-disabled={blockStatus === "blocking"}
                onClick={confirmBlock}
              >
                {blockStatus === "blocking" ? text.blocking : text.blockConfirm}
              </button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
