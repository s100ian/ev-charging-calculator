import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PwaState } from "./pwa";

const DISMISSED_KEY = "pwa_install_dismissed_until";
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

const idleState: PwaState = {
  updateAvailable: false,
  offlineReady: false,
  installPromptReady: false,
};

// pwa.ts keeps its state at module level, so every test loads a fresh copy.
const loadPwa = async () => {
  vi.resetModules();
  const pwa = await import("./pwa");
  const states: PwaState[] = [];
  const unsubscribe = pwa.subscribeToPwaState((state) => states.push(state));

  return { ...pwa, unsubscribe, states, latest: () => states[states.length - 1] };
};

const fireInstallPrompt = () => {
  const prompt = vi.fn().mockResolvedValue(undefined);
  const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt });

  window.dispatchEvent(event);

  return { event, prompt };
};

class FakeWorker extends EventTarget {
  state = "installing";
  postMessage = vi.fn();

  changeState(state: string) {
    this.state = state;
    this.dispatchEvent(new Event("statechange"));
  }
}

class FakeRegistration extends EventTarget {
  waiting: FakeWorker | null = null;
  installing: FakeWorker | null = null;
  update = vi.fn().mockResolvedValue(undefined);

  findUpdate(worker: FakeWorker | null) {
    this.installing = worker;
    this.dispatchEvent(new Event("updatefound"));
  }
}

const stubServiceWorker = (registration: FakeRegistration) => {
  const container = Object.assign(new EventTarget(), {
    controller: null as object | null,
    register: vi.fn().mockResolvedValue(registration),
  });

  Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: container });

  return container;
};

