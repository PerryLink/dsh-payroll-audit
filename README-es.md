# dsh-payroll-audit

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Auditoría local de solo lectura, sin red, sin llamadas a modelos

![Captura de la tarjeta de resultado de dsh-payroll-audit](docs/assets/dsh-payroll-audit-tool-card-2026-12-13.png)

## Descripción general

`dsh-payroll-audit` es un complemento local de auditoría de nóminas para DeepSeek Harness. Lee hojas `.xlsx`, `.xlsm` o `.csv` mediante `dsh-table-ingest` y valida bases de cotización, tasas, seguros, conciliación bruto-neto y retención acumulada del IRPF frente a parámetros publicados de Pekín y Shanghái, generando un informe de cuatro estados con importes de impacto, citas normativas y divulgación explícita de elementos no verificados (`no verificado != conforme`).

## Inicio rápido

1. Instala el complemento:

```sh
dsh plugin --profile <name> add dsh-payroll-audit
# ej.: dsh plugin --profile web add dsh-payroll-audit
```

### Prueba esto primero tras instalar

> 用自带样例核对一张工资表，告诉我哪些人不通过、未核验项和参数缺口各有多少。

*(Muestra incluida: `samples/quickstart/input/payroll-2026-07.csv`)*

2. Configuración mínima (`cordis.patch.yml`, usa reglas de Pekín 2026-07 por defecto):

```yaml
- insert:
    - id: dsh-payroll-audit
      name: dsh-payroll-audit
```

3. Verifica con la muestra de 3 filas de Pekín 2026-07:

```sh
node samples/quickstart/run.mjs --check
```

Desinstala con `dsh plugin --profile web remove dsh-payroll-audit`.

## Capacidades principales

- **Veredictos de fila en cuatro estados**: Clasifica cada fila en `fail`, `review`, `pass_with_gaps` o `pass`. Cualquier regla deshabilitada u omitida limita la fila a `pass_with_gaps` para nunca reportar datos faltantes como conformes.
- **Paquetes de reglas y AST en lista blanca**: Incluye paquetes de Pekín (`rules/payroll-bj-2026.yaml`, 17 reglas / 28 columnas derivadas) y Shanghái (`rules/payroll-sh-2026.yaml`, 7 reglas) evaluados con un AST aritmético aislado (`round`, `min`, `max`, `nz`, `sum`, `abs`, `bracket_rate`) sin `eval`.
- **Ventanas de vigencia y brechas de parámetros**: Los parámetros se resuelven dentro de `valid_from`/`valid_to`; las entradas faltantes o `pending` se resuelven como nulas (nunca cero), moviendo reglas dependientes a `disabled_rules` con condiciones de desbloqueo.
- **Importes de impacto y citas verificables**: Cada hallazgo informa el impacto monetario y una `cite` verificada por `check:citations` que referencia avisos municipales y el Anuncio STA n.º 61 (2018).

## Cómo funciona

![Diagrama de flujo de dsh-payroll-audit](docs/assets/dsh-payroll-audit-flow-v5-light.svg)

`payroll_audit` carga la hoja mediante `dsh-table-ingest`, evalúa columnas derivadas y reglas activas contra el paquete de parámetros de la ciudad seleccionada y genera un informe Markdown priorizando elementos no verificados y brechas antes de los hallazgos por fila.

![Salida de terminal de inicio rápido de dsh-payroll-audit](docs/assets/quickstart.png)

## Comandos, herramientas e interfaz

Complemento de herramientas solo en host sin comandos slash, rutas web ni paneles UI. Registra 1 herramienta de solo lectura:

| Herramienta | Nivel de riesgo | Descripción |
|---|---|---|
| `payroll_audit` | R0 solo lectura | Audita hojas de nómina frente a paquetes de reglas/parámetros por ciudad y emite un informe Markdown de cuatro estados |

Consulta [docs/configuration.md](docs/configuration.md) para parámetros y columnas de entrada.

## Configuración

Configura `timeoutMs` (por defecto `120000`), `rulePackFile` (por defecto `rules/payroll-bj-2026.yaml`) y `paramsFile` (por defecto `rules/params-110000.yaml`) en `cordis.yml` o `cordis.patch.yml`. Cambia a Shanghái usando `rules/payroll-sh-2026.yaml` y `rules/params-310000.yaml`. Consulta [docs/configuration.md](docs/configuration.md) para la referencia completa.

## Límites de seguridad, permisos y limitaciones conocidas

- **Solo lectura y sin conexión**: Solo lee la hoja indicada; no escribe nada, no guarda caché y no realiza llamadas de red ni de modelos. Como la salida entra en el historial de sesión DSH, aplica la política de clasificación de datos de tu organización antes de enviar nóminas reales.
- **Cobertura de ciudades y periodos**: Incluye parámetros de Pekín (`110000`) y Shanghái (`310000`) vigentes desde `2026-07`. Las reglas sin tasas primarias (3 en Pekín, 4 en Shanghái) se deshabilitan y listan explícitamente.
- **Alcance de auditoría**: Tolerancia de `1.00` CNY (`round_half_up_to_fen`); realiza solo comprobaciones aritméticas y de consistencia, sin generar nóminas corregidas, declaraciones ni dictámenes formales.

## Compatibilidad

| Dimensión | Requisito |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| Dependencias de ejecución | `dsh-table-ingest ^0.2.1` |
| Formatos de entrada | `.xlsx` / `.xlsm` / `.csv` (pasa `period` si falta la columna `period`) |

## Extensiones y uso avanzado

- **Cambio de ciudad por llamada**: Anula `rulePackFile` y `paramsFile` en llamadas individuales a `payroll_audit` para auditar Shanghái o paquetes municipales personalizados sin modificar el perfil.
- **Paquetes municipales personalizados**: Crea nuevos YAML de parámetros siguiendo `rules/params-110000.yaml` (con `valid_from`/`valid_to`, `next_review_by` y citas) para reutilizar el mismo motor.

## FAQ

**¿Los parámetros faltantes se tratan como cero?**  
No. Las entradas marcadas `pending` o fuera de `valid_from`/`valid_to` se resuelven como nulas; las reglas dependientes pasan a `disabled_rules` o `skipped` y limitan la fila a `pass_with_gaps`.

**¿Qué hago si mi hoja no tiene columna `period`?**  
Pasa `period` (ej. `2026-07`) explícitamente al llamar a la herramienta; omitir ambos falla rápidamente con un error claro.

**¿Cuál es el costo de ejecución?**  
Aritmética puramente local sin llamadas de red ni LLM; hojas de cientos de filas terminan muy por debajo del límite predeterminado de `120000` ms.

## Ecosistema e interoperabilidad

- Se apoya en `dsh-table-ingest` y se combina con `dsh-labor-contract`, `dsh-attendance-check` y `dsh-finclose-workbench` en flujos de RR. HH. y cierre mensual.
- Consulta el catálogo completo en [docs/family.md](docs/family.md).

## Desarrollo y licencia

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` ejecuta `typecheck`, `vitest`, validación de citas, sincronización de README, verificación autocontenida y verificación del lockfile. Licencia [Apache License 2.0](LICENSE); complemento comunitario no afiliado a DeepSeek.
