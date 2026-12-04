"use client";

import Link from "next/link";
import { Download, ExternalLink, RefreshCw, ShieldCheck, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const ANDROID_APK_VERSION = "v1.4.0";
export const ANDROID_APK_FILENAME = `FenrirStudy-${ANDROID_APK_VERSION}.apk`;
export const ANDROID_APK_URL =
  `https://github.com/ankitxrishav/FenrirStudy-App/releases/latest/download/${ANDROID_APK_FILENAME}`;
export const ANDROID_RELEASES_URL =
  "https://github.com/ankitxrishav/FenrirStudy-App/releases/latest";
export const ANDROID_REPO_URL =
  "https://github.com/ankitxrishav/FenrirStudy-App";
export const ANDROID_APK_SHA256 =
  "f9e2f9ac2aa6d400fb03f3603d790def41c204c70d6bc0b4ee443d565b36a4ad";

export function AndroidDownloadCard({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <div className="rounded-[14px] border border-line bg-surface-soft p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line bg-surface">
              <Smartphone className="h-3.5 w-3.5 text-ink" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink truncate">FenrirStudy for Android</p>
              <p className="text-[11px] text-ink-muted truncate">Offline-first SQLite · {ANDROID_APK_VERSION} APK</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/download"
              className="text-[11px] font-medium text-ink-muted underline underline-offset-4 hover:text-ink"
            >
              Guide
            </Link>
            <a
              href={ANDROID_APK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-clay px-3 py-1.5 text-[11px] font-semibold text-ink hover:bg-clay/90 transition-colors"
            >
              <Download className="h-3 w-3" strokeWidth={2} />
              <span>APK</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Card className="border-line bg-surface rounded-3xl overflow-hidden">
      <CardHeader className="pb-3 border-b border-line/15 bg-surface-soft">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="font-mono text-xs uppercase tracking-[0.14em] flex items-center gap-2 text-ink">
            <Smartphone className="h-4 w-4 text-clay" />
            Android App
          </CardTitle>
          <span className="rounded-full border border-line bg-highlight px-2.5 py-0.5 font-mono text-[10px] font-semibold text-ink">
            {ANDROID_APK_VERSION} · RELEASE
          </span>
        </div>
      </CardHeader>
      <CardContent className="p-5 space-y-4">
        <div className="space-y-1.5">
          <h3 className="text-base font-bold text-ink">Take FenrirStudy on Android</h3>
          <p className="text-xs text-ink-muted leading-relaxed">
            Native local-first timer storage with instant play/pause, background Firebase sync,
            Force Ping room alerts, chat themes, routines, and Focus Guard.
          </p>
        </div>

        <div className="space-y-2 text-xs text-ink-muted">
          <div className="flex items-center gap-2">
            <RefreshCw className="h-3.5 w-3.5 text-ink shrink-0" />
            <span>Instant local SQLite timer + real-time Firebase sync</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-3.5 w-3.5 text-ink shrink-0" />
            <span>Force Ping chat alerts, Focus Guard &amp; Widgets</span>
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <Button
            asChild
            className="w-full min-h-[44px] rounded-full bg-clay text-ink border border-line hover:bg-clay/90 font-semibold"
          >
            <a href={ANDROID_APK_URL} target="_blank" rel="noopener noreferrer">
              <Download className="mr-2 h-4 w-4" />
              Download Android APK
            </a>
          </Button>

          <div className="flex items-center justify-between gap-2 pt-1">
            <Link
              href="/download"
              className="text-xs font-medium text-ink underline underline-offset-4 hover:text-clay"
            >
              Install guide
            </Link>
            <a
              href={ANDROID_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink"
            >
              <span>GitHub Source</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
