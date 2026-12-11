/*
 * Google-Anmeldung (OAuth Implicit Flow ueber identity.launchWebAuthFlow) und
 * Lesen der Send-As-Eintraege. Token liegen nur im Speicher des Hintergrund-
 * skripts, nie in storage.
 */
(function () {
  "use strict";
  const C = globalThis.CI_CONFIG;
  const { parseAuthRedirect, normEmail } = globalThis.CISync;
  const tokens = new Map(); // loginHint -> {token, expiresAt}

  function randomState() {
    const b = new Uint8Array(16);
    crypto.getRandomValues(b);
    return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  }

  async function getToken(loginHint, interactive) {
    const hint = normEmail(loginHint);
    const cached = tokens.get(hint);
    if (cached && cached.expiresAt - Date.now() > 60_000) return cached.token;
    if (!C.googleClientId) throw new Error("Google-Client-ID fehlt in config.js");

    const state = randomState();
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.search = new URLSearchParams({
      client_id: C.googleClientId,
      response_type: "token",
      redirect_uri: browser.identity.getRedirectURL(),
      scope: C.scope,
      login_hint: hint,
      hd: C.domain,
      state,
      ...(interactive ? {} : { prompt: "none" }),
    }).toString();

    let redirect;
    try {
      redirect = await browser.identity.launchWebAuthFlow({ url: url.toString(), interactive });
    } catch (e) {
      throw new Error(interactive
        ? "Google-Anmeldung abgebrochen oder fehlgeschlagen"
        : "Anmeldung nötig – in den Einstellungen „Jetzt abgleichen“ drücken");
    }
    const { token, ttlSeconds } = parseAuthRedirect(redirect, state);
    tokens.set(hint, { token, expiresAt: Date.now() + ttlSeconds * 1000 });
    return token;
  }

  function forgetToken(loginHint) {
    tokens.delete(normEmail(loginHint));
  }

  async function listSendAs(token) {
    const r = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/settings/sendAs", {
      headers: { Authorization: "Bearer " + token },
      cache: "no-store",
    });
    if (r.status === 401) {
      const e = new Error("Token abgelaufen");
      e.code = 401;
      throw e;
    }
    if (!r.ok) throw new Error("Gmail-API antwortet " + r.status);
    const body = await r.json();
    return (body.sendAs || []).map((e) => ({
      email: normEmail(e.sendAsEmail),
      signature: e.signature || "",
      isDefault: !!e.isDefault,
    }));
  }

  globalThis.CIGoogle = { getToken, forgetToken, listSendAs };
})();
