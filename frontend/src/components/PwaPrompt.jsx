import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { LuRefreshCw, LuX } from 'react-icons/lu';
import toast from 'react-hot-toast';

// Enregistre le Service Worker (Workbox) et propose la mise à jour
// quand une nouvelle version de l'application est disponible.
export default function PwaPrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError(error) {
      console.error("[PWA] Échec de l'enregistrement du Service Worker :", error);
    },
  });

  useEffect(() => {
    if (!offlineReady) return;
    toast.success("SmartAgri est prêt à fonctionner hors ligne.", { id: 'pwa-offline-ready' });
    setOfflineReady(false);
  }, [offlineReady, setOfflineReady]);

  if (!needRefresh) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 right-4 z-[60] max-w-sm bg-white border border-slate-200 shadow-xl rounded-xl p-4 flex items-start gap-3"
    >
      <div className="w-9 h-9 rounded-lg bg-[#DCFCE7] text-[#166534] flex items-center justify-center shrink-0">
        <LuRefreshCw className="w-4 h-4" />
      </div>
      <div className="flex-1">
        <p className="text-sm font-semibold text-slate-900">Nouvelle version disponible</p>
        <p className="text-xs text-slate-500 mt-0.5">Rechargez pour profiter des dernières améliorations.</p>
        <button
          type="button"
          onClick={() => updateServiceWorker(true)}
          className="mt-2.5 px-3 py-1.5 rounded-lg bg-[#166534] hover:bg-[#15803D] text-white text-xs font-semibold"
        >
          Mettre à jour
        </button>
      </div>
      <button
        type="button"
        onClick={() => setNeedRefresh(false)}
        className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
        aria-label="Plus tard"
      >
        <LuX className="w-4 h-4" />
      </button>
    </div>
  );
}
