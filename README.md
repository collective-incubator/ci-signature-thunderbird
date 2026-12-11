# CI-Signatur für Thunderbird (Prototyp 0.1.0)

Thunderbird-Add-on, das die Signatur aus Gmail in die Thunderbird-Identitäten mit
`@collective-incubator.de` übernimmt. Die Signatur selbst hat der `ci-signature-service`
dort gesetzt.

Hintergrund: Wer Thunderbird per IMAP/SMTP mit dem Google-Konto nutzt, bekommt die
Gmail-Signatur nicht. Gmail setzt sie nur beim Senden aus der Weboberfläche ein.

## Grundidee (Variante A)

```
ci-signature-service ──sendAs.update──▶ Gmail ◀──sendAs.list (nur lesen)── Add-on ──identities.update──▶ Thunderbird
```

- **Am Dienst ändert sich nichts.** Die VM bleibt nur-schreibend und von außen nicht erreichbar.
- **Eine Quelle bleibt eine Quelle.** Thunderbird zeigt genau das, was in Gmail steht.
- Gmail speichert die Bild-URLs unverändert (`cloud.collective-incubator.de/…?v=…`). Geprüft
  an einer aus Gmail verschickten Mail vom 09.12.2026. `googleusercontent` taucht nur
  auf, wenn eine Mail in Gmail angezeigt wird.

## Verhalten

| Lage | Was das Add-on tut |
|---|---|
| Gmail-Signatur trägt die Pflichtangaben (`Amtsgericht Aachen, VR 5845` oder `… HRB 21359`) und weicht von Thunderbird ab | alte Thunderbird-Signatur lokal sichern, dann übernehmen (HTML) |
| gleich | nichts |
| Gmail-Signatur leer (Klärfall, nicht im Roster) | nichts, die bestehende bleibt („niemals raten“) |
| Gmail-Signatur ohne Pflichtangaben (selbst gebaut) | nichts |
| Adresse nicht als Absender im angemeldeten Google-Konto | nichts, Hinweis im Status |
| Anmeldung im Hintergrund scheitert | nichts, Hinweis „Jetzt abgleichen“ |
| Person stellt ihre alte Signatur wieder her | Abgleich für diese Adresse ausgesetzt, bis „Wieder abgleichen“ |

- Abgleich eine Minute nach dem Start, dann alle 6 Stunden, und von Hand über die Einstellungsseite.
- Ein Google-Konto deckt alle seine Absenderadressen ab. Ein Abruf genügt also für die
  Hauptadresse und alle Aliasse.
- Gesichert werden bis zu 5 frühere Thunderbird-Signaturen je Identität, in `storage.local`.
- Tokens liegen nur im Speicher und werden nie gespeichert. Scope `gmail.settings.basic`,
  nur zum Lesen von `sendAs`. Das Add-on liest keine Mails.

## Einrichtung (einmalig, Google-Admin)

**Erledigt am 11.12.2026.** Im GCP-Projekt `ci-signature-service`:
- Google Auth Platform: App „CI-Signatur für Thunderbird“, Zielgruppe **Intern**,
  Support `it@`, Kontakt `it-admin@`
- Client „Thunderbird-Add-on CI-Signatur“ (Webanwendung),
  ID `909772064828-jkl0o0fbp4aj2givu6v4s371v9q5t8sa.apps.googleusercontent.com`

Das Client-Secret wird nicht gebraucht und steht nirgends. Für einen Neuaufbau:

1. Google Cloud Console im Workspace-Projekt öffnen, **Gmail API** aktivieren.
2. Den OAuth-Zustimmungsbildschirm auf **Intern** stellen. Damit ist keine Google-Prüfung nötig,
   auch nicht für den sensiblen Scope.
3. Unter Anmeldedaten einen **OAuth-Client-ID** vom Typ **Webanwendung** anlegen.
4. Beim Client diese **Weiterleitungs-URI** eintragen:
   `https://a72aa5e0edc0a3600b1914daac77cac741d86fad.extensions.allizom.org/`
   Das ist der SHA-1-Hash der Add-on-ID `ci-signature@collective-incubator.de`. Er bleibt auf
   allen Rechnern gleich, und die Einstellungsseite des Add-ons zeigt ihn zur Kontrolle an.
5. Die Client-ID in `config.js` bei `googleClientId` eintragen, dann `./build.ps1` ausführen.

## Installation

Anleitung für Mitglieder: [`INSTALL.md`](INSTALL.md). Sie hängt auch an jedem Release.

Für viele Rechner auf einmal: `policies.json` mit `ExtensionSettings` und einer `install_url`.

## Release

```powershell
# Version in manifest.json erhöhen, committen, dann:
git tag v0.1.0
git push origin v0.1.0
```

Der Workflow `.github/workflows/release.yml` prüft Folgendes und bricht sonst ab:
- Tag und Version in `manifest.json` stimmen überein.
- Die Client-ID ist gesetzt.
- Tests und `web-ext lint` laufen durch.

Danach baut er das `.xpi` und legt ein GitHub-Release an. Daran hängen das `.xpi`,
`SHA256SUMS.txt` und `INSTALL.md`, und die Anleitung steht zusätzlich im Release-Text.
Bei jedem Push auf `main` laufen Tests und Lint außerdem in `ci.yml`.

## Entwicklung

```powershell
node --test test/sync.test.cjs   # Abgleich-Logik, 14 Tests
./build.ps1                      # baut dist/ci-signature-<version>.xpi
```

Aufbau: `lib/sync.js` enthält die reine Logik (getestet), `lib/google.js` Anmeldung und
Gmail-API, `background.js` Ablauf, Timer und Nachrichten, `options/` die Einstellungsseite.

## Offen, vor dem Rollout zu prüfen

1. **Erster Test am 11.12.2026 bestanden.** Installation, interaktive Google-Anmeldung,
   `identities.update` und Versand haben funktioniert. Die Testmail enthielt die Foto-Signatur mit
   verlinktem Bild (`src="https://cloud.collective-incubator.de/…"`) ohne Bild-Anhang, dazu die
   Pflichtangaben und einen automatisch erzeugten Textteil.
2. **Stille Anmeldung.** Der Implicit Flow liefert ein Token für eine Stunde und kein Refresh-Token.
   Die Erneuerung im Hintergrund (`prompt=none`) klappt nur, solange das Anmeldefenster
   von Thunderbird noch die Google-Sitzung im Cookie hat. Fällt das häufig aus, wäre der
   nächste Schritt Authorization Code mit PKCE und Refresh-Token. Dafür braucht Google bei
   Web-Clients allerdings das Client-Secret im Add-on.
3. **Bilder beim Senden.** Geprüft (siehe 1): Thunderbird verlinkt das Bild nur und hängt es nicht an.
4. **Nur-Text-Identitäten.** Wenn *Nachrichten im HTML-Format verfassen* aus ist,
   wandelt Thunderbird die Signatur in Text um. Die Einstellungsseite warnt dann.
5. **Updates.** Es gibt keine `update_url`, Updates kommen also nur von Hand. Automatische
   Updates bräuchten eine öffentlich erreichbare `updates.json`.
