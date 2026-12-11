/*
 * Abgleich-Logik ohne Thunderbird- oder Netzwerkzugriff -- reine Funktionen,
 * damit sie mit `node --test` geprueft werden kann.
 *
 * Grundsatz wie im Signatur-Dienst: niemals raten. Was nicht eindeutig die
 * Vereinssignatur aus Gmail ist, wird nicht geschrieben; die bestehende
 * Thunderbird-Signatur bleibt dann stehen.
 */
(function (root) {
  "use strict";

  function normEmail(s) {
    return String(s || "").trim().toLowerCase();
  }

  function isManaged(email, domain) {
    return normEmail(email).endsWith("@" + normEmail(domain));
  }

  // Die Pflichtangaben sind das einzige Merkmal, das jede vom Dienst erzeugte
  // Signatur sicher traegt (e.V.: VR 5845, Festangestellte: HRB 21359).
  function isOurSignature(html, markers) {
    const s = String(html || "");
    return markers.some((m) => s.includes(m));
  }

  /*
   * identities:    [{id, email, signature, signatureIsPlainText, composeHtml}]
   * sendAsByEmail: Map<email, {signature}> -- nur Adressen, deren Konto gelesen werden konnte
   * accessErrors:  Map<email, string>      -- Anmelde-/Lesefehler je Adresse
   * paused:        {[email]: true}         -- nach "Wiederherstellen" vom Nutzer ausgesetzt
   */
  function planUpdates({ identities, sendAsByEmail, accessErrors, paused, domain, markers }) {
    const out = [];
    for (const idn of identities) {
      const email = normEmail(idn.email);
      const base = { identityId: idn.id, email };
      if (!isManaged(email, domain)) continue;

      if (paused && paused[email]) {
        out.push({ ...base, action: "skip", reason: "ausgesetzt (Signatur wurde von Hand wiederhergestellt)" });
        continue;
      }
      if (accessErrors && accessErrors.has(email)) {
        out.push({ ...base, action: "error", reason: accessErrors.get(email) });
        continue;
      }
      const entry = sendAsByEmail.get(email);
      if (!entry) {
        out.push({ ...base, action: "skip", reason: "Adresse ist in Gmail kein Absender des angemeldeten Kontos" });
        continue;
      }
      const sig = entry.signature || "";
      if (!sig.trim()) {
        out.push({ ...base, action: "skip", reason: "Gmail hat keine Signatur (Klärfall?) – bestehende bleibt" });
        continue;
      }
      if (!isOurSignature(sig, markers)) {
        out.push({ ...base, action: "skip", reason: "Gmail-Signatur trägt keine Pflichtangaben des Vereins – bestehende bleibt" });
        continue;
      }
      const warn = idn.composeHtml === false
        ? "Identität verfasst als Nur-Text – Thunderbird wandelt die Signatur beim Senden in Text um"
        : undefined;
      if ((idn.signature || "") === sig && idn.signatureIsPlainText === false) {
        out.push({ ...base, action: "unchanged", warn });
        continue;
      }
      out.push({
        ...base,
        action: "update",
        signature: sig,
        backup: (idn.signature || "").trim()
          ? { signature: idn.signature, signatureIsPlainText: !!idn.signatureIsPlainText }
          : null,
        warn,
      });
    }
    return out;
  }

  // Neueste Sicherung zuerst; gleiche Sicherung nicht doppelt; hoechstens `max`.
  function pushBackup(list, backup, max, now) {
    const l = Array.isArray(list) ? list.slice() : [];
    if (!backup) return l;
    const top = l[0];
    if (top && top.signature === backup.signature && top.signatureIsPlainText === backup.signatureIsPlainText) {
      return l;
    }
    l.unshift({ ...backup, at: now });
    return l.slice(0, max);
  }

  // Antwort von launchWebAuthFlow (Implicit Flow) auswerten.
  function parseAuthRedirect(redirectUrl, expectedState) {
    const hash = String(redirectUrl).split("#")[1] || "";
    const p = new URLSearchParams(hash);
    if (p.get("error")) throw new Error("Google-Anmeldung: " + p.get("error"));
    if (p.get("state") !== expectedState) throw new Error("Google-Anmeldung: state passt nicht");
    const token = p.get("access_token");
    if (!token) throw new Error("Google-Anmeldung: kein Zugriffstoken");
    const ttl = parseInt(p.get("expires_in") || "0", 10);
    return { token, ttlSeconds: Number.isFinite(ttl) ? ttl : 0 };
  }

  const api = { normEmail, isManaged, isOurSignature, planUpdates, pushBackup, parseAuthRedirect };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CISync = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
