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

1. Google Cloud Console im Workspace-Projekt öffnen, **Gmail API** aktivieren.
2. Den OAuth-Zustimmungsbildschirm auf **Intern** stellen. Damit ist keine Google-Prüfung nötig,
   auch nicht für den sensiblen Scope.
3. Unter Anmeldedaten einen **OAuth-Client-ID** vom Typ **Webanwendung** anlegen.
4. Das Add-on einmal installieren und die Einstellungsseite öffnen. Dort steht die
   **Weiterleitungs-URI** (`https://<hash>.extensions.allizom.org/`). Der Hash hängt an der
   Add-on-ID und bleibt deshalb auf allen Rechnern gleich. Diese URI beim Client eintragen.
5. Die Client-ID in `config.js` bei `googleClientId` eintragen, dann `./build.ps1` ausführen.

## Installation

- Einzeln: Thunderbird → Add-ons und Themes → Zahnrad → *Add-on aus Datei installieren* →
  `dist/ci-signature-0.1.0.xpi`.
- Für viele Rechner: `policies.json` mit `ExtensionSettings` und `install_url`
  (z. B. auf `cloud.collective-incubator.de`). Unsignierte Add-ons laufen nur, wenn
  `xpinstall.signatures.required` aus ist. Alternativ signiert man es über addons.thunderbird.net
  („nicht gelistet“).

Danach in den Einstellungen des Add-ons einmal **Jetzt abgleichen** drücken und sich bei Google anmelden.

## Entwicklung

```powershell
node --test test/sync.test.cjs   # Abgleich-Logik, 14 Tests
./build.ps1                      # baut dist/ci-signature-<version>.xpi
```

Aufbau: `lib/sync.js` enthält die reine Logik (getestet), `lib/google.js` Anmeldung und
Gmail-API, `background.js` Ablauf, Timer und Nachrichten, `options/` die Einstellungsseite.

## Offen, vor dem Rollout zu prüfen

1. **Noch nicht in Thunderbird gelaufen.** Die Logik ist getestet, Anmeldung und
   `identities.update` noch nicht. Erster Test mit eigenem Konto (Thunderbird 128 ESR).
2. **Stille Anmeldung.** Der Implicit Flow liefert ein Token für eine Stunde und kein Refresh-Token.
   Die Erneuerung im Hintergrund (`prompt=none`) klappt nur, solange das Anmeldefenster
   von Thunderbird noch die Google-Sitzung im Cookie hat. Fällt das häufig aus, wäre der
   nächste Schritt Authorization Code mit PKCE und Refresh-Token. Dafür braucht Google bei
   Web-Clients allerdings das Client-Secret im Add-on.
3. **Bilder beim Senden.** Thunderbird sollte externe Bilder verlinken
   (`mail.compose.attach_http_images` = false, Standard). Mit einer Foto-Variante einmal prüfen.
4. **Nur-Text-Identitäten.** Wenn *Nachrichten im HTML-Format verfassen* aus ist,
   wandelt Thunderbird die Signatur in Text um. Die Einstellungsseite warnt dann.
5. **Lint.** `web-ext lint` ist noch nicht gelaufen.
