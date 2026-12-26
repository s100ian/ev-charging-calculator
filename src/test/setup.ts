import "@testing-library/jest-dom/vitest";

// jsdom has no modal dialogs
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true;
};
HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
  this.open = false;
  this.dispatchEvent(new Event("close"));
};

// nor scrolling
Element.prototype.scrollTo ??= () => {};

// The browser's language is the one under test
Object.defineProperty(navigator, "languages", {
  configurable: true,
  get: () => [import.meta.env.TEST_LANGUAGE],
});
