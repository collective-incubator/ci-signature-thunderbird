/* Einzige Stelle mit Einstellungen. Die Client-ID ist nicht geheim. */
globalThis.CI_CONFIG = Object.freeze({
  // OAuth-Client (Typ "Webanwendung") im internen Workspace-Projekt.
  // Weiterleitungs-URI: siehe Einstellungsseite des Add-ons. Leer = Add-on tut nichts.
  googleClientId: "",

  domain: "collective-incubator.de",

  // Nur lesen. Derselbe Scope, mit dem der Dienst schreibt.
  scope: "https://www.googleapis.com/auth/gmail.settings.basic",

  // Pflichtangaben, an denen eine vom Dienst erzeugte Signatur erkannt wird
  // (sigsvc/signatur_generator.py: REGISTER, RWTH_REGISTER).
  markers: ["Amtsgericht Aachen, VR 5845", "Amtsgericht Aachen, HRB 21359"],

  intervalMinutes: 360,
  firstRunDelayMinutes: 1,
  maxBackups: 5,
});
