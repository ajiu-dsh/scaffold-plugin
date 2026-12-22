import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const mod = await import(pathToFileURL(path.resolve('index.js')).href)
let def
const ctx = {
  effect(fn) {
    const g = fn()
    g.next()
  },
  commands: {
    register(d) {
      def = d
      return () => {}
    },
  },
}
mod.apply(ctx)
console.log('registered:', def.name)

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scaffold-plugin-test-'))
const target = path.join(tmp, 'my-demo')
const res = def.handler({ rawInput: ' ' + target + ' ' })
console.log('res:', res.kind, res.text.split('\n')[0])
for (const f of ['cordis.yml', 'src/index.ts', 'package.json', 'README.md', 'test-import.mjs']) {
  console.log(f, fs.existsSync(path.join(target, f)))
}

const res2 = def.handler({ rawInput: target })
console.log('second:', res2.kind, res2.text)

const gen = await import(pathToFileURL(path.join(target, 'src/index.ts')).href)
let genDef
gen.apply({
  effect(fn) {
    fn().next()
  },
  commands: {
    register(d) {
      genDef = d
      return () => {}
    },
  },
})
console.log('generated registered:', genDef.name, genDef.description)
console.log('gen handler:', JSON.stringify(genDef.handler({ rawInput: ' 阿久 ' })))

fs.rmSync(tmp, { recursive: true, force: true })
console.log('tmp cleaned:', fs.existsSync(tmp))
