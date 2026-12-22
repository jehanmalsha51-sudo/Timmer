import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  Info,
  Package,
  Smartphone,
  Upload,
} from 'lucide-react';
import type {
  AndroidBuildConfig,
  ClassItem,
  SleepEntry,
  SleepSettings,
  StudyEntry,
  StudySettings,
} from '../types';
import {
  DEFAULT_ANDROID_CONFIG,
  WEB_APP_ANALYSIS,
  generateAndroidManifest,
  generateBuildScript,
  generateCapacitorConfig,
  generateGitHubWorkflow,
  generateMainActivityJava,
  generateReadme,
  isValidHexColor,
  isValidPackageId,
} from '../utils/androidBuilder';
import { downloadAndroidProjectZip } from '../utils/exportAndroidZip';
import { createBackupPayload, parseBackupPayload } from '../utils/storage';
import { PWAInstallButton } from './PWAInstallButton';

interface AndroidViewProps {
  entries: StudyEntry[];
  classes: ClassItem[];
  settings: StudySettings;
  sleepEntries: SleepEntry[];
  sleepSettings: SleepSettings;
  onImportBackup: (payload: {
    entries: StudyEntry[];
    classes: ClassItem[];
    settings: StudySettings;
    sleepEntries?: SleepEntry[];
    sleepSettings?: SleepSettings;
  }) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

type PreviewFileKey = 'capacitor' | 'manifest' | 'activity' | 'workflow' | 'script' | 'readme';

const PREVIEW_TABS: Array<{ key: PreviewFileKey; label: string; filename: string }> = [
  { key: 'capacitor', label: 'capacitor.config.ts', filename: 'capacitor.config.ts' },
  { key: 'manifest', label: 'AndroidManifest.xml', filename: 'android-templates/AndroidManifest.xml' },
  { key: 'activity', label: 'MainActivity.java', filename: 'android-templates/MainActivity.java' },
  { key: 'workflow', label: 'android-apk.yml', filename: '.github/workflows/android-apk.yml' },
  { key: 'script', label: 'build-apk.sh', filename: 'build-apk.sh' },
  { key: 'readme', label: 'README', filename: 'ANDROID_README.md' },
];

export const AndroidView: React.FC<AndroidViewProps> = ({
  entries,
  classes,
  settings,
  sleepEntries,
  sleepSettings,
  onImportBackup,
  onNotify,
}) => {
  const [config, setConfig] = useState<AndroidBuildConfig>(DEFAULT_ANDROID_CONFIG);
  const [activeFile, setActiveFile] = useState<PreviewFileKey>('capacitor');
  const [downloading, setDownloading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const packageValid = isValidPackageId(config.packageId);
  const colorValid = isValidHexColor(config.themeColor);
  const configReady =
    config.appName.trim().length > 0 &&
    config.shortName.trim().length > 0 &&
    packageValid &&
    colorValid;

  const previewContent = useMemo(() => {
    switch (activeFile) {
      case 'capacitor':
        return generateCapacitorConfig(config);
      case 'manifest':
        return generateAndroidManifest(config);
      case 'activity':
        return generateMainActivityJava(config);
      case 'workflow':
        return generateGitHubWorkflow(config);
      case 'script':
        return generateBuildScript(config);
      case 'readme':
        return generateReadme(config);
    }
  }, [activeFile, config]);

  const readinessChecks = useMemo(() => {
    const hasServiceWorker = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
    const hasWakeLock = typeof navigator !== 'undefined' && 'wakeLock' in navigator;
    const hasLocalStorage = typeof window !== 'undefined' && !!window.localStorage;
    return [
      {
        label: 'Offline PWA manifest & PNG icons (192, 512, maskable)',
        ready: true,
        detail: 'Configured',
      },
      {
        label: 'Zero CDN dependency (Recharts + Lucide bundled)',
        ready: true,
        detail: 'Offline safe',
      },
      {
        label: 'Service Worker caching engine',
        ready: hasServiceWorker,
        detail: hasServiceWorker ? 'Supported' : 'Browser limited',
      },
      {
        label: 'Screen Wake Lock during active focus',
        ready: hasWakeLock,
        detail: hasWakeLock ? 'Supported' : 'Android WebView flag added',
      },
      {
        label: 'Local study storage & JSON backup',
        ready: hasLocalStorage,
        detail: `${entries.length} sessions · ${sleepEntries.length} sleep · ${classes.length} classes`,
      },
    ];
  }, [entries.length, classes.length, sleepEntries.length]);

  const handleDownloadZip = async () => {
    if (!configReady) {
      onNotify('Fix the highlighted Android package or color field first.', 'error');
      return;
    }
    setDownloading(true);
    try {
      const filename = await downloadAndroidProjectZip(config);
      onNotify(`Downloaded ${filename}`);
    } catch {
      onNotify('Could not generate the Android project zip.', 'error');
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyCode = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(previewContent)
        .then(() => onNotify('Copied file contents'))
        .catch(() => onNotify('Copy failed', 'error'));
    } else {
      onNotify('Clipboard unavailable in this browser', 'error');
    }
  };

  const handleExportJsonBackup = () => {
    const payload = createBackupPayload(entries, classes, settings, sleepEntries, sleepSettings);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `al-focustrack-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onNotify('Backup JSON exported for Android transfer');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseBackupPayload(text);
      if (!parsed) {
        onNotify('Invalid A/L FocusTrack backup file.', 'error');
        return;
      }
      onImportBackup({
        entries: parsed.entries,
        classes: parsed.classes,
        settings: parsed.settings,
        sleepEntries: parsed.sleepEntries,
        sleepSettings: parsed.sleepSettings,
      });
    } catch {
      onNotify('Could not read the selected file.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Intro & Honest Build Notice */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 text-indigo-600">
            <Smartphone className="w-5 h-5" aria-hidden="true" />
            <h2 className="text-lg font-bold text-slate-900">Android APK Build Studio</h2>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Your web app has been converted into an offline-ready Android PWA with bundled charts, PNG launcher icons,
            and Screen Wake Lock. Because compiling a binary <code className="font-mono-tabular text-xs bg-slate-100 px-1.5 py-0.5 rounded">.apk</code> requires
            the Java JDK and Android SDK, download the ready-to-build Capacitor &amp; GitHub Actions kit below to generate{' '}
            <code className="font-mono-tabular text-xs bg-slate-100 px-1.5 py-0.5 rounded">app-debug.apk</code>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            disabled={downloading || !configReady}
            onClick={() => void handleDownloadZip()}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <Package className="w-4 h-4" aria-hidden="true" />
            <span>{downloading ? 'Packaging...' : 'Download APK Kit (.zip)'}</span>
          </button>
        </div>
      </section>

      {/* Main 2-column layout: Config Form + Readiness & Data Transfer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Android Config Customizer */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">APK Configuration</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Customize package metadata before exporting your Capacitor project files.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-semibold text-slate-700 mb-1">App Name</span>
              <input
                type="text"
                value={config.appName}
                onChange={(e) => setConfig((c) => ({ ...c, appName: e.target.value }))}
                className="w-full px-3 py-2 min-h-[42px] text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-semibold text-slate-700 mb-1">Home Screen Label</span>
              <input
                type="text"
                maxLength={12}
                value={config.shortName}
                onChange={(e) => setConfig((c) => ({ ...c, shortName: e.target.value }))}
                className="w-full px-3 py-2 min-h-[42px] text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="block text-xs font-semibold text-slate-700 mb-1">Android Package ID</span>
              <input
                type="text"
                value={config.packageId}
                onChange={(e) => setConfig((c) => ({ ...c, packageId: e.target.value.trim() }))}
                className={`w-full px-3 py-2 min-h-[42px] text-sm font-mono-tabular border rounded-xl focus:outline-none focus:ring-2 ${
                  packageValid
                    ? 'border-slate-200 focus:ring-indigo-500'
                    : 'border-rose-400 focus:ring-rose-500 bg-rose-50/40'
                }`}
              />
              {!packageValid && (
                <span className="text-xs text-rose-600 mt-1 block">
                  Use lowercase reverse-domain format, e.g. com.alfocustrack.app
                </span>
              )}
            </label>

            <label className="block">
              <span className="block text-xs font-semibold text-slate-700 mb-1">Version Name</span>
              <input
                type="text"
                value={config.versionName}
                onChange={(e) => setConfig((c) => ({ ...c, versionName: e.target.value }))}
                className="w-full px-3 py-2 min-h-[42px] text-sm font-mono-tabular border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-semibold text-slate-700 mb-1">Version Code</span>
              <input
                type="number"
                min={1}
                value={config.versionCode}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, versionCode: Math.max(1, parseInt(e.target.value, 10) || 1) }))
                }
                className="w-full px-3 py-2 min-h-[42px] text-sm font-mono-tabular border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-semibold text-slate-700 mb-1">Status Bar Color</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Pick status bar color"
                  value={colorValid ? config.themeColor : '#4f46e5'}
                  onChange={(e) => setConfig((c) => ({ ...c, themeColor: e.target.value }))}
                  className="w-11 h-[42px] rounded-xl border border-slate-200 cursor-pointer p-1 bg-white"
                />
                <input
                  type="text"
                  value={config.themeColor}
                  onChange={(e) => setConfig((c) => ({ ...c, themeColor: e.target.value.trim() }))}
                  className={`flex-1 px-3 py-2 min-h-[42px] text-sm font-mono-tabular border rounded-xl focus:outline-none focus:ring-2 ${
                    colorValid ? 'border-slate-200 focus:ring-indigo-500' : 'border-rose-400 focus:ring-rose-500'
                  }`}
                />
              </div>
            </label>

            <label className="block">
              <span className="block text-xs font-semibold text-slate-700 mb-1">Screen Orientation</span>
              <select
                value={config.orientation}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    orientation: e.target.value as AndroidBuildConfig['orientation'],
                  }))
                }
                className="w-full px-3 py-2 min-h-[42px] text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="portrait">Portrait (recommended)</option>
                <option value="sensor">Auto-rotate</option>
                <option value="landscape">Landscape</option>
              </select>
            </label>
          </div>

          <div className="pt-2 space-y-2.5 border-t border-slate-100">
            <label className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.keepScreenAwake}
                onChange={(e) => setConfig((c) => ({ ...c, keepScreenAwake: e.target.checked }))}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>Keep screen awake while study timer runs (WAKE_LOCK)</span>
            </label>
            <label className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.allowBackup}
                onChange={(e) => setConfig((c) => ({ ...c, allowBackup: e.target.checked }))}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>Enable Android Auto Backup for local app data</span>
            </label>
          </div>
        </section>

        {/* Readiness Audit & Data Backup */}
        <div className="lg:col-span-5 space-y-5">
          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Android Readiness Check</h3>
            <ul className="divide-y divide-slate-100 text-xs">
              {readinessChecks.map((check) => (
                <li key={check.label} className="py-2.5 flex items-start justify-between gap-3">
                  <span className="flex items-start gap-2 text-slate-700">
                    {check.ready ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <span>{check.label}</span>
                  </span>
                  <span className="font-mono-tabular text-slate-500 shrink-0">{check.detail}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Transfer Study Data</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Move your sessions, classes, and goals between web browser and your installed Android app.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportJsonBackup}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-xl text-xs font-semibold bg-slate-100 text-slate-800 hover:bg-slate-200 transition-colors"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export JSON Backup</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 transition-colors"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Import Backup</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={(e) => void handleImportFile(e)}
                className="hidden"
              />
            </div>
          </section>
        </div>
      </div>

      {/* Web App Analysis Table */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900">Analyzed Web-to-Android Architecture</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Every capability from the submitted HTML file mapped for offline Android APK packaging.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="px-5 py-3">Module</th>
                <th className="px-5 py-3">Source Web API</th>
                <th className="px-5 py-3">Android APK Mapping</th>
                <th className="px-5 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {WEB_APP_ANALYSIS.map((row) => (
                <tr key={row.module} className="hover:bg-slate-50">
                  <td className="px-5 py-3 font-semibold text-slate-900 whitespace-nowrap">{row.module}</td>
                  <td className="px-5 py-3 text-slate-600 text-xs font-mono-tabular">{row.sourceApi}</td>
                  <td className="px-5 py-3 text-slate-700 text-xs">{row.androidMapping}</td>
                  <td className="px-5 py-3 text-right text-xs font-semibold whitespace-nowrap">
                    <span
                      className={
                        row.status === 'enhanced'
                          ? 'text-indigo-600'
                          : row.status === 'note'
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                      }
                    >
                      {row.status === 'enhanced'
                        ? 'Enhanced'
                        : row.status === 'note'
                          ? 'Note'
                          : 'Ready'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Generated Android Files Preview */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileCode2 className="w-4 h-4 text-indigo-600" aria-hidden="true" />
            <h3 className="text-sm font-bold text-slate-900">Generated Android Project Files</h3>
          </div>
          <button
            type="button"
            onClick={handleCopyCode}
            className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
          >
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Copy File</span>
          </button>
        </div>

        <div className="px-5 pt-3 flex items-center gap-1.5 overflow-x-auto border-b border-slate-200 bg-slate-50">
          {PREVIEW_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveFile(tab.key)}
              className={`px-3 py-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                activeFile === tab.key
                  ? 'border-indigo-600 text-indigo-700 bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <pre className="p-5 bg-slate-950 text-slate-100 text-xs font-mono-tabular leading-relaxed overflow-x-auto max-h-96">
          <code>{previewContent}</code>
        </pre>
      </section>
    </div>
  );
};
