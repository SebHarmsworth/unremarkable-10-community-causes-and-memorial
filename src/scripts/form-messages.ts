// Optional: show our own message (data-error) instead of the browser's "fill in this field".
// Forms use native validation (required, type="email"), so without JavaScript the browser's
// own messages show and the form still submits. Both form sections import this, so skip fields
// already set up.
document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("form [data-error]").forEach((field) => {
  if (field.dataset.errorReady) return;
  field.dataset.errorReady = "true";
  field.addEventListener("invalid", () => field.setCustomValidity(field.dataset.error || ""));
  field.addEventListener("input", () => field.setCustomValidity(""));
});

// Optional: stop a second press on Send from sending the message twice, and say that it's on its
// way. The button stays focusable, so the keyboard position isn't lost. The form unlocks when the
// page is shown again (the Back button) and after 30 seconds, in case the browser gave up or the
// visitor stopped the page loading.
const SLOW_AFTER = 30_000;
document.querySelectorAll<HTMLFormElement>("form[data-sending]").forEach((form) => {
  if (form.dataset.sendReady) return;
  form.dataset.sendReady = "true";
  const button = form.querySelector<HTMLButtonElement>("button[type=submit]");
  const status = form.querySelector<HTMLElement>("[data-send-status]");
  let sending = false;
  let timer: number | undefined;

  const unlock = (message = "") => {
    window.clearTimeout(timer);
    sending = false;
    button?.removeAttribute("aria-disabled");
    if (status) status.textContent = message;
  };

  form.addEventListener("submit", (event) => {
    if (sending) {
      event.preventDefault();
      return;
    }
    sending = true;
    button?.setAttribute("aria-disabled", "true");
    if (status) status.textContent = form.dataset.sending || "";
    timer = window.setTimeout(() => unlock(form.dataset.slow), SLOW_AFTER);
  });
  window.addEventListener("pageshow", (event) => { if (event.persisted) unlock(); });
});
