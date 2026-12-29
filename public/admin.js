const setup = document.getElementById("setup");
const loginForm = document.getElementById("login-form");
const loginStatus = document.getElementById("login-status");
const list = document.getElementById("list");
const rows = document.getElementById("rows");
const count = document.getElementById("count");
const empty = document.getElementById("empty");

function show(el, on) {
  el.hidden = !on;
}

async function loadSession() {
  const response = await fetch("/api/admin/session");
  const data = await response.json();
  if (!data.configured) {
    show(setup, true);
    show(loginForm, false);
    show(list, false);
    return;
  }
  if (data.signedIn) {
    await loadSignups();
    return;
  }
  show(setup, false);
  show(loginForm, true);
  show(list, false);
}

async function loadSignups() {
  const response = await fetch("/api/admin/signups");
  if (response.status === 401) {
    show(loginForm, true);
    show(list, false);
    return;
  }
  const data = await response.json();
  if (!response.ok) {
    loginStatus.textContent = data.error || "Could not load the waitlist.";
    return;
  }
  show(setup, false);
  show(loginForm, false);
  show(list, true);
  count.textContent = data.count === 1 ? "1 signup" : `${data.count} signups`;
  rows.replaceChildren();
  empty.hidden = data.count !== 0;
  for (const signup of data.signups) {
    const tr = document.createElement("tr");
    const email = document.createElement("td");
    const name = document.createElement("td");
    const joined = document.createElement("td");
    email.textContent = signup.email;
    name.textContent = signup.name || "—";
    joined.textContent = new Date(signup.created_at).toLocaleString();
    tr.append(email, name, joined);
    rows.append(tr);
  }
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginStatus.textContent = "";
  const password = document.getElementById("password").value;
  const response = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    loginStatus.textContent = data.error || "Could not sign in.";
    return;
  }
  await loadSignups();
});

document.getElementById("logout").addEventListener("click", async () => {
  await fetch("/api/admin/logout", { method: "POST" });
  show(list, false);
  show(loginForm, true);
});

loadSession().catch(() => {
  loginStatus.textContent = "Could not reach the waitlist.";
  show(loginForm, true);
});
