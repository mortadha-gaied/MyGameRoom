import ts from 'typescript'
import { readFileSync, readdirSync } from 'node:fs'
const dir = new URL('../src/locales/', import.meta.url)
const parse = (file) => JSON.parse(readFileSync(new URL(file, dir), 'utf8'))
const flatten = (object, prefix = '', result = {}) => {
  if (!object || typeof object !== 'object' || Array.isArray(object) || !Object.keys(object).length)
    throw Error('Invalid namespace ' + prefix)
  for (const [key, v] of Object.entries(object)) {
    const id = prefix + key
    if (typeof v === 'string') result[id] = v
    else flatten(v, id + '.', result)
  }
  return result
}
const source = flatten(parse('en.json'))
const params = (s) =>
  [...s.matchAll(/{{(\w+)}}/g)]
    .map((m) => m[1])
    .sort()
    .join()
const errors = []
const files = readdirSync(dir).filter((f) => f.endsWith('.json'))
for (const code of ['en', 'fr', 'ar'])
  if (!files.includes(code + '.json')) errors.push('Missing locale ' + code)
for (const file of files) {
  const catalog = parse(file)
  if (!['ltr', 'rtl'].includes(catalog.language?.direction)) errors.push(file + ' invalid direction')
  const target = flatten(catalog)
  for (const k of new Set([...Object.keys(source), ...Object.keys(target)])) {
    const a = source[k],
      b = target[k]
    if (!Object.hasOwn(source, k)) errors.push(file + ' unexpected ' + k)
    else if (!b?.trim()) errors.push(file + ' missing or blank ' + k)
    else if (params(a) !== params(b) || /[{}]/.test(b.replace(/{{\w+}}/g, '')))
      errors.push(file + ' bad placeholders ' + k)
    else if (
      file !== 'en.json' &&
      a === b &&
      /[a-z]{3,} [a-z]{3,}/i.test(a.replace(/{{\w+}}/g, '')) &&
      k !== 'home.title'
    )
      console.warn(file + ' review identical text at ' + k)
  }
  console.log(file, Object.keys(target).length, 'strings')
}
// Guard the common ways UI copy can escape the catalogs.
const src = new URL('../src/', import.meta.url)
for (const file of readdirSync(src, { recursive: true }).filter((name) => name.endsWith('.tsx'))) {
  const tree = ts.createSourceFile(
    file,
    readFileSync(new URL(file.replaceAll('\\', '/'), src), 'utf8'),
    ts.ScriptTarget.Latest,
    true
  )
  const visit = (node) => {
    const attr =
      ts.isJsxAttribute(node) &&
      ['title', 'placeholder', 'aria-label', 'aria-description', 'alt'].includes(node.name.getText(tree))
        ? node.initializer
        : null
    const value = ts.isJsxText(node) ? node.text : attr && ts.isStringLiteral(attr) ? attr.text : ''
    if (/\p{L}/u.test(value)) errors.push(file + ' unlocalized text ' + value.trim())
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      ['t', 'f'].includes(node.expression.text)
    ) {
      const id = node.arguments[0]
      if (id && ts.isStringLiteral(id)) {
        const key = (node.expression.text === 'f' ? 'fleetClash.' : '') + id.text
        if (!Object.hasOwn(source, key) && !Object.hasOwn(source, key + '.other'))
          errors.push(file + ' unknown key ' + key)
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(tree)
}
if (errors.length) throw Error(errors.join('\n'))
