import React, { useEffect, useRef, useState } from "react";
import { useLanguage } from "../context/LanguageContext";

const TAPS_TO_SHOW = 5;
const MAX_TAP_GAP_MS = 500;
/** Also the length of the animation in App.css. */
const TOAST_MS = 3000;

/** The page title. Five quick taps on it show the version for a moment. */
const AppTitle: React.FC = () => {
  const { t } = useLanguage();
  const taps = useRef({ count: 0, lastAt: 0 });
  // Counts the times the toast was shown, so that showing it again restarts it
  const [showing, setShowing] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (showing === 0) return;

    const timer = setTimeout(() => setIsVisible(false), TOAST_MS);
    return () => clearTimeout(timer);
  }, [showing]);

  const handleTap = () => {
    const now = Date.now();
    const isQuick = now - taps.current.lastAt <= MAX_TAP_GAP_MS;
    const count = isQuick ? taps.current.count + 1 : 1;

    if (count === TAPS_TO_SHOW) {
      setShowing((previous) => previous + 1);
      setIsVisible(true);
    }
    taps.current = { count: count % TAPS_TO_SHOW, lastAt: now };
  };

  return (
    <>
      <h1 className="app-title" onClick={handleTap}>
        {t.appTitle}
      </h1>
      {/* Always present, so that screen readers announce the text put in it */}
      <div className="version-toast" role="status" data-testid="version-toast">
        {isVisible && (
          <span key={showing} className="version-toast__label">
            {t.version(__APP_VERSION__)}
          </span>
        )}
      </div>
    </>
  );
};

export default AppTitle;
