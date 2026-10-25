import React, { useState } from 'react';
import {
  Smartphone,
  QrCode,
  Copy,
  Check,
  X,
  ExternalLink,
  Download,
  Share2,
  Package,
  Layers,
  Sparkles,
  FileCode,
  FolderArchive,
  ArrowRight,
  AlertCircle,
  Info,
  FileText,
  RefreshCw,
} from 'lucide-react';
import { generateAndroidStudioProjectZip } from '../utils/exportAndroidProject';
import { generateFlutterProjectZip } from '../utils/exportFlutterProject';
import { MANIFEST_DESCRIPTION } from '../utils/appUrl';

interface SmartphoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  appUrl: string;
  isSimulatorActive: boolean;
  onToggleSimulator: () => void;
}

export const SmartphoneModal: React.FC<SmartphoneModalProps> = ({
  isOpen,
  onClose,
  appUrl,
  isSimulatorActive,
  onToggleSimulator,
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedDesc, setCopiedDesc] = useState(false);
  const [copiedManifestJson, setCopiedManifestJson] = useState(false);
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [isExportingFlutter, setIsExportingFlutter] = useState(false);

  // Compute live current URL as fallback if appUrl is not passed
  const currentBrowserUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const initialUrl = (appUrl && !appUrl.includes('ais-pre-swdw67vptjvzr2x4dhzhqr')) ? appUrl : currentBrowserUrl;
  
  const [customUrl, setCustomUrl] = useState(initialUrl);

  if (!isOpen) return null;

  const effectiveUrl = customUrl || currentBrowserUrl || window.location.href;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(
    effectiveUrl
  )}&color=064e3b&bgcolor=ffffff&margin=8`;

  // PWABuilder direct link to generate APK online
  const pwaBuilderUrl = `https://www.pwabuilder.com/reportcard?site=${encodeURIComponent(effectiveUrl)}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(effectiveUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleCopyDescription = () => {
    navigator.clipboard.writeText(MANIFEST_DESCRIPTION);
    setCopiedDesc(true);
    setTimeout(() => setCopiedDesc(false), 2500);
  };

  const handleDownloadManifest = () => {
    const a = document.createElement('a');
    a.href = '/manifest.json';
    a.download = 'manifest.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCopyManifestJson = async () => {
    try {
      const res = await fetch('/manifest.json');
      const text = await res.text();
      navigator.clipboard.writeText(text);
      setCopiedManifestJson(true);
      setTimeout(() => setCopiedManifestJson(false), 2500);
    } catch {
      // Fallback with minimal JSON
      const fallback = JSON.stringify(
        {
          id: '/',
          name: 'AESH Manager - Gestion des Emplois du Temps',
          short_name: 'AESH Manager',
          description: MANIFEST_DESCRIPTION,
          start_url: '/',
          display: 'standalone',
          background_color: '#064e3b',
          theme_color: '#064e3b',
        },
        null,
        2
      );
      navigator.clipboard.writeText(fallback);
      setCopiedManifestJson(true);
      setTimeout(() => setCopiedManifestJson(false), 2500);
    }
  };

  const handleDownloadProjectZip = async () => {
    try {
      setIsExportingZip(true);
      const blob = await generateAndroidStudioProjectZip(effectiveUrl);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'AESHManager-AndroidStudio-Project.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error generating project zip:', err);
    } finally {
      setIsExportingZip(false);
    }
  };

  const handleDownloadFlutterZip = async () => {
    try {
      setIsExportingFlutter(true);
      const blob = await generateFlutterProjectZip();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'AESHManager-Flutter-Project.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error generating Flutter project zip:', err);
    } finally {
      setIsExportingFlutter(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-in fade-in overflow-y-auto">
      <div className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden my-6">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base md:text-lg">Télécharger l'APK & Tester sur Smartphone</h3>
              <p className="text-xs text-emerald-300">Fichier APK Android, WebAPK et Projet Android Studio</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg text-emerald-300 hover:text-white hover:bg-emerald-900/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* Method 1: WebAPK direct on Phone (Fastest - 5 seconds, real APK) */}
          <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-emerald-700 text-white text-xs font-bold flex items-center justify-center">
                  1
                </span>
                <h4 className="font-bold text-slate-900 text-sm">
                  Installer l'APK automatiquement sur votre smartphone (Recommandé & Direct)
                </h4>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                100% Fonctionnel
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Sous Android, Google Chrome génère directement un <strong>fichier WebAPK officiel</strong> dans le système Android lorsque vous ouvrez le lien et cliquez sur <em>Installer</em>. L'application apparaît dans vos applications avec icône, écran d'accueil et notifications comme n'importe quelle app native !
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-4 pt-1">
              <img
                src={qrCodeUrl}
                alt="QR Code AESH Manager"
                className="w-28 h-28 object-contain rounded-xl p-1 bg-white border border-emerald-200 shadow-xs shrink-0"
              />
              <div className="space-y-2 text-xs flex-1 w-full">
                <div className="font-semibold text-slate-800">
                  📱 Scannez ce QR code ou ouvrez le lien dans Chrome Android :
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customUrl}
                    onChange={(e) => setCustomUrl(e.target.value)}
                    placeholder="URL de votre application"
                    className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 font-mono truncate focus:outline-emerald-600"
                  />
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer shrink-0"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copié' : 'Copier'}</span>
                  </button>
                </div>
                <div className="text-[11px] text-slate-500">
                  → Appuyez sur le menu <strong>⋮</strong> dans Chrome puis sur <strong>« Installer l'application »</strong>.
                </div>
              </div>
            </div>
          </div>

          {/* Method 2: Generate APK via PWABuilder (Online 1-click APK) */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-slate-800 text-white text-xs font-bold flex items-center justify-center">
                  2
                </span>
                <h4 className="font-bold text-slate-900 text-sm">
                  Générer le fichier APK téléchargeable (.apk)
                </h4>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                Outil PWABuilder
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Le service en ligne <strong>PWABuilder</strong> analyse l'application et génère un package APK Android signé (.apk) prêt à installer sur n'importe quel smartphone, ainsi qu'un fichier .aab pour le Google Play Store.
            </p>

            {/* PWABuilder Alert & Fix for "manifest description is missing" */}
            <div className="p-3.5 bg-amber-50/90 border border-amber-200 rounded-xl space-y-2.5 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-amber-900">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Pourquoi PWABuilder indique « your manifest description is missing » ?</span>
              </div>
              <p className="text-amber-800 text-[11px] leading-relaxed">
                PWABuilder est un robot externe qui a besoin d'accéder à l'application via internet. Si votre URL est interne ou privée, le robot ne peut pas télécharger le <code>manifest.json</code> et propose un formulaire vide où la description manque.
              </p>
              
              <div className="bg-white/80 p-2.5 rounded-lg border border-amber-200/70 space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-800 flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-emerald-700" />
                  Description officielle du manifest :
                </div>
                <div className="text-[11px] text-slate-600 font-mono bg-slate-50 p-2 rounded border border-slate-200 select-all">
                  {MANIFEST_DESCRIPTION}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyDescription}
                  className="px-2.5 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold rounded-lg text-[11px] flex items-center gap-1 cursor-pointer transition-colors border border-amber-300"
                >
                  {copiedDesc ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedDesc ? 'Description copiée !' : '1. Copier la description'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadManifest}
                  className="px-2.5 py-1.5 bg-white hover:bg-slate-50 text-slate-800 font-semibold rounded-lg text-[11px] flex items-center gap-1 cursor-pointer transition-colors border border-slate-300 shadow-2xs"
                >
                  <Download className="w-3.5 h-3.5 text-slate-600" />
                  <span>2. Télécharger manifest.json</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyManifestJson}
                  className="px-2.5 py-1.5 bg-white hover:bg-slate-50 text-slate-800 font-semibold rounded-lg text-[11px] flex items-center gap-1 cursor-pointer transition-colors border border-slate-300 shadow-2xs"
                >
                  {copiedManifestJson ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedManifestJson ? 'JSON copié !' : '3. Copier tout le JSON'}</span>
                </button>
              </div>

              <p className="text-[11px] text-amber-900/90 italic">
                👉 Dans PWABuilder, cliquez simplement sur <strong>« Edit Your Manifest »</strong> &gt; onglet <strong>« Info »</strong> et collez la description ci-dessus (ou importez le manifest.json téléchargé).
              </p>
            </div>

            <a
              href={pwaBuilderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
            >
              <Package className="w-4 h-4 text-emerald-400" />
              <span>Ouvrir sur PWABuilder avec l'URL actuelle</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </a>
          </div>

          {/* Method 3: Download Android Studio Source Project ZIP */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-slate-800 text-white text-xs font-bold flex items-center justify-center">
                  3
                </span>
                <h4 className="font-bold text-slate-900 text-sm">
                  Compiler directement dans Android Studio
                </h4>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                Projet Gradle Complet
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Téléchargez le projet Android Studio préconfiguré (Kotlin, Gradle, Manifest, Splash et liaison Firebase). Ouvrez-le simplement dans Android Studio et cliquez sur <em>Build &gt; Build APK</em> pour obtenir votre propre <code>app-debug.apk</code> en local !
            </p>

            <button
              onClick={handleDownloadProjectZip}
              disabled={isExportingZip}
              className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
            >
              <FolderArchive className="w-4 h-4 text-emerald-400" />
              <span>
                {isExportingZip ? 'Génération de l’archive...' : 'Télécharger le projet Android Studio (.ZIP)'}
              </span>
              <Download className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Method 4: Flutter Cross-Platform Project ZIP */}
          <div className="p-4 rounded-2xl bg-cyan-50/60 border border-cyan-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-cyan-800 text-white text-xs font-bold flex items-center justify-center">
                  4
                </span>
                <h4 className="font-bold text-slate-900 text-sm">
                  Projet Flutter Complet (Dart / Cross-platform)
                </h4>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-800">
                Flutter 3.x Multiplateforme
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Téléchargez l'application native codée en <strong>Flutter / Dart</strong> (modèles, écrans Planning, AESH, Élèves, Absences, Inscription avec initiales en majuscules et thèmes Material 3). Prête à être exécutée avec <code>flutter run</code> ou compilée en APK avec <code>flutter build apk</code> !
            </p>

            <button
              onClick={handleDownloadFlutterZip}
              disabled={isExportingFlutter}
              className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
            >
              <Layers className="w-4 h-4 text-cyan-200" />
              <span>
                {isExportingFlutter ? 'Génération de l’archive Flutter...' : 'Télécharger le projet Flutter (.ZIP)'}
              </span>
              <Download className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Simulator Toggle */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-800">Tester sans smartphone physique</p>
              <p className="text-[11px] text-slate-500">
                Active le châssis mobile Android sur cet écran
              </p>
            </div>

            <button
              onClick={() => {
                onToggleSimulator();
                onClose();
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isSimulatorActive
                  ? 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                  : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
              }`}
            >
              {isSimulatorActive ? 'Quitter l’émulateur' : 'Lancer l’émulateur'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
