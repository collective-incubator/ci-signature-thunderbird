/* Einzige Stelle mit Einstellungen. Die Client-ID ist nicht geheim. */
globalThis.CI_CONFIG = Object.freeze({
  // OAuth-Client "Thunderbird-Add-on CI-Signatur" (Typ Webanwendung) im GCP-Projekt
  // ci-signature-service, Zielgruppe intern. Weiterleitungs-URI:
  // https://a72aa5e0edc0a3600b1914daac77cac741d86fad.extensions.allizom.org/
  googleClientId: "909772064828-jkl0o0fbp4aj2givu6v4s371v9q5t8sa.apps.googleusercontent.com",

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
