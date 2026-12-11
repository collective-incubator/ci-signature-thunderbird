"use strict";
const $ = (id) => document.getElementById(id);
const LABEL = { update: "übernommen", unchanged: "aktuell", skip: "unverändert gelassen", error: "Fehler" };

function el(tag, attrs = {}, text) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text != null) e.textContent = text;
  return e;
}

async function render() {
  const s = await browser.runtime.sendMessage({ cmd: "status" });
  $("setup").hidden = s.configured;
  $("redirect").textContent = s.redirectUrl;
  $("redirect2").textContent = s.redirectUrl;

  const st = s.status;
  $("last").textContent = st
    ? `Letzter Abgleich: ${new Date(st.at).toLocaleString("de-DE")} (${st.interactive ? "von Hand" : "automatisch"})`
    : "Noch kein Abgleich.";

  const byId = new Map((st ? st.results : []).map((r) => [r.identityId, r]));
  const rows = $("rows");
  rows.replaceChildren();
  if (!s.identities.length) {
    const tr = el("tr");
    tr.append(el("td", { colspan: "3", class: "muted" }, "Keine Identität mit dieser Domain in Thunderbird."));
    rows.append(tr);
  }
  for (const idn of s.identities) {
    const r = byId.get(idn.id);
    const email = idn.email.toLowerCase();
    const paused = !!s.paused[email];
    const tr = el("tr");
    tr.append(el("td", {}, idn.email));

    const td = el("td");
    if (paused) {
      td.append(el("span", { class: "badge skip" }, "ausgesetzt"));
    } else if (r) {
      td.append(el("span", { class: "badge " + r.action }, LABEL[r.action] || r.action));
      if (r.reason) td.append(el("div", { class: "muted small" }, r.reason));
      if (r.warn) td.append(el("div", { class: "warn small" }, r.warn));
    } else {
      td.append(el("span", { class: "muted" }, "–"));
    }
    tr.append(td);

    const act = el("td", { class: "actions" });
    if (paused) {
      const b = el("button", {}, "Wieder abgleichen");
      b.onclick = () => run({ cmd: "resume", email });
      act.append(b);
    } else if (s.backups[idn.id]) {
      const b = el("button", { title: "Vorherige Thunderbird-Signatur zurückholen und Abgleich für diese Adresse aussetzen" },
        `Vorherige wiederherstellen (${s.backups[idn.id]})`);
      b.onclick = () => {
        if (confirm(`Vorherige Signatur für ${idn.email} wiederherstellen? Der Abgleich für diese Adresse wird dann ausgesetzt.`)) {
          run({ cmd: "restore", identityId: idn.id });
        }
      };
      act.append(b);
    }
    tr.append(act);
    rows.append(tr);
  }
}

async function run(msg) {
  $("error").hidden = true;
  try {
    await browser.runtime.sendMessage(msg);
  } catch (e) {
    $("error").textContent = String(e.message || e);
    $("error").hidden = false;
  }
  await render();
}

$("sync").onclick = async () => {
  $("sync").disabled = true;
  $("busy").hidden = false;
  try {
    await run({ cmd: "sync" });
  } finally {
    $("sync").disabled = false;
    $("busy").hidden = true;
  }
};

render();
