import { useEffect, useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import {
  applyServiceWorkerUpdate,
  dismissInstallPrompt,
  dismissOfflineReady,
  installApp,
  subscribeToPwaState,
  type PwaState,
} from "../pwa";

const initialState: PwaState = {
  updateAvailable: false,
  offlineReady: false,
  installPromptReady: false,
};

function PwaBanner() {
  const { t } = useLanguage();
  const [pwaState, setPwaState] = useState<PwaState>(initialState);
  const [updateDismissed, setUpdateDismissed] = useState(false);

  useEffect(() => {
    return subscribeToPwaState((nextState) => {
      setPwaState(nextState);
      if (!nextState.updateAvailable) {
        setUpdateDismissed(false);
      }
    });
  }, []);

  const showUpdate = pwaState.updateAvailable && !updateDismissed;
  const showInstall = pwaState.installPromptReady && !showUpdate;
  const showOfflineReady = pwaState.offlineReady && !showUpdate && !showInstall;

  if (!showUpdate && !showInstall && !showOfflineReady) {
    return null;
  }

  return (
    <div className="pwa-banner" role="status" aria-live="polite">
      <div className="pwa-banner__content">
        <strong className="pwa-banner__title">
          {showUpdate ? t.updateTitle : showInstall ? t.installTitle : t.offlineTitle}
        </strong>
        <span className="pwa-banner__message">
          {showUpdate
            ? t.updateMessage
            : showInstall
            ? t.installMessage
            : t.offlineMessage}
        </span>
      </div>
      <div className="pwa-banner__actions">
        {showUpdate ? (
          <>
            <button className="pwa-banner__button pwa-banner__button--primary" onClick={applyServiceWorkerUpdate}>
              {t.refresh}
            </button>
            <button className="pwa-banner__button" onClick={() => setUpdateDismissed(true)}>
              {t.later}
            </button>
          </>
        ) : showInstall ? (
          <>
            <button className="pwa-banner__button pwa-banner__button--primary" onClick={() => void installApp()}>
              {t.install}
            </button>
            <button className="pwa-banner__button" onClick={dismissInstallPrompt}>
              {t.notNow}
            </button>
          </>
        ) : (
          <button className="pwa-banner__button pwa-banner__button--primary" onClick={dismissOfflineReady}>
            {t.gotIt}
          </button>
        )}
      </div>
    </div>
  );
}

export default PwaBanner;
