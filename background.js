/*
 * Ablauf je Lauf:
 *   Identitaeten lesen -> je CI-Adresse ohne Ergebnis: Google-Token holen und
 *   sendAs lesen (eine Liste deckt alle Aliasse desselben Kontos ab) ->
 *   planUpdates -> alte Signatur sichern -> identities.update.
 * Ohne Nutzeraktion (Timer, Start) nur stille Anmeldung; scheitert sie, steht
 * es im Status, und die Signaturen bleiben, wie sie sind.
 */
"use strict";
const C = globalThis.CI_CONFIG;
const S = globalThis.CISync;
const G = globalThis.CIGoogle;

let running = null;

async function loadState() {
  const s = await browser.storage.local.get(["backups", "paused", "status"]);
  return { backups: s.backups || {}, paused: s.paused || {}, status: s.status || null };
}

async function readIdentities() {
  let list;
  if (browser.identities && browser.identities.list) {
    list = await browser.identities.list();
  } else {
    list = (await browser.accounts.list()).flatMap((a) => a.identities || []);
  }
  return list.map((i) => ({
    id: i.id,
    email: i.email,
    signature: i.signature || "",
    signatureIsPlainText: !!i.signatureIsPlainText,
    composeHtml: i.composeHtml,
  }));
}

async function fetchSendAs(emails, interactive) {
  const sendAsByEmail = new Map();
  const accessErrors = new Map();
  for (const email of emails) {
    if (sendAsByEmail.has(email) || accessErrors.has(email)) continue;
    try {
      let list;
      try {
        list = await G.listSendAs(await G.getToken(email, interactive));
      } catch (e) {
        if (e.code !== 401) throw e;
        G.forgetToken(email);
        list = await G.listSendAs(await G.getToken(email, interactive));
      }
      if (!list.some((e) => e.email === email)) {
        G.forgetToken(email);
        throw new Error("Mit einem anderen Google-Konto angemeldet");
      }
      for (const e of list) sendAsByEmail.set(e.email, e);
    } catch (e) {
      accessErrors.set(email, String(e.message || e));
    }
  }
  return { sendAsByEmail, accessErrors };
}

async function syncOnce({ interactive }) {
  const state = await loadState();
  const identities = await readIdentities();
  const emails = [...new Set(identities.map((i) => S.normEmail(i.email)))]
    .filter((e) => S.isManaged(e, C.domain) && !state.paused[e]);

  const { sendAsByEmail, accessErrors } = await fetchSendAs(emails, interactive);
  const plan = S.planUpdates({
    identities, sendAsByEmail, accessErrors,
    paused: state.paused, domain: C.domain, markers: C.markers,
  });

  const now = new Date().toISOString();
  const results = [];
  for (const p of plan) {
    const r = { identityId: p.identityId, email: p.email, action: p.action, reason: p.reason, warn: p.warn };
    if (p.action === "update") {
      try {
        // Erst sichern, dann schreiben -- wie im Dienst.
        state.backups[p.identityId] = S.pushBackup(state.backups[p.identityId], p.backup, C.maxBackups, now);
        await browser.storage.local.set({ backups: state.backups });
        await browser.identities.update(p.identityId, { signature: p.signature, signatureIsPlainText: false });
        r.reason = "aus Gmail übernommen";
      } catch (e) {
        r.action = "error";
        r.reason = "Schreiben fehlgeschlagen: " + (e.message || e);
      }
    }
    results.push(r);
  }

  const status = { at: now, interactive, results, configured: !!C.googleClientId };
  await browser.storage.local.set({ status });
  return status;
}

function sync(opts) {
  if (!running) running = syncOnce(opts).finally(() => { running = null; });
  return running;
}

async function restore(identityId) {
  const state = await loadState();
  const list = state.backups[identityId] || [];
  if (!list.length) throw new Error("Keine Sicherung vorhanden");
  const [b, ...rest] = list;
  const idn = (await readIdentities()).find((i) => i.id === identityId);
  if (!idn) throw new Error("Identität nicht gefunden");
  await browser.identities.update(identityId, { signature: b.signature, signatureIsPlainText: b.signatureIsPlainText });
  // Aussetzen, sonst schreibt der naechste Lauf sofort wieder drueber.
  state.paused[S.normEmail(idn.email)] = true;
  state.backups[identityId] = rest;
  await browser.storage.local.set({ backups: state.backups, paused: state.paused });
}

async function resume(email) {
  const state = await loadState();
  delete state.paused[S.normEmail(email)];
  await browser.storage.local.set({ paused: state.paused });
}

browser.runtime.onMessage.addListener(async (msg) => {
  switch (msg && msg.cmd) {
    case "sync": return sync({ interactive: true });
    case "status": {
      const s = await loadState();
      const identities = await readIdentities();
      return {
        status: s.status, paused: s.paused,
        backups: Object.fromEntries(Object.entries(s.backups).map(([k, v]) => [k, v.length])),
        identities: identities.filter((i) => S.isManaged(i.email, C.domain)).map((i) => ({ id: i.id, email: i.email })),
        redirectUrl: browser.identity.getRedirectURL(),
        configured: !!C.googleClientId,
      };
    }
    case "restore": await restore(msg.identityId); return { ok: true };
    case "resume": await resume(msg.email); return { ok: true };
  }
});

browser.alarms.onAlarm.addListener((a) => {
  if (a.name === "ci-signature-sync") sync({ interactive: false }).catch(console.error);
});
browser.alarms.create("ci-signature-sync", {
  delayInMinutes: C.firstRunDelayMinutes,
  periodInMinutes: C.intervalMinutes,
});
