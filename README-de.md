# dsh-payroll-audit

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Lokale Schreibschutz-Prüfung, kein Netzwerk, keine Modellaufrufe

![dsh-payroll-audit Tool-Ergebniskarte](docs/assets/dsh-payroll-audit-tool-card-2026-12-13.png)

## Überblick

`dsh-payroll-audit` ist ein lokales Lohnabrechnungs-Prüf-Plugin für DeepSeek Harness. Es liest `.xlsx`-, `.xlsm`- oder `.csv`-Lohnlisten via `dsh-table-ingest` und prüft Beitragsbemessungsgrenzen, Sätze, Versicherungsarten, Brutto-Netto-Abstimmung und kumulierte Einkommensteuer gegen veröffentlichte Parameter für Peking und Shanghai. Es erstellt einen Vier-Zustands-Bericht mit Betragsauswirkungen, Rechtsquellen und expliziter Offenlegung ungeprüfter Punkte (`ungeprüft != konform`).

## Schnellstart

1. Plugin installieren:

```sh
dsh plugin --profile <name> add dsh-payroll-audit
# z. B.: dsh plugin --profile web add dsh-payroll-audit
```

### Nach der Installation zuerst testen

> 用自带样例核对一张工资表，告诉我哪些人不通过、未核验项和参数缺口各有多少。

*(Mitgeliefertes Beispiel: `samples/quickstart/input/payroll-2026-07.csv`)*

2. Minimalkonfiguration (`cordis.patch.yml`, Standard: Peking 2026-07):

```yaml
- insert:
    - id: dsh-payroll-audit
      name: dsh-payroll-audit
```

3. Mit dem 3-Zeilen-Beispiel Peking 2026-07 prüfen:

```sh
node samples/quickstart/run.mjs --check
```

Deinstallieren mit `dsh plugin --profile web remove dsh-payroll-audit`.

## Kernfunktionen

- **Vier-Zustands-Zeilenurteile**: Stuft jede Zeile als `fail`, `review`, `pass_with_gaps` oder `pass` ein. Deaktivierte oder übersprungene Regeln begrenzen die Zeile auf `pass_with_gaps`, damit fehlende Daten nie als konform gelten.
- **Datengesteuerte Regelpakete & Whitelist-AST**: Enthält Peking (`rules/payroll-bj-2026.yaml`, 17 Regeln / 28 abgeleitete Spalten) und Shanghai (`rules/payroll-sh-2026.yaml`, 7 Regeln), ausgewertet per gekapseltem Arithmetik-AST (`round`, `min`, `max`, `nz`, `sum`, `abs`, `bracket_rate`) ohne `eval`.
- **Gültigkeitsfenster & Parameterlücken**: Parameter gelten innerhalb `valid_from`/`valid_to`; fehlende oder `pending`-Einträge werden null (nie 0) und verschieben abhängige Regeln samt Freischaltbedingung in `disabled_rules`.
- **Betragsauswirkungen & prüfbare Zitate**: Jeder Fund meldet den Geldbetrag und eine durch `check:citations` geprüfte `cite` auf städtische Bekanntmachungen sowie STA-Bekanntmachung Nr. 61 (2018).

## Funktionsweise

![dsh-payroll-audit Ablaufdiagramm](docs/assets/dsh-payroll-audit-flow-v5-light.svg)

`payroll_audit` lädt die Lohnliste über `dsh-table-ingest`, berechnet abgeleitete Spalten und aktive Regeln gegen das gewählte Stadt-Parameterpaket und gibt einen Markdown-Bericht mit ungeprüften Punkten und Lücken vor den Zeilenabweichungen aus.

![dsh-payroll-audit Quickstart-Terminalausgabe](docs/assets/quickstart.png)

## Befehle, Tools & UI

Reines Host-Tool-Plugin ohne Slash-Befehle, Web-Routen oder Client-UI-Slots. Registriert 1 schreibgeschütztes Tool:

