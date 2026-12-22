import type { Context } from '@deepseek-ai/cordis'
import { existsSync, mkdirSync, writeFileSync, readdirSync } from 'node:fs'
import { join, resolve, basename } from 'node:path'

export const name = 'scaffold-plugin'
export const inject = ['commands']

const USAGE = '用法: /new-plugin <目录>（目录不存在或为空）'

function slugOf(dir: string): string {
  const s = basename(dir).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  return s || 'plugin'
}

function buildFiles(dir: string, slug: string): Record<string, string> {
  const tsPath = resolve(dir, 'src/index.ts').replace(/\\/g, '/')
  const cronisYml = [
    '- insert:',
    '    - id: ' + slug,
    "      name: '" + tsPath + "'",
    '',
  ].join('\n')
  const pluginTs = [
    "import type { Context } from '@deepseek-ai/cordis'",
    '',
    "export const name = '" + slug + "'",
    "export const inject = ['commands']",
    '',
    'export function apply(ctx: Context) {',
    '  ctx.effect(function* () {',
    '    yield ctx.commands.register({',
    "      name: 'hello',",
    "      description: 'Say hello (made by scaffold-plugin)',",
    "      input: { hint: '<name>' },",
    '      handler: ({ rawInput }) => ({',
    "        kind: 'success',",
    "        text: 'hello' + (rawInput.trim() ? ' ' + rawInput.trim() : ''),",
    '      }),',
    '    })',
    "  }, '" + slug + " lifecycle')",
    '}',
    '',
  ].join('\n')
  const pkg = JSON.stringify(
    {
      name: slug + '-dsh-plugin',
      version: '0.0.1',
      private: true,
      type: 'module',
    },
    null,
    2,
  ) + '\n'
  const readme = [
    '# ' + slug,
    '',
    'DSH 插件骨架（由 /new-plugin 生成）。',
    '',
    '## 自检（不用起界面）',
    '',
    '```',
    'node test-import.mjs',
    '```',
    '',
    '## 加载（临时实例，不碰在用的界面）',
    '',
    '```',
    'node <dsh>/lib/bin.js --profile web --patch ' + resolve(dir, 'cordis.yml') + ' --port 0 --no-open',
    '```',
    '',
    '## 功能',
    '',
    '- 注册一个 `/hello [name]` 命令，返回 `hello name`。',
    '- 改 `src/index.ts` 就能换成你自己的命令。',
    '',
  ].join('\n')
  const testMjs = [
    "import { pathToFileURL } from 'node:url'",
    "import path from 'node:path'",
    '',
    'const mod = await import(pathToFileURL(path.resolve(' + JSON.stringify('src/index.ts') + ')).href)',
    'let def',
    'mod.apply({',
    '  effect(fn) {',
    '    fn().next()',
    '  },',
    '  commands: {',
    '    register(d) {',
    '      def = d',
    '      return () => {}',
    '    },',
    '  },',
    '})',
    "console.log('registered:', def && def.name)",
    "console.log('handler:', JSON.stringify(def.handler({ rawInput: '阿久' })))",
    '',
  ].join('\n')
  return {
    'cordis.yml': cronisYml,
    'src/index.ts': pluginTs,
    'package.json': pkg,
    'README.md': readme,
    'test-import.mjs': testMjs,
  }
}

export function apply(ctx: Context) {
  console.log('[scaffold-plugin] plugin loaded!')
  ctx.effect(function* () {
    yield ctx.commands.register({
      name: 'new-plugin',
      description: '生成一个 DSH 插件骨架（cordis.yml + src/index.ts + package.json + README.md）',
      input: { hint: '<目录>' },
      handler: ({ rawInput }) => {
        const arg = rawInput.trim()
        if (!arg) return { kind: 'error', text: USAGE }
        const dir = resolve(arg)
        if (existsSync(dir)) {
          try {
            if (readdirSync(dir).length > 0) {
              return { kind: 'error', text: '目录已存在且不为空：' + dir }
            }
          } catch {
            return { kind: 'error', text: '目标不是可以使用的目录：' + dir }
          }
        }
        const slug = slugOf(dir)
        try {
          mkdirSync(join(dir, 'src'), { recursive: true })
          const files = buildFiles(dir, slug)
          for (const [rel, content] of Object.entries(files)) {
            writeFileSync(join(dir, rel), content, 'utf8')
          }
        } catch (err) {
          return { kind: 'error', text: '写文件失败：' + (err instanceof Error ? err.message : String(err)) }
        }
        return {
          kind: 'success',
          text: '已生成插件骨架：' + dir + '\n插件名：' + slug + '\n文件：cordis.yml、src/index.ts、package.json、README.md、test-import.mjs\n里面是个 /hello 命令示例，改 src/index.ts 就能用；改完先 node test-import.mjs 自检。',
        }
      },
    })
  }, 'scaffold-plugin lifecycle')
}
