import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { ingestToTable } from 'dsh-table-ingest/api'
import type { Config as ConfigShape } from './config.ts'
import { audit, loadRulePack } from './engine.ts'
import { loadParams } from './params.ts'
import { renderMarkdown } from './report.ts'

export const COMMAND_NAME = 'payroll-audit'

interface CommandRegistryLike {
  register(def: {
    name: string
    description: string
    input?: { hint?: string }
    handler: (invocation: { rawInput: string; signal?: AbortSignal }) => Promise<{ kind: 'success' | 'error'; text: string }>
  }): (() => void) | void
}

function splitTokens(raw: string): string[] {
  const out: string[] = []
  let current = ''
  let quote: '"' | "'" | undefined
  for (const ch of raw.trim()) {
    if (quote !== undefined) {
      if (ch === quote) quote = undefined
      else current += ch
      continue
    }
    if (ch === '"' || ch === "'") {
      quote = ch
      continue
    }
    if (/\s/u.test(ch)) {
      if (current !== '') {
        out.push(current)
        current = ''
      }
      continue
    }
    current += ch
  }
  if (current !== '') out.push(current)
  return out
}

export function registerPayrollAuditCommand(
  ctx: { commands?: CommandRegistryLike },
  config: ConfigShape,
  resolvePackageFile: (relative: string) => string,
): (() => void) | undefined {
  if (!ctx.commands) return undefined
  const dispose = ctx.commands.register({
    name: COMMAND_NAME,
    description: '核对工资表社保/公积金/个税差异（支持 .xlsx/.csv，不经过模型）',
    input: { hint: '<工资表路径> [YYYY-MM] [--json]' },
    async handler(invocation) {
      const parts = splitTokens(invocation.rawInput)
      const json = parts.includes('--json')
      const args = parts.filter((p) => !p.startsWith('--'))
      if (args.length < 1 || args.length > 2) {
        return { kind: 'error', text: '用法：/payroll-audit <工资表路径> [YYYY-MM] [--json]' }
      }
      try {
        const target = resolve(args[0]!)
        const buffer = await readFile(target, { signal: invocation.signal })
        const ingested = ingestToTable(buffer, target)
        if (!ingested.ok || ingested.table === undefined) {
          throw new Error(`无法从 ${target} 抽出表格：${ingested.error ?? '未知原因'}`)
        }
        const rows = ingested.table.rows
        const period = args[1]?.trim() || rows[0]?.['period'] || ''
        if (period === '') throw new Error('无法确定工资所属期：请传入 YYYY-MM，或让表中含 period 列')
        const pack = loadRulePack(await readFile(resolvePackageFile(config.rulePackFile), 'utf8'))
        const params = loadParams(await readFile(resolvePackageFile(config.paramsFile), 'utf8'), period)
        const result = audit(pack, params, rows)
        const markdown = renderMarkdown(result, target)
        return { kind: 'success', text: json ? JSON.stringify(result, null, 2) : markdown }
      } catch (error: unknown) {
        return { kind: 'error', text: error instanceof Error ? error.message : String(error) }
      }
    },
  })
  return typeof dispose === 'function' ? dispose : undefined
}