| Tool | Risikostufe | Beschreibung |
|---|---|---|
| `payroll_audit` | R0 schreibgeschützt | Prüft Lohnlisten gegen Stadt-Regel-/Parameterpakete und liefert einen Vier-Zustands-Markdown-Bericht |

Parameter und Eingabespalten finden Sie in [docs/configuration.md](docs/configuration.md).

## Konfiguration

Konfigurieren Sie `timeoutMs` (Standard `120000`), `rulePackFile` (Standard `rules/payroll-bj-2026.yaml`) und `paramsFile` (Standard `rules/params-110000.yaml`) in `cordis.yml` oder `cordis.patch.yml`. Für Shanghai nutzen Sie `rules/payroll-sh-2026.yaml` und `rules/params-310000.yaml`. Details in [docs/configuration.md](docs/configuration.md).

## Sicherheitsgrenzen, Berechtigungen & bekannte Einschränkungen

- **Schreibgeschützt & offline**: Liest nur die angegebene Tabelle; schreibt nichts zurück, speichert keinen Cache und macht keine Netzwerk- oder Modellaufrufe. Da die Ausgabe im DSH-Sitzungsverlauf landet, beachten Sie vor dem Einreichen echter Lohnlisten Ihre Datenklassifizierungsrichtlinie.
- **Stadt- & Zeitabdeckung**: Enthält Parameter für Peking (`110000`) und Shanghai (`310000`) ab `2026-07`. Regeln ohne Primärquellen-Sätze (3 in Peking, 4 in Shanghai) bleiben deaktiviert und explizit gelistet.
- **Prüfungsumfang**: Toleranz `1.00` CNY (`round_half_up_to_fen`); nur Rechen- und Feldkonsistenzprüfungen, keine korrigierten Lohnlisten, Meldungen oder förmliche Rechtsgutachten.

## Kompatibilität

| Dimension | Anforderung |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| Laufzeitabhängigkeiten | `dsh-table-ingest ^0.2.1` |
| Eingabeformate | `.xlsx` / `.xlsm` / `.csv` (`period` übergeben, falls Spalte `period` fehlt) |

## Erweiterungen & fortgeschrittene Nutzung

- **Stadtwechsel pro Aufruf**: Überschreiben Sie `rulePackFile` und `paramsFile` bei einzelnen `payroll_audit`-Aufrufen für Shanghai oder eigene Stadt-Pakete ohne Profiländerung.
- **Eigene Stadt-Parameterpakete**: Erstellen Sie neue YAML-Dateien nach dem Vorbild von `rules/params-110000.yaml` (`valid_from`/`valid_to`, `next_review_by`, Zitate), um dieselbe Engine zu nutzen.

## FAQ

**Werden fehlende Parameter als null/0 gerechnet?**  
Nein. `pending`- oder abgelaufene Werte werden zu `null`; abhängige Regeln wandern in `disabled_rules` oder `skipped` und begrenzen die Zeile auf `pass_with_gaps`.

**Was, wenn meine Tabelle keine `period`-Spalte enthält?**  
Übergeben Sie `period` (z. B. `2026-07`) explizit beim Tool-Aufruf; fehlt beides, bricht das Tool mit einer klaren Fehlermeldung ab.

**Wie hoch ist der Laufzeitaufwand?**  
Reine lokale Arithmetik ohne Netzwerk oder LLM; Tabellen mit hunderten Zeilen bleiben weit unter dem Standard-Timeout von `120000` ms.

## Ökosystem & Interoperabilität

- Baut auf `dsh-table-ingest` auf und ergänzt `dsh-labor-contract`, `dsh-attendance-check` und `dsh-finclose-workbench` in HR- und Monatsabschluss-Workflows.
- Gesamtkatalog unter [docs/family.md](docs/family.md).

## Entwicklung & Lizenz

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` führt `typecheck`, `vitest`, Zitationsprüfung, README-Sync, Self-Contained- und Lockfile-Prüfung aus. Lizenziert unter [Apache License 2.0](LICENSE); Community-Plugin ohne Verbindung zu DeepSeek.
