const form = document.getElementById("waitlist-form");
const status = document.getElementById("form-status");

function setStatus(message, kind) {
  status.textContent = message;
  status.dataset.kind = kind || "";
}

if (new URLSearchParams(location.search).get("joined") === "1") {
  setStatus("You are on the list. We will write when the collection opens.", "ok");
}

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = form.querySelector("button");
  const data = new FormData(form);
  const email = String(data.get("email") || "").trim();
  if (!email) {
    setStatus("Please enter your email address.", "error");
    document.getElementById("email")?.focus();
    return;
  }

  button.disabled = true;
  setStatus("Saving your place…", "");

  try {
    const response = await fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        email,
        name: String(data.get("name") || "").trim(),
        company: String(data.get("company") || ""),
      }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload.ok) {
      const message = typeof payload.error === "string"
        ? payload.error
        : payload.error?.message || "Please try again in a moment.";
      setStatus(message, "error");
      button.disabled = false;
      return;
    }
    form.reset();
    button.disabled = false;
    setStatus("You are on the list. We will write when the collection opens.", "ok");
  } catch {
    setStatus("Please check your connection and try again.", "error");
    button.disabled = false;
  }
});
