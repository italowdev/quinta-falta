window.FM = window.FM || {};

(function () {
  function isTauri() {
    return typeof window !== "undefined" && Boolean(window.__TAURI__ || window.__TAURI_INTERNALS__);
  }

  function isMobileApp() {
    if (typeof window === "undefined") return false;
    if (window.Capacitor && typeof window.Capacitor.isNativePlatform === "function" && window.Capacitor.isNativePlatform()) {
      return true;
    }
    if (isTauri() && typeof navigator !== "undefined" && /Android|iPhone|iPad/i.test(navigator.userAgent || "")) {
      return true;
    }
    if (typeof location !== "undefined" && location.search && location.search.includes("mobileApp=1")) {
      return true;
    }
    return false;
  }

  function getTauriWindow() {
    try {
      if (window.__TAURI__ && window.__TAURI__.window && window.__TAURI__.window.getCurrentWindow) {
        return window.__TAURI__.window.getCurrentWindow();
      }
    } catch (_) {}
    return null;
  }

  async function toggleFullscreen() {
    const win = getTauriWindow();
    if (win) {
      try {
        const cur = await win.isFullscreen();
        await win.setFullscreen(!cur);
        updateFullscreenButton(!cur);
        return !cur;
      } catch (err) {
        console.warn("Erro ao alternar tela cheia no Tauri:", err);
      }
    }

    // Fallback nativo para navegadores Web
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        updateFullscreenButton(true);
        return true;
      }
      await document.exitFullscreen();
      updateFullscreenButton(false);
      return false;
    } catch (_) {
      return false;
    }
  }

  function updateFullscreenButton(isFs) {
    const btn = document.getElementById("btn-toggle-fullscreen");
    if (!btn) return;
    btn.textContent = isFs ? "Sair Tela Cheia" : "Tela Cheia";
    btn.title = "Alternar modo Tela Cheia (F11)";
  }

  function isTypingTarget(el) {
    if (!el) return false;
    const tag = (el.tagName || "").toUpperCase();
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
  }

  function initKeyboardShortcuts() {
    window.addEventListener("keydown", (e) => {
      if (e.key === "F11") {
        e.preventDefault();
        toggleFullscreen();
        return;
      }

      if (isTypingTarget(document.activeElement)) return;
      if (document.getElementById("j-mg-overlay")) return; // Minigame controla Space/Enter

      if (e.key === "Escape") {
        const playModal = document.getElementById("qf-play-modal");
        if (playModal) {
          playModal.remove();
          return;
        }
        const propOverlay = document.getElementById("fm-proposal-overlay");
        if (propOverlay) {
          propOverlay.remove();
          return;
        }
        const evBtn = document.querySelector("#fm-event-overlay .btn-primary");
        if (evBtn) evBtn.click();
        return;
      }

      if (e.code === "Space") {
        const playBtn = document.getElementById("btn-toggle-play");
        if (playBtn) {
          e.preventDefault();
          playBtn.click();
        }
        return;
      }

      if (e.key === "m" || e.key === "M") {
        const soundBtn = document.getElementById("btn-toggle-sound");
        if (soundBtn) soundBtn.click();
        return;
      }

      if (e.key === "1" || e.key === "2" || e.key === "3") {
        const map = { "1": "rapida", "2": "normal", "3": "detalhada" };
        const modeBtn = document.querySelector(`[data-watch-mode="${map[e.key]}"]`);
        if (modeBtn) modeBtn.click();
      }
    });
  }

  function init() {
    if (typeof document === "undefined") return;
    if (isMobileApp()) {
      document.body.classList.add("is-mobile-app");
    } else if (isTauri()) {
      document.body.classList.add("is-desktop");
    }

    const fsBtn = document.getElementById("btn-toggle-fullscreen");
    if (fsBtn) {
      fsBtn.addEventListener("click", () => toggleFullscreen());
    }

    document.addEventListener("fullscreenchange", () => {
      updateFullscreenButton(Boolean(document.fullscreenElement));
    });

    initKeyboardShortcuts();
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", init);
    } else {
      init();
    }
  }

  window.FM.Desktop = {
    isTauri,
    isMobileApp,
    toggleFullscreen
  };
})();
