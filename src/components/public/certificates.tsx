"use client";
import Image from "next/image";
import { useId, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Expand,
  FileBadge,
  Minus,
  Plus,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { RecordData } from "@/lib/schema";
import { sendMetric } from "./metric";

export function CertificateGallery({
  records,
  eventNames = {},
  analytics,
  compact = false,
  buttonLabel = "View certificate",
}: {
  records: RecordData[];
  eventNames?: Record<string, string>;
  analytics?: boolean;
  compact?: boolean;
  buttonLabel?: string;
}) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pdf, setPdf] = useState(false);
  const [full, setFull] = useState(false);
  const active = records[index];
  const choose = (next: number) => {
    setIndex((next + records.length) % records.length);
    setZoom(1);
    setPdf(false);
    if (analytics) sendMetric("certificate");
  };
  if (!records.length) return null;
  function openCertificate(position: number, button: HTMLButtonElement) {
    opener.current = button;
    choose(position);
    setFull(compact);
    setOpen(true);
    dialog.current?.showModal();
  }
  return (
    <>
      {compact ? (
        <>
          {records.map((item, position) => (
            <Button
              key={item.id}
              aria-label={`${buttonLabel} for ${item.title}`}
              onClick={(event) =>
                openCertificate(position, event.currentTarget)
              }
            >
              {buttonLabel} <Expand size={14} aria-hidden />
            </Button>
          ))}
        </>
      ) : (
        <div className="certificate-grid" data-count={records.length}>
          {records.map((item, position) => (
            <article key={item.id} className="certificate-card">
              <button
                type="button"
                className="certificate-thumb"
                aria-label={`View certificate for ${item.title}`}
                onClick={(event) =>
                  openCertificate(position, event.currentTarget)
                }
              >
                {item.imageUrl ? (
                  <CertificateImage url={item.imageUrl} title={item.title} />
                ) : (
                  <FileBadge size={42} strokeWidth={1} />
                )}
              </button>
              <div className="certificate-caption">
                <span className="metadata">
                  {item.issuer}
                  {item.issueDate
                    ? ` / ${item.issueDate}`
                    : item.year
                      ? ` / ${item.year}`
                      : ""}
                </span>
                <h3>{item.title}</h3>
                {item.eventId && eventNames[item.eventId] && (
                  <p>{eventNames[item.eventId]}</p>
                )}
                {(item.certificateType || item.credentialType) && (
                  <span className="status-tag">
                    {item.certificateType ?? item.credentialType}
                  </span>
                )}
                <div className="link-group">
                  <Button
                    onClick={(event) =>
                      openCertificate(position, event.currentTarget)
                    }
                  >
                    View certificate <Expand size={14} />
                  </Button>
                  {item.verificationUrl && (
                    <a
                      className="inline-link"
                      href={item.verificationUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Verify <ArrowUpRight size={14} />
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      <dialog
        className={`certificate-dialog ${full ? "dialog-full" : ""}`}
        ref={dialog}
        aria-labelledby={titleId}
        onClose={() => {
          setOpen(false);
          opener.current?.focus();
        }}
        onKeyDown={(event) => {
          if (records.length < 2) return;
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            choose(index - 1);
          }
          if (event.key === "ArrowRight") {
            event.preventDefault();
            choose(index + 1);
          }
        }}
      >
        <div className="viewer-header">
          <div>
            <span className="metadata">{active.issuer}</span>
            <h2 id={titleId}>{active.title}</h2>
          </div>
          <Button
            size="icon"
            variant="ghost"
            aria-label="Close certificate"
            onClick={() => dialog.current?.close()}
          >
            <X size={21} />
          </Button>
        </div>
        <div className="viewer-stage">
          {open &&
            ((pdf || !active.imageUrl) && active.pdfUrl ? (
              <iframe
                src={active.pdfUrl}
                title={`${active.title} PDF`}
                style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }}
                loading="lazy"
              />
            ) : active.imageUrl ? (
              <div
                className="viewer-image"
                style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }}
              >
                <CertificateImage
                  key={active.imageUrl}
                  url={active.imageUrl}
                  title={active.title}
                />
              </div>
            ) : null)}
        </div>
        <div className="viewer-tools">
          {records.length > 1 && (
            <>
              <Button
                size="icon"
                aria-label="Previous certificate"
                onClick={() => choose(index - 1)}
              >
                <ArrowLeft size={17} />
              </Button>
              <span className="metadata">
                {index + 1} / {records.length}
              </span>
              <Button
                size="icon"
                aria-label="Next certificate"
                onClick={() => choose(index + 1)}
              >
                <ArrowRight size={17} />
              </Button>
            </>
          )}
          <Button
            size="icon"
            aria-label="Zoom out"
            disabled={zoom <= 1}
            onClick={() => setZoom(Math.max(1, zoom - 0.25))}
          >
            <Minus size={17} />
          </Button>
          <Button
            size="icon"
            aria-label="Zoom in"
            disabled={zoom >= 2.5}
            onClick={() => setZoom(Math.min(2.5, zoom + 0.25))}
          >
            <Plus size={17} />
          </Button>
          <Button
            size="icon"
            aria-label={full ? "Exit full screen" : "Full screen"}
            aria-pressed={full}
            onClick={() => setFull(!full)}
          >
            <Expand size={17} />
          </Button>
          {active.pdfUrl && active.imageUrl && (
            <Button onClick={() => setPdf(!pdf)}>
              {pdf ? "Show image" : "View PDF"}
            </Button>
          )}
          {(active.pdfUrl || active.imageUrl) && (
            <Button asChild>
              <a
                href={active.pdfUrl ?? active.imageUrl}
                download
                target="_blank"
                rel="noreferrer"
              >
                <ArrowDownToLine size={15} /> Download
              </a>
            </Button>
          )}
        </div>
      </dialog>
    </>
  );
}
function CertificateImage({ url, title }: { url: string; title: string }) {
  const [failed, setFailed] = useState(false);
  if (failed)
    return <span className="metadata">Certificate image unavailable</span>;
  return (
    <Image
      src={url}
      alt={title}
      width={1069}
      height={689}
      unoptimized
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}