describe("pwa", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-08T12:00:00"));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(navigator, "serviceWorker");
  });

  describe("subscribeToPwaState", () => {
    it("sends the current state immediately and stops after unsubscribing", async () => {
      const { listenForInstallPrompt, states, unsubscribe } = await loadPwa();
      expect(states).toEqual([idleState]);

      unsubscribe();
      listenForInstallPrompt();
      fireInstallPrompt();

      expect(states).toHaveLength(1);
    });
  });

  describe("install prompt", () => {
    it("holds back the browser prompt and shows it on install", async () => {
      const { installApp, latest, listenForInstallPrompt } = await loadPwa();
      listenForInstallPrompt();

      const { event, prompt } = fireInstallPrompt();
      expect(event.defaultPrevented).toBe(true);
      expect(latest().installPromptReady).toBe(true);
      expect(prompt).not.toHaveBeenCalled();

      await installApp();
      expect(prompt).toHaveBeenCalledTimes(1);
      expect(latest().installPromptReady).toBe(false);

      // The browser's prompt can only be used once.
      await installApp();
      expect(prompt).toHaveBeenCalledTimes(1);
    });

    it("withdraws the prompt once the app is installed", async () => {
      const { latest, listenForInstallPrompt } = await loadPwa();
      listenForInstallPrompt();
      fireInstallPrompt();

      window.dispatchEvent(new Event("appinstalled"));

      expect(latest().installPromptReady).toBe(false);
    });

    it("stays dismissed for 30 days, then offers to install again", async () => {
      const first = await loadPwa();
      first.listenForInstallPrompt();
      fireInstallPrompt();
      first.dismissInstallPrompt();

      expect(first.latest().installPromptReady).toBe(false);
      expect(localStorage.getItem(DISMISSED_KEY)).toBe(String(Date.now() + 30 * DAY_MS));

      vi.setSystemTime(Date.now() + 30 * DAY_MS - 1);
      const second = await loadPwa();
      second.listenForInstallPrompt();
      fireInstallPrompt();
      expect(second.latest().installPromptReady).toBe(false);

      vi.setSystemTime(Date.now() + 1);
      const third = await loadPwa();
      third.listenForInstallPrompt();
      fireInstallPrompt();
      expect(third.latest().installPromptReady).toBe(true);
    });

    it("still offers and dismisses when storage throws", async () => {
      const throwError = () => {
        throw new Error("storage unavailable");
      };
      vi.spyOn(Storage.prototype, "getItem").mockImplementation(throwError);
      vi.spyOn(Storage.prototype, "setItem").mockImplementation(throwError);

      const { dismissInstallPrompt, latest, listenForInstallPrompt } = await loadPwa();
      listenForInstallPrompt();
      fireInstallPrompt();
      expect(latest().installPromptReady).toBe(true);

      dismissInstallPrompt();
      expect(latest().installPromptReady).toBe(false);
    });
  });

  describe("service worker", () => {
    const register = async (setUp?: (registration: FakeRegistration) => void) => {
      vi.stubEnv("PROD", true);
      const registration = new FakeRegistration();
      setUp?.(registration);
      const container = stubServiceWorker(registration);
      const pwa = await loadPwa();

      pwa.registerServiceWorker();
      await vi.advanceTimersByTimeAsync(0);

      return { ...pwa, container, registration };
    };

    it("does not register outside production builds", async () => {
      const container = stubServiceWorker(new FakeRegistration());
      const { registerServiceWorker } = await loadPwa();

      registerServiceWorker();

      expect(container.register).not.toHaveBeenCalled();
    });

    it("does nothing in browsers without service workers", async () => {
      vi.stubEnv("PROD", true);
      const { latest, registerServiceWorker } = await loadPwa();

      expect(registerServiceWorker).not.toThrow();
      expect(latest()).toEqual(idleState);
    });

    it("registers once, under the app's base path", async () => {
      const { container, registerServiceWorker } = await register();
      registerServiceWorker();

      const scope = import.meta.env.BASE_URL;
      expect(container.register).toHaveBeenCalledTimes(1);
      expect(container.register).toHaveBeenCalledWith(`${scope}sw.js`, { scope });
    });

    it("survives a failed registration", async () => {
      vi.stubEnv("PROD", true);
      const container = stubServiceWorker(new FakeRegistration());
      container.register.mockRejectedValue(new Error("offline"));
      const { latest, registerServiceWorker } = await loadPwa();

      registerServiceWorker();
      await vi.advanceTimersByTimeAsync(0);

      expect(latest()).toEqual(idleState);
    });

    it("offers an update that was already waiting and activates it once", async () => {
      const worker = new FakeWorker();
      const { applyServiceWorkerUpdate, latest } = await register((registration) => {
        registration.waiting = worker;
      });
      expect(latest().updateAvailable).toBe(true);

      applyServiceWorkerUpdate();
      applyServiceWorkerUpdate();

      expect(worker.postMessage).toHaveBeenCalledTimes(1);
      expect(worker.postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" });
      expect(latest().updateAvailable).toBe(false);
    });

    it("offers an update found while the app is open, once it is installed", async () => {
      const { container, latest, registration } = await register();
      container.controller = {};
      const worker = new FakeWorker();

      registration.findUpdate(worker);
      worker.changeState("activating");
      expect(latest().updateAvailable).toBe(false);

      worker.changeState("installed");
      expect(latest()).toEqual({ ...idleState, updateAvailable: true });
    });

    it("reports offline readiness on the first install until dismissed", async () => {
      const { dismissOfflineReady, latest, registration, states } = await register();
      const worker = new FakeWorker();

      registration.findUpdate(worker);
      worker.changeState("installed");
      expect(latest()).toEqual({ ...idleState, offlineReady: true });

      dismissOfflineReady();
      expect(latest()).toEqual(idleState);

      const updates = states.length;
      dismissOfflineReady();
      expect(states).toHaveLength(updates);
    });

    it("ignores an update event without an installing worker", async () => {
      const { latest, registration } = await register();

      registration.findUpdate(null);

      expect(latest()).toEqual(idleState);
    });

    it("checks for updates every hour", async () => {
      const { registration } = await register();
      expect(registration.update).not.toHaveBeenCalled();

      vi.advanceTimersByTime(2 * HOUR_MS);

      expect(registration.update).toHaveBeenCalledTimes(2);
    });

    it("reloads only once when a new worker takes control", async () => {
      const reload = vi.fn();
      vi.stubGlobal("location", { reload });
      const { container } = await register();

      container.dispatchEvent(new Event("controllerchange"));
      container.dispatchEvent(new Event("controllerchange"));

      expect(reload).toHaveBeenCalledTimes(1);
    });
  });
});
