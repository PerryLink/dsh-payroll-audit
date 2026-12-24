# dsh-payroll-audit

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [English](README-en.md) · [Español](README-es.md) · [Português](README-pt.md) · [हिन्दी](README-hi.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-alpha.1 <0.5.0-0` · Node `>=24.9.0 <25` · Auditoría local de solo lectura, sin llamadas de red ni llamadas a modelos
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Descargas acumuladas en npm: **4,926** (2026-10-23 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-10-23:2026-12-21/dsh-payroll-audit); conteo bruto de npm incl. CI/espejos/bots)
<!-- /automd:npm-downloads -->

![dsh-payroll-audit tool result card screenshot](docs/assets/dsh-payroll-audit-tool-card-2026-12-13.png)

## Descripción general

`dsh-payroll-audit` es un plugin local de auditoría de nóminas para DeepSeek Harness. Lee hojas de nómina `.xlsx`, `.xlsm` o `.csv` mediante `dsh-table-ingest` y valida bases declaradas de cotización, tasas, conjuntos de seguros, conciliación bruto-neto y retención acumulada de IRPF frente a los parámetros públicos de Pekín y Shanghái, generando un informe de auditoría en cuatro estados con importes de impacto, citas normativas y divulgación explícita de elementos no verificados (`no verificado ≠ conforme`).

## Inicio rápido

1. Instala el plugin:

```sh
dsh plugin --profile <name> add dsh-payroll-audit
# ej.: dsh plugin --profile web add dsh-payroll-audit
```

2. Configuración mínima (`cordis.patch.yml`, usa por defecto las reglas de Pekín 2026-07):

```yaml
- insert:
    - id: dsh-payroll-audit
      name: dsh-payroll-audit
```

3. Verifica con el ejemplo incluido de 3 filas de Pekín 2026-07:

```sh
node samples/quickstart/run.mjs --check
```

Desinstalación: `dsh plugin --profile web remove dsh-payroll-audit`.

## Capacidades principales

- **Veredictos por fila en cuatro estados**: clasifica cada fila como `fail`, `review`, `pass_with_gaps` o `pass`. Cualquier regla desactivada u omitida limita la fila a `pass_with_gaps` para que los datos faltantes nunca se presenten como conformes.
- **Paquetes de reglas guiados por datos y AST en lista blanca**: incluye los paquetes de Pekín (`rules/payroll-bj-2026.yaml`, 17 reglas / 28 columnas derivadas) y Shanghái (`rules/payroll-sh-2026.yaml`, 7 reglas), evaluados con un AST aritmético aislado (`round`, `min`, `max`, `nz`, `sum`, `abs`, `bracket_rate`) sin `eval`.
- **Ventanas de vigencia y lagunas de parámetros**: los parámetros se resuelven dentro de ventanas `valid_from`/`valid_to`; las entradas faltantes o `pending` se resuelven a nulo (nunca cero), moviendo las reglas dependientes a `disabled_rules` con condiciones de desbloqueo.
- **Importes de impacto y citas verificables**: cada hallazgo informa el impacto monetario y un `cite` de regla (verificado por `check:citations`) con referencia a avisos municipales publicados y al Anuncio N.º 61 (2018) de la STA.

## Cómo funciona

![dsh-payroll-audit workflow diagram](docs/assets/dsh-payroll-audit-flow-v5-light.svg)

`payroll_audit` carga la hoja de nómina mediante `dsh-table-ingest`, evalúa columnas derivadas y reglas activas frente al paquete de parámetros de la ciudad seleccionada y genera un informe Markdown listando los elementos no verificados y las lagunas de parámetros antes de los hallazgos por fila.

![dsh-payroll-audit quickstart terminal output](docs/assets/quickstart.png)

## Comandos, herramientas e interfaz

Es un plugin de herramientas solo para Host sin comandos de barra, rutas web ni paneles de interfaz de cliente. Registra 1 herramienta de solo lectura:

| Herramienta | Nivel de riesgo | Descripción |
|---|---|---|
| `payroll_audit` | R0 solo lectura | Audita hojas de nómina frente a paquetes de reglas/parámetros por ciudad y genera un informe Markdown en cuatro estados |

Consulta [docs/configuration.md](docs/configuration.md) para los parámetros y columnas de entrada.

## Configuración

Configura `timeoutMs` (predeterminado `120000`), `rulePackFile` (predeterminado `rules/payroll-bj-2026.yaml`) y `paramsFile` (predeterminado `rules/params-110000.yaml`) mediante `cordis.yml` o `cordis.patch.yml`. Cambia a Shanghái usando `rules/payroll-sh-2026.yaml` y `rules/params-310000.yaml`. Consulta [docs/configuration.md](docs/configuration.md) para la referencia completa.

## Límites de seguridad, permisos y limitaciones conocidas

- **Solo lectura y sin conexión**: solo lee la hoja de cálculo indicada; no modifica nada, no mantiene caché ni realiza llamadas de red o de modelo. La salida de la herramienta entra en el historial de sesión de DSH: aplica la política de clasificación de datos de tu organización antes de enviar nóminas reales.
- **Cobertura de ciudades y periodos**: incluye parámetros de Pekín (`110000`) y Shanghái (`310000`) vigentes desde `2026-07`. Las reglas sin tasas de fuente primaria (seguro médico, maternidad, tramos de accidentes laborales, salario mínimo: 3 en Pekín, 4 en Shanghái) quedan desactivadas y listadas explícitamente.
- **Alcance de auditoría**: usa una tolerancia de `1.00` CNY (`round_half_up_to_fen`); realiza únicamente comprobaciones aritméticas y de consistencia de campos, sin generar nóminas corregidas, declaraciones ni dictámenes formales de cumplimiento.

## Compatibilidad

| Dimensión | Requisito |
|---|---|
| DeepSeek Harness | `>=0.4.0-alpha.1 <0.5.0-0` |
| Node.js | `>=24.9.0 <25` |
| Dependencias de ejecución | `dsh-table-ingest ^0.2.1` |
| Formatos de entrada | `.xlsx` / `.xlsm` / `.csv` (pasa `period` si la hoja omite la columna `period`) |

## Extensiones y uso avanzado

- **Cambio de ciudad por llamada**: sobrescribe `rulePackFile` y `paramsFile` en llamadas individuales a `payroll_audit` para auditar Shanghái o paquetes municipales personalizados sin cambiar los valores predeterminados del perfil.
- **Paquetes municipales personalizados**: crea nuevos archivos YAML siguiendo `rules/params-110000.yaml` (con `valid_from`/`valid_to`, `next_review_by` y citas) para reutilizar el mismo motor.

## FAQ

**¿Los parámetros faltantes se tratan como cero?**  
No. Las entradas marcadas como `pending` o fuera de su ventana `valid_from`/`valid_to` se resuelven a nulo; las reglas dependientes pasan a `disabled_rules` o `skipped` y limitan la fila a `pass_with_gaps`.

**¿Qué hago si mi hoja de cálculo no tiene columna `period`?**  
Pasa `period` (ej. `2026-07`) explícitamente en la llamada a la herramienta; omitir ambos falla rápidamente con un error claro.

**¿Cuál es el costo de ejecución?**  
Aritmética puramente local sin llamadas de red ni de LLM; hojas con cientos de filas terminan muy por debajo del tiempo límite predeterminado de `120000` ms.

## Ecosistema e interoperabilidad

- Se basa en [dsh-table-ingest](https://github.com/PerryLink/dsh-table-ingest) y se combina con [dsh-labor-contract](https://github.com/PerryLink/dsh-labor-contract), [dsh-attendance-check](https://github.com/PerryLink/dsh-attendance-check) y [dsh-finclose-workbench](https://github.com/PerryLink/dsh-finclose-workbench) para flujos de RR. HH. y cierre mensual.
- Consulta [docs/family.md](docs/family.md) para el catálogo completo de 99 plugins PerryLink DSH.

## Desarrollo y licencia

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` ejecuta `typecheck`, `vitest`, validación de citas, sincronización de README, verificación autocontenida y validación de lockfile. Licencia [Apache License 2.0](LICENSE). Plugin comunitario, sin afiliación oficial con DeepSeek.

<!-- automd:footer -->
<!-- /automd:footer -->
