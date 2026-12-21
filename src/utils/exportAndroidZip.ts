import JSZip from 'jszip';
import type { AndroidBuildConfig } from '../types';
import {
  generateAndroidManifest,
  generateBuildScript,
  generateCapacitorConfig,
  generateGitHubWorkflow,
  generateMainActivityJava,
  generateReadme,
  generateStringsXml,
} from './androidBuilder';

export async function downloadAndroidProjectZip(cfg: AndroidBuildConfig): Promise<string> {
  const zip = new JSZip();

  zip.file('capacitor.config.ts', generateCapacitorConfig(cfg));
  zip.file('build-apk.sh', generateBuildScript(cfg));
  zip.file('ANDROID_README.md', generateReadme(cfg));
  zip.file('.github/workflows/android-apk.yml', generateGitHubWorkflow(cfg));

  zip.file('android-templates/AndroidManifest.xml', generateAndroidManifest(cfg));
  zip.file('android-templates/MainActivity.java', generateMainActivityJava(cfg));
  zip.file('android-templates/strings.xml', generateStringsXml(cfg));

  // Include PWA assets inside the bundle if accessible
  const iconFiles = ['icon.svg', 'pwa-192x192.png', 'pwa-512x512.png', 'pwa-maskable-512x512.png'];
  await Promise.all(
    iconFiles.map(async (name) => {
      try {
        const res = await fetch(`/${name}`);
        if (res.ok) {
          const blob = await res.blob();
          zip.file(`public/${name}`, blob);
        }
      } catch {
        // Ignore missing icon in offline test environments
      }
    }),
  );

  const content = await zip.generateAsync({ type: 'blob' });
  const slug = cfg.shortName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'focustrack';
  const filename = `${slug}-android-apk-kit-v${cfg.versionName}.zip`;

  const url = URL.createObjectURL(content);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return filename;
}
