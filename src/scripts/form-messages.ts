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
