const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("../lib/sync.js");

const DOMAIN = "collective-incubator.de";
const MARKERS = ["Amtsgericht Aachen, VR 5845", "Amtsgericht Aachen, HRB 21359"];
const SIG = '<table><tr><td>Luiza</td></tr><tr><td>Registergericht: Amtsgericht Aachen, VR 5845</td></tr></table>';

function plan(identities, entries, extra = {}) {
  return S.planUpdates({
    identities,
    sendAsByEmail: new Map(Object.entries(entries)),
    accessErrors: extra.accessErrors || new Map(),
    paused: extra.paused || {},
    domain: DOMAIN,
    markers: MARKERS,
  });
}

test("fremde Domains werden ignoriert", () => {
  assert.deepEqual(plan([{ id: "i1", email: "x@gmail.com", signature: "" }], {}), []);
});

test("neue Signatur wird geschrieben und alte gesichert", () => {
  const r = plan([{ id: "i1", email: "A@Collective-Incubator.de", signature: "Gruss A", signatureIsPlainText: true }],
    { "a@collective-incubator.de": { signature: SIG } });
  assert.equal(r[0].action, "update");
  assert.equal(r[0].signature, SIG);
  assert.deepEqual(r[0].backup, { signature: "Gruss A", signatureIsPlainText: true });
});

test("leere alte Signatur braucht keine Sicherung", () => {
  const r = plan([{ id: "i1", email: "a@collective-incubator.de", signature: "" }],
    { "a@collective-incubator.de": { signature: SIG } });
  assert.equal(r[0].backup, null);
});

test("gleiche HTML-Signatur ist unveraendert", () => {
  const r = plan([{ id: "i1", email: "a@collective-incubator.de", signature: SIG, signatureIsPlainText: false }],
    { "a@collective-incubator.de": { signature: SIG } });
  assert.equal(r[0].action, "unchanged");
});

test("gleicher Text, aber als Nur-Text markiert, wird neu geschrieben", () => {
  const r = plan([{ id: "i1", email: "a@collective-incubator.de", signature: SIG, signatureIsPlainText: true }],
    { "a@collective-incubator.de": { signature: SIG } });
  assert.equal(r[0].action, "update");
});

test("leere Gmail-Signatur: nichts anfassen", () => {
  const r = plan([{ id: "i1", email: "a@collective-incubator.de", signature: "alt" }],
    { "a@collective-incubator.de": { signature: "" } });
  assert.equal(r[0].action, "skip");
});

test("Gmail-Signatur ohne Pflichtangaben: nichts anfassen", () => {
  const r = plan([{ id: "i1", email: "a@collective-incubator.de", signature: "alt" }],
    { "a@collective-incubator.de": { signature: "<b>Meine eigene</b>" } });
  assert.equal(r[0].action, "skip");
  assert.match(r[0].reason, /Pflichtangaben/);
});

test("Festangestellten-Variante (HRB) wird erkannt", () => {
  const r = plan([{ id: "i1", email: "a@collective-incubator.de", signature: "" }],
    { "a@collective-incubator.de": { signature: "x Amtsgericht Aachen, HRB 21359 y" } });
  assert.equal(r[0].action, "update");
});

test("Adresse nicht im sendAs des Kontos", () => {
  const r = plan([{ id: "i1", email: "b@collective-incubator.de", signature: "" }], {});
  assert.equal(r[0].action, "skip");
});

test("Anmeldefehler wird je Adresse gemeldet", () => {
  const r = plan([{ id: "i1", email: "a@collective-incubator.de" }], {},
    { accessErrors: new Map([["a@collective-incubator.de", "Anmeldung nötig"]]) });
  assert.equal(r[0].action, "error");
  assert.equal(r[0].reason, "Anmeldung nötig");
});

test("ausgesetzte Adresse wird nicht ueberschrieben", () => {
  const r = plan([{ id: "i1", email: "a@collective-incubator.de", signature: "alt" }],
    { "a@collective-incubator.de": { signature: SIG } }, { paused: { "a@collective-incubator.de": true } });
  assert.equal(r[0].action, "skip");
});

test("Nur-Text-Identitaet bekommt Warnung", () => {
  const r = plan([{ id: "i1", email: "a@collective-incubator.de", signature: "", composeHtml: false }],
    { "a@collective-incubator.de": { signature: SIG } });
  assert.ok(r[0].warn);
});

test("pushBackup: neueste zuerst, keine Doppelten, begrenzt", () => {
  let l = [];
  l = S.pushBackup(l, { signature: "a", signatureIsPlainText: true }, 2, "t1");
  l = S.pushBackup(l, { signature: "a", signatureIsPlainText: true }, 2, "t2");
  assert.equal(l.length, 1);
  l = S.pushBackup(l, { signature: "b", signatureIsPlainText: false }, 2, "t3");
  l = S.pushBackup(l, { signature: "c", signatureIsPlainText: false }, 2, "t4");
  assert.deepEqual(l.map((x) => x.signature), ["c", "b"]);
  assert.deepEqual(S.pushBackup(l, null, 2, "t5"), l);
});

test("parseAuthRedirect", () => {
  const ok = S.parseAuthRedirect("https://x.extensions.allizom.org/#access_token=T&expires_in=3599&state=s1", "s1");
  assert.deepEqual(ok, { token: "T", ttlSeconds: 3599 });
  assert.throws(() => S.parseAuthRedirect("https://x/#access_token=T&state=zz", "s1"), /state/);
  assert.throws(() => S.parseAuthRedirect("https://x/#error=interaction_required&state=s1", "s1"), /interaction_required/);
  assert.throws(() => S.parseAuthRedirect("https://x/#state=s1", "s1"), /kein Zugriffstoken/);
});
