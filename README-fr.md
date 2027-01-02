# dsh-payroll-audit

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Audit local en lecture seule, sans réseau ni appel de modèle

![Capture de la carte de résultat dsh-payroll-audit](docs/assets/dsh-payroll-audit-tool-card-2026-12-13.png)

## Présentation

`dsh-payroll-audit` est un plugin local d'audit de paie pour DeepSeek Harness. Il lit les feuilles `.xlsx`, `.xlsm` ou `.csv` via `dsh-table-ingest` et contrôle assiettes de cotisation, taux, garanties, rapprochement brut-net et retenue cumulée d'impôt sur le revenu selon les paramètres publiés de Pékin et Shanghai, produisant un rapport à quatre états avec montants d'impact, références réglementaires et divulgation explicite des points non vérifiés (`non vérifié != conforme`).

## Démarrage rapide

1. Installer le plugin :

```sh
dsh plugin --profile <name> add dsh-payroll-audit
# ex. : dsh plugin --profile web add dsh-payroll-audit
```

### Premier essai après installation

> 用自带样例核对一张工资表，告诉我哪些人不通过、未核验项和参数缺口各有多少。

*(Échantillon fourni : `samples/quickstart/input/payroll-2026-07.csv`)*

2. Configuration minimale (`cordis.patch.yml`, règles Pékin 2026-07 par défaut) :

```yaml
- insert:
    - id: dsh-payroll-audit
      name: dsh-payroll-audit
```

3. Vérifier avec l'échantillon Pékin 2026-07 de 3 lignes :

```sh
node samples/quickstart/run.mjs --check
```

Désinstallation : `dsh plugin --profile web remove dsh-payroll-audit`.

## Capacités principales

- **Verdicts de ligne à quatre états** : Classe chaque ligne en `fail`, `review`, `pass_with_gaps` ou `pass`. Toute règle désactivée ou ignorée plafonne la ligne à `pass_with_gaps` afin que les données manquantes ne passent jamais pour conformes.
- **Packs de règles et AST en liste blanche** : Embarque Pékin (`rules/payroll-bj-2026.yaml`, 17 règles / 28 colonnes dérivées) et Shanghai (`rules/payroll-sh-2026.yaml`, 7 règles), évalués via un AST arithmétique isolé (`round`, `min`, `max`, `nz`, `sum`, `abs`, `bracket_rate`) sans `eval`.
- **Fenêtres de validité et lacunes de paramètres** : Résolution dans `valid_from`/`valid_to` ; les entrées manquantes ou `pending` valent null (jamais zéro) et déplacent les règles dépendantes dans `disabled_rules` avec leurs conditions de déblocage.
- **Montants d'impact et citations vérifiables** : Chaque anomalie fournit l'impact financier et une `cite` vérifiée par `check:citations` pointant vers les avis municipaux et l'Annonce STA n° 61 (2018).

## Fonctionnement

![Diagramme de flux dsh-payroll-audit](docs/assets/dsh-payroll-audit-flow-v5-light.svg)

`payroll_audit` charge la feuille via `dsh-table-ingest`, évalue les colonnes dérivées et règles actives avec le pack de la ville choisie, puis rend un rapport Markdown présentant les points non vérifiés et lacunes avant les écarts par ligne.

![Sortie terminal quickstart de dsh-payroll-audit](docs/assets/quickstart.png)

## Commandes, outils et interface

Plugin d'outil côté hôte uniquement, sans commande slash, route web ni panneau UI. Il enregistre 1 outil en lecture seule :

| Outil | Niveau de risque | Description |
|---|---|---|
| `payroll_audit` | R0 lecture seule | Audite les feuilles de paie selon les packs municipaux et produit un rapport Markdown à quatre états |

Consultez [docs/configuration.md](docs/configuration.md) pour les paramètres et colonnes attendues.

## Configuration

Configurez `timeoutMs` (par défaut `120000`), `rulePackFile` (par défaut `rules/payroll-bj-2026.yaml`) et `paramsFile` (par défaut `rules/params-110000.yaml`) via `cordis.yml` ou `cordis.patch.yml`. Pour Shanghai, utilisez `rules/payroll-sh-2026.yaml` et `rules/params-310000.yaml`. Voir [docs/configuration.md](docs/configuration.md).

## Limites de sécurité, permissions et restrictions connues

- **Lecture seule et hors ligne** : Lit uniquement le fichier indiqué ; n'écrit rien, ne met rien en cache et n'effectue aucun appel réseau ou modèle. La sortie entrant dans l'historique de session DSH, appliquez votre politique de classification avant d'utiliser des paies réelles.
- **Couverture villes et périodes** : Paramètres de Pékin (`110000`) et Shanghai (`310000`) effectifs à partir de `2026-07`. Les règles sans taux primaires (3 à Pékin, 4 à Shanghai) sont désactivées et listées explicitement.
- **Portée d'audit** : Tolérance de `1.00` CNY (`round_half_up_to_fen`) ; contrôles arithmétiques et de cohérence uniquement, sans génération de bulletins corrigés, déclarations ni avis juridique.

## Compatibilité

| Dimension | Exigence |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| Dépendances d'exécution | `dsh-table-ingest ^0.2.1` |
| Formats d'entrée | `.xlsx` / `.xlsm` / `.csv` (passez `period` si la colonne `period` est absente) |

## Extensions et utilisation avancée

- **Changement de ville par appel** : Surchargez `rulePackFile` et `paramsFile` lors d'un appel `payroll_audit` pour contrôler Shanghai ou un pack personnalisé sans modifier le profil.
- **Packs municipaux personnalisés** : Créez de nouveaux YAML de paramètres sur le modèle de `rules/params-110000.yaml` (`valid_from`/`valid_to`, `next_review_by`, citations) pour réutiliser le moteur.

## FAQ

**Les paramètres manquants sont-ils traités comme zéro ?**  
Non. Les entrées `pending` ou hors fenêtre `valid_from`/`valid_to` valent null ; les règles dépendantes passent en `disabled_rules` ou `skipped` et plafonnent la ligne à `pass_with_gaps`.

**Que faire si ma feuille n'a pas de colonne `period` ?**  
Passez `period` (ex. `2026-07`) explicitement dans l'appel ; l'absence des deux échoue immédiatement avec une erreur claire.

**Quel est le coût d'exécution ?**  
Arithmétique purement locale sans réseau ni LLM ; des feuilles de centaines de lignes s'achèvent bien en deçà du délai par défaut de `120000` ms.

## Écosystème et interopérabilité

- S'appuie sur `dsh-table-ingest` et se combine avec `dsh-labor-contract`, `dsh-attendance-check` et `dsh-finclose-workbench` pour les flux RH et clôture mensuelle.
- Consultez le catalogue complet dans [docs/family.md](docs/family.md).

## Développement et licence

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` exécute `typecheck`, `vitest`, la vérification des citations, la synchronisation README, la vérification autonome et le contrôle du lockfile. Sous licence [Apache License 2.0](LICENSE) ; plugin communautaire non affilié à DeepSeek.
