# scaffold-plugin

A DSH (DeepSeek Harness) plugin that adds a `/new-plugin <dir>` slash command to scaffold a minimal DSH plugin directory.

DSH 插件：加一个 `/new-plugin <目录>` slash 命令，在指定目录生成一个最小 DSH 插件骨架。

## Install

```sh
dsh plugin add github:ajiu-dsh/scaffold-plugin
```

Or, if you prefer to pin a profile explicitly:

```sh
dsh plugin --profile web add github:ajiu-dsh/scaffold-plugin
```

Then restart DSH (or reload the profile) and use `/new-plugin` in any session.

## Usage

```
/new-plugin <dir>
```

The target directory must not exist, or must be empty. If it already exists and is not empty, the command returns an error and writes nothing.

Generated files:

- `cordis.yml` — an `insert` row pointing at `src/index.ts` (absolute path, forward slashes) so you can load the new plugin with `--patch`
- `src/index.ts` — a minimal command plugin: `name`, `inject = ['commands']`, `ctx.effect(function* () { yield ctx.commands.register({ name: 'hello', ... }) })`
- `package.json` — `{ "type": "module" }`
- `README.md` — how to load and modify it
- `test-import.mjs` — a self-check script (`node test-import.mjs`): checks the generated plugin registers its `hello` command

The scaffolded plugin registers a `/hello [name]` command and returns `hello name`; edit `src/index.ts` to turn it into your own command.

## Test (this plugin itself)

```sh
node test-import.mjs
```

Loads `index.js` with a mock context, calls the `/new-plugin` handler to scaffold a temp directory, verifies the generated files, verifies a second call is rejected, and imports the generated `src/index.ts` to check the generated `/hello` command.

## Source layout

- `index.js` — the compiled entry point loaded by DSH (`main` in package.json)
- `src/index.ts` — TypeScript source of `index.js`
- `cordis.patch.yml` — bundle patch declaring the plugin entry

## License

MIT
