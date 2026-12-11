# Installationsanleitung CI-Signatur für Thunderbird

Mit dem Add-on bekommst du in Thunderbird dieselbe Vereinssignatur wie in Gmail. Sie
aktualisiert sich von selbst, zum Beispiel bei einem Vorstandswechsel oder einem neuen Titel.

**Du brauchst:**
- Thunderbird 115 oder neuer (*Hilfe → Über Thunderbird*)
- dein Konto `vorname…@collective-incubator.de`, in Thunderbird eingerichtet

## 1 · Herunterladen

Lade beim aktuellen Release unter **Assets** die Datei `ci-signature-<version>.xpi` herunter.
Die Datei **nicht** entpacken und **nicht** doppelklicken.

## 2 · Installieren

1. Thunderbird öffnen, oben rechts **≡ → Add-ons und Themes**.
2. Auf das **Zahnrad** ⚙ neben „Ihre Erweiterungen verwalten“ klicken und dann
   **Add-on aus Datei installieren…** wählen.
3. Die heruntergeladene `.xpi`-Datei auswählen.
4. Thunderbird fragt nach Berechtigungen. Mit **Hinzufügen** bestätigen:
   - *Kontoinformationen lesen* und *Identitäten ändern*: Damit liest das Add-on deine Absenderadressen und setzt ihre Signatur.
   - *Zugriff auf gmail.googleapis.com*: Darüber liest es deine Signatur aus Gmail aus.

## 3 · Einmal anmelden

1. In **Add-ons und Themes** bei **CI-Signatur** auf **…** → **Einstellungen** klicken.
2. **Jetzt abgleichen** drücken.
3. Ein Google-Fenster öffnet sich. Melde dich mit deinem **CI-Konto** an
   (`@collective-incubator.de`, kein privates Gmail) und bestätige den Zugriff.
   Freigegeben wird nur das **Lesen der Signatur-Einstellungen**. Das Add-on liest keine Mails.
4. In der Tabelle steht danach bei deiner Adresse **übernommen** oder **aktuell**.

Ab jetzt gleicht das Add-on alle 6 Stunden selbst ab. Du musst nichts mehr tun.

## 4 · Prüfen

1. **≡ → Konten-Einstellungen** öffnen und dein CI-Konto auswählen.
2. Unter **Signaturtext** sollte die Signatur als HTML stehen, und **HTML verwenden** sollte angehakt sein.
3. Eine neue Mail öffnen. Unten steht jetzt die Vereinssignatur.

Wichtig: Unter **Konten-Einstellungen → Verfassen & Adressieren** muss
**Nachrichten im HTML-Format verfassen** an sein. Sonst verschickt Thunderbird die
Signatur als reinen Text, und Layout und Bild gehen verloren.

## Wenn etwas nicht klappt

| Anzeige in den Einstellungen | Was tun |
|---|---|
| **Anmeldung nötig** | Thunderbird hat die Google-Anmeldung vergessen. **Jetzt abgleichen** drücken und neu anmelden. |
| **Mit einem anderen Google-Konto angemeldet** | Im Google-Fenster das CI-Konto wählen, nicht das private. |
| **Gmail hat keine Signatur** | Für dich gibt es noch keine Vereinssignatur, z. B. weil Telefonnummer oder Titel im Mitgliederverzeichnis fehlen. Melde dich bei der IT. Deine bisherige Signatur bleibt so lange stehen. |
| **trägt keine Pflichtangaben des Vereins** | In deinem Gmail steht eine selbst gebaute Signatur. Das Add-on übernimmt sie absichtlich nicht. Melde dich bei der IT. |
| **Identität verfasst als Nur-Text** | Siehe *Wichtig* unter Schritt 4. |
| Google-Fenster zeigt *Zugriff blockiert* oder *Fehler 400* | Bitte der IT melden, mit einem Screenshot. |

## Alte Signatur zurückholen oder Add-on entfernen

- **Zurückholen:** In den Einstellungen des Add-ons auf **Vorherige wiederherstellen** klicken.
  Danach lässt das Add-on diese Adresse in Ruhe, bis du **Wieder abgleichen** drückst.
- **Entfernen:** Unter **Add-ons und Themes** bei CI-Signatur **…** → **Entfernen** wählen.
  Die zuletzt gesetzte Signatur bleibt in Thunderbird stehen.

## Updates

Thunderbird aktualisiert dieses Add-on nicht von selbst. Wenn die IT ein neues
Release ankündigt, lädst du die neue `.xpi` herunter und installierst sie wie in Schritt 2.
Die Anmeldung und die Sicherungen bleiben dabei erhalten.
