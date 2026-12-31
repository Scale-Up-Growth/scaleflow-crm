"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download } from "lucide-react";

export function QrCodeCanvas({
  value,
  size = 180,
  downloadName,
  className = "",
}: {
  value: string;
  size?: number;
  downloadName?: string;
  className?: string;
}) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value || "QR", {
      width: Math.max(size * 2, 320),
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-[10px] text-slate-400 ${className}`}
      >
        Generating QR...
      </div>
    );
  }

  return (
    <div className={`inline-flex flex-col items-center gap-2 ${className}`}>
      <img
        src={dataUrl}
        alt={`QR code for ${value}`}
        width={size}
        height={size}
        className="rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm"
      />
      {downloadName && (
        <a
          href={dataUrl}
          download={`${downloadName}.png`}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-3 w-3" /> Download PNG
        </a>
      )}
    </div>
  );
}

export function playScanSound(kind: "ok" | "alert") {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    if (kind === "ok") {
      osc.frequency.value = 880;
      osc.type = "sine";
      gain.gain.value = 0.1;
      osc.start();
      osc.stop(ctx.currentTime + 0.14);
    } else {
      osc.frequency.value = 240;
      osc.type = "sawtooth";
      gain.gain.value = 0.12;
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    }
  } catch {
    // ignore autoplay blocks
  }
}
