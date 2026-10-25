import React, { useState } from 'react';
import { Download, Smartphone, Check, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallBanner: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSModal, setShowIOSModal] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  // If already installed or dismissed, do not show banner
  if (isInstalled || dismissed) {
    return null;
  }

  // Android / Chrome / Edge 1-click install
  if (isInstallable) {
    return (
      <div className="bg-gradient-to-r from-emerald-900 to-teal-900 text-white px-4 py-2.5 shadow-md flex items-center justify-between text-xs border-b border-emerald-700/60 transition-all">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
            <Smartphone className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-white text-xs">Installer AESH Manager sur votre smartphone</p>
            <p className="text-[11px] text-emerald-200 hidden sm:block">
              Accès rapide plein écran depuis votre écran d’accueil et fonctionnement hors-ligne.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={install}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-bold rounded-xl shadow-xs transition-all cursor-pointer text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Installer l’application</span>
          </button>
          <button
            onClick={() => setDismissed(true)}
            className="p-1 text-emerald-300 hover:text-white rounded-lg transition"
            title="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  // iOS Safari flow
  if (isIOS) {
    return (
      <>
        <div className="bg-gradient-to-r from-emerald-900 to-teal-900 text-white px-4 py-2.5 shadow-md flex items-center justify-between text-xs border-b border-emerald-700/60 transition-all">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-white text-xs">Installer sur iPhone / iPad</p>
              <p className="text-[11px] text-emerald-200 hidden sm:block">
                Ajoutez l’application sur votre écran d’accueil iOS sans passer par l’App Store.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowIOSModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-bold rounded-xl shadow-xs transition-all cursor-pointer text-xs"
            >
              <Share className="w-3.5 h-3.5" />
              <span>Comment installer</span>
            </button>
            <button
              onClick={() => setDismissed(true)}
              className="p-1 text-emerald-300 hover:text-white rounded-lg transition"
              title="Fermer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Guide iOS */}
        {showIOSModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <Smartphone className="w-5 h-5 text-emerald-700" />
                  <span>Installation sur iOS</span>
                </h3>
                <button
                  onClick={() => setShowIOSModal(false)}
                  className="p-1 rounded-xl text-slate-400 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 text-xs text-slate-600">
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center shrink-0 text-[11px]">
                    1
                  </span>
                  <span>Dans Safari, appuyez sur le bouton <strong>Partager</strong> <span className="inline-block p-1 bg-slate-100 rounded">⎋</span> (en bas de votre écran).</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center shrink-0 text-[11px]">
                    2
                  </span>
                  <span>Faites défiler vers le bas et touchez <strong>« Sur l'écran d'accueil »</strong> ⊞.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center shrink-0 text-[11px]">
                    3
                  </span>
                  <span>Touchez <strong>Ajouter</strong> en haut à droite. L'icône AESH Manager apparaît sur votre écran !</span>
                </div>
              </div>

              <button
                onClick={() => setShowIOSModal(false)}
                className="w-full py-2.5 bg-emerald-800 hover:bg-emerald-700 text-white font-semibold rounded-xl text-xs transition"
              >
                J'ai compris
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
