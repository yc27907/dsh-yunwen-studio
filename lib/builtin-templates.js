import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

/** Seed only bundled, public HTML. Existing user records are never overwritten. */
export async function seedBuiltinTemplates(service, packageDir) {
  const root = join(packageDir, 'resources', 'builtin-templates')
  const catalog = JSON.parse(await readFile(join(root, 'catalog.json'), 'utf8'))
  if (catalog.schemaVersion !== 1 || !Array.isArray(catalog.templates)) throw new Error('Invalid bundled template catalog')
  const seen = new Set()
  for (const item of catalog.templates) {
    if (!/^builtin-[a-z0-9-]+$/.test(item.id) || seen.has(item.id) || !/^[a-z0-9-]+\/index\.html$/.test(item.html) || typeof item.name !== 'string') throw new Error('Invalid bundled template entry')
    seen.add(item.id)
    if (await service.templateRead(item.id)) continue
    const html = await readFile(join(root, item.html), 'utf8')
    if (Buffer.byteLength(html) > 3000000 || !/<html\b/i.test(html)) throw new Error('Invalid bundled template HTML')
    const slideCount = [...html.matchAll(/<(?:section|article|div)\b[^>]*\bclass\s*=\s*(['"])(.*?)\1/gis)].filter(match => match[2].split(/\s+/).includes('slide')).length
    const stamp = new Date().toISOString()
    const value = { id: item.id, name: item.name, category: item.category || '内置模板', description: item.description || '', builtIn: true, builtinVersion: 1, version: 1, slideCount, html, assets: [], createdAt: stamp, updatedAt: stamp }
    const path = service.templateMetaPath(item.id)
    await service.guardWithin(service.templateRoot, path)
    try { await writeFile(path, JSON.stringify(value, null, 2), { encoding: 'utf8', flag: 'wx' }) }
    catch (error) { if (error.code !== 'EEXIST') throw error }
  }
  return catalog.templates.length
}
