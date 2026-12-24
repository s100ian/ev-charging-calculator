import { act, fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  applyServiceWorkerUpdate,
  dismissInstallPrompt,
  dismissOfflineReady,
  installApp,
  subscribeToPwaState,
  type PwaState,
} from "../pwa";
import PwaBanner from "./PwaBanner";
import { t } from "../test/language";
import { render } from "../test/render";

vi.mock("../pwa", () => ({
  applyServiceWorkerUpdate: vi.fn(),
  dismissInstallPrompt: vi.fn(),
  dismissOfflineReady: vi.fn(),
  installApp: vi.fn(),
  subscribeToPwaState: vi.fn(),
}));

const unsubscribe = vi.fn();
let listener: (state: PwaState) => void;

const emit = (state: Partial<PwaState>) => {
  act(() => {
    listener({
      updateAvailable: false,
      offlineReady: false,
      installPromptReady: false,
      ...state,
    });
  });
};

const clickButton = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

describe("PwaBanner", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(subscribeToPwaState).mockImplementation((nextListener) => {
      listener = nextListener;
      return unsubscribe;
    });
  });

  it("shows nothing while there is nothing to report", () => {
    render(<PwaBanner />);
    emit({});
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("offers to refresh for an update", () => {
    render(<PwaBanner />);
    emit({ updateAvailable: true });

    expect(screen.getByRole("status")).toHaveTextContent(t.updateTitle);
    clickButton(t.refresh);
    expect(applyServiceWorkerUpdate).toHaveBeenCalledTimes(1);
  });

  it("hides an update after Later, and shows the next one", () => {
    render(<PwaBanner />);
    emit({ updateAvailable: true });

    clickButton(t.later);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(applyServiceWorkerUpdate).not.toHaveBeenCalled();

    emit({ updateAvailable: false });
    emit({ updateAvailable: true });
    expect(screen.getByRole("status")).toHaveTextContent(t.updateTitle);
  });

  it("offers to install the app", () => {
    render(<PwaBanner />);
    emit({ installPromptReady: true });

    expect(screen.getByRole("status")).toHaveTextContent(t.installTitle);
    clickButton(t.install);
    expect(installApp).toHaveBeenCalledTimes(1);
    clickButton(t.notNow);
    expect(dismissInstallPrompt).toHaveBeenCalledTimes(1);
  });

  it("confirms that the app works offline", () => {
    render(<PwaBanner />);
    emit({ offlineReady: true });

    expect(screen.getByRole("status")).toHaveTextContent(t.offlineTitle);
    clickButton(t.gotIt);
    expect(dismissOfflineReady).toHaveBeenCalledTimes(1);
  });

  it("shows one message at a time: update, then install, then offline", () => {
    render(<PwaBanner />);
    emit({ updateAvailable: true, installPromptReady: true, offlineReady: true });
    expect(screen.getByRole("status")).toHaveTextContent(t.updateTitle);

    clickButton(t.later);
    expect(screen.getByRole("status")).toHaveTextContent(t.installTitle);

    emit({ offlineReady: true });
    expect(screen.getByRole("status")).toHaveTextContent(t.offlineTitle);
  });

  it("unsubscribes when removed", () => {
    render(<PwaBanner />).unmount();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });
});
