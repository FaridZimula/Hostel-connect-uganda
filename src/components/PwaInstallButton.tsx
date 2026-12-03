'use client';

import React, { useEffect, useState } from 'react';
import FaIcon from './FaIcon';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __hcDeferredInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

/** Registers /sw.js and captures beforeinstallprompt globally across all pages. */
export function PwaLifecycleManager() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      window.__hcDeferredInstallPrompt = e as BeforeInstallPromptEvent;
      window.dispatchEvent(new Event('hc_pwa_prompt_ready'));
    };

    const handleInstalled = () => {
      window.__hcDeferredInstallPrompt = null;
      window.dispatchEvent(new Event('hc_pwa_installed'));
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  return null;
}

/**
 * Smart Install App button for Android (native 1-tap prompt) & iPhone Safari (clean 2-step guide).
 * Automatically hides itself when already opened as an installed Home Screen app.
 */
export default function PwaInstallButton({
  variant = 'navbar',
  onAfterClick,
}: {
  variant?: 'navbar' | 'mobile-menu';
  onAfterClick?: () => void;
}) {
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [hasNativePrompt, setHasNativePrompt] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const checkStandalone = () => {
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as any).standalone === true;
      setIsInstalled(standalone);
    };

    checkStandalone();

    const ua = window.navigator.userAgent || '';
    const iosDevice = /iPad|iPhone|iPod/.test(ua) || (ua.includes('Mac') && 'ontouchend' in document);
    setIsIos(iosDevice);

    if (window.__hcDeferredInstallPrompt) {
      setHasNativePrompt(true);
    }

    const onPromptReady = () => setHasNativePrompt(true);
    const onInstalled = () => {
      setIsInstalled(true);
      setHasNativePrompt(false);
      setShowGuideModal(false);
    };

    window.addEventListener('hc_pwa_prompt_ready', onPromptReady);
    window.addEventListener('hc_pwa_installed', onInstalled);
    return () => {
      window.removeEventListener('hc_pwa_prompt_ready', onPromptReady);
      window.removeEventListener('hc_pwa_installed', onInstalled);
    };
  }, []);

  if (isInstalled) return null;

  const handleInstallClick = async () => {
    const deferred = window.__hcDeferredInstallPrompt;
    if (deferred) {
      setInstalling(true);
      try {
        await deferred.prompt();
        const choice = await deferred.userChoice;
        if (choice.outcome === 'accepted') {
          window.__hcDeferredInstallPrompt = null;
          setHasNativePrompt(false);
          setIsInstalled(true);
        }
      } catch {
        setShowGuideModal(true);
      } finally {
        setInstalling(false);
      }
      onAfterClick?.();
      return;
    }

    // iPhone Safari or browsers without beforeinstallprompt: show clean 2-step install modal
    setShowGuideModal(true);
  };

  return (
    <>
      {variant === 'mobile-menu' ? (
        <button
          type="button"
          onClick={handleInstallClick}
          disabled={installing}
          className="w-full py-2.5 px-4 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white text-sm font-semibold shadow-sm transition flex items-center justify-center gap-2"
        >
          <FaIcon icon="fa-solid fa-mobile-screen-button" className="text-xs text-[#ffbe00]" />
          <span>{installing ? 'Installing...' : 'Install App'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleInstallClick}
          disabled={installing}
          title="Install Hostel Connect App on your phone"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white text-xs font-semibold shadow-xs transition active:scale-95 whitespace-nowrap shrink-0"
        >
          <FaIcon icon="fa-solid fa-download" className="text-[11px] text-[#ffbe00]" />
          <span>{installing ? 'Installing...' : 'Install App'}</span>
        </button>
      )}

      {/* Clean Android / iPhone Install Instructions Modal (when native prompt isn't available) */}
      {showGuideModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="bg-white w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden font-sans">
            <div className="px-5 py-4 bg-[#0f3a98] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center overflow-hidden shadow-xs shrink-0">
                  <img src="/icon-192.png" alt="Hostel Connect" className="w-7 h-7 object-contain" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold leading-tight">Install Hostel Connect</h3>
                  <p className="text-[11px] text-blue-200">
                    {isIos ? 'iPhone / iPad (Safari)' : 'Android / Chrome'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowGuideModal(false);
                  onAfterClick?.();
                }}
                className="w-8 h-8 rounded-full bg-white hover:bg-blue-50 text-[#0f3a98] flex items-center justify-center shadow-xs transition"
                aria-label="Close install guide"
              >
                <FaIcon icon="fa-solid fa-xmark" className="text-xs text-[#0f3a98]" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {isIos ? (
                <div className="space-y-3 text-xs text-slate-700">
                  <p className="text-slate-500">
                    Add Hostel Connect to your iPhone Home Screen in 2 quick taps:
                  </p>
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-[#f8fafc] border border-slate-200">
                    <span className="w-6 h-6 rounded-full bg-[#0f3a98] text-white text-xs font-bold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <div>
                      Tap the <strong>Share</strong> button{' '}
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-blue-50 text-[#0f3a98] font-semibold">
                        <FaIcon icon="fa-solid fa-arrow-up-from-bracket" className="text-[10px]" />
                      </span>{' '}
                      at the bottom of Safari.
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-[#f8fafc] border border-slate-200">
                    <span className="w-6 h-6 rounded-full bg-[#0f3a98] text-white text-xs font-bold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <div>
                      Scroll down and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 text-xs text-slate-700">
                  <p className="text-slate-500">
                    {hasNativePrompt
                      ? 'Tap Install below to add Hostel Connect to your phone.'
                      : 'Add Hostel Connect to your Android Home Screen in 2 quick taps:'}
                  </p>
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-[#f8fafc] border border-slate-200">
                    <span className="w-6 h-6 rounded-full bg-[#0f3a98] text-white text-xs font-bold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <div>
                      Open in <strong>Chrome</strong> and tap the <strong>⋮ Menu</strong> at the top-right corner.
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-[#f8fafc] border border-slate-200">
                    <span className="w-6 h-6 rounded-full bg-[#0f3a98] text-white text-xs font-bold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <div>
                      Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>) to install it instantly.
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowGuideModal(false);
                  onAfterClick?.();
                }}
                className="w-full py-2.5 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white text-xs font-semibold transition shadow-sm"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

