import { existsSync, readFileSync, promises as fs } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

/** Resolve only installation layouts verified by the installed DSH package manifests. */
export function resolveInstalledDshRoot(env = process.env) {
  const anchor = env.DSH_INSTALL_DIR
  if (!anchor) return null
  try {
    const cli = JSON.parse(readFileSync(resolve(anchor, 'package.json'), 'utf8'))
    if (cli.name !== '@deepseek-ai/dsh') return null
    const desktopRoot = resolve(anchor, '..', '..', '..', '..', '..', '..')
    const desktop = JSON.parse(readFileSync(resolve(desktopRoot, 'resources', 'app', 'package.json'), 'utf8'))
    const runtime = JSON.parse(readFileSync(resolve(desktopRoot, 'resources', 'app', 'dsh', 'package.json'), 'utf8'))
    if (desktop.name === '@deepseek-ai/dsh-desktop' && runtime.name === '@deepseek-ai/dsh-desktop-runtime') return desktopRoot
  } catch {}
  try {
    const sourceRoot = resolve(anchor, '..', '..')
    if (JSON.parse(readFileSync(resolve(sourceRoot, 'package.json'), 'utf8')).name === '@deepseek-ai/dsh-root') return sourceRoot
  } catch {}
  return null
}

function inside(root, child) {
  const rel = relative(resolve(root), resolve(child))
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
}

export function resolveTemplateLibrary(config = {}, env = process.env) {
  if (config.templateRoot || env.DSH_YUNWEN_TEMPLATE_DIR) return resolve(config.templateRoot || env.DSH_YUNWEN_TEMPLATE_DIR)
  if (config.dataRoot) return resolve(config.dataRoot, 'template-library')
  const installedRoot = resolveInstalledDshRoot(env)
  if (installedRoot) return resolve(installedRoot, 'templates', 'yunwen-studio')
  const profileDir = env.DSH_PROFILE_DIR
  const home = env.DSH_HOME && resolve(env.DSH_HOME)
  if (profileDir) {
    const candidate = resolve(profileDir, '..', '..', 'templates', 'yunwen-studio')
    if (home && !inside(home, candidate)) return resolve(home, 'templates', 'yunwen-studio')
    return candidate
  }
  const dataRoot = env.DSH_DATA_DIR || home || env.HOME || env.USERPROFILE
  return resolve(dataRoot || process.cwd(), 'templates', 'yunwen-studio')
}

/** Resolve a durable service root while keeping legacy data discoverable after the first path change. */
export async function resolveUserDataRoot(config = {}, env = process.env, homeDir) {
  if (config.dataRoot || env.DSH_YUNWEN_DATA_DIR) return resolve(config.dataRoot || env.DSH_YUNWEN_DATA_DIR)
  const home = homeDir || env.DSH_HOME || env.DSH_DATA_DIR || env.HOME || env.USERPROFILE || process.cwd()
  const current = resolve(home, 'yunwen-studio-data')
  const legacy = env.DSH_PROFILE_DIR ? resolve(env.DSH_PROFILE_DIR, '..', '..', 'yunwen-studio-data') : resolve(home, '.dsh', 'profiles', 'desktop', '..', '..', 'yunwen-studio-data')
  if (current.toLowerCase() === legacy.toLowerCase()) return current
  const hasFiles = async directory => (await fs.readdir(directory).catch(() => [])).length > 0
  const currentEvidence = await Promise.all(['templates','template-assets','projects','profiles','learning'].map(name => hasFiles(join(current,name))))
  const legacyEvidence = await Promise.all(['templates','template-assets','projects','profiles','learning'].map(name => hasFiles(join(legacy,name))))
  return currentEvidence.some(Boolean) || !legacyEvidence.some(Boolean) ? current : legacy
}

/** One well-known user-library root, with explicit subfolders rather than opaque package/workspace nesting. */
export function templateLibraryPaths(root) {
  const base = resolve(root)
  return { root: base, originals: join(base, 'originals'), assets: join(base, 'assets'), exports: join(base, 'exports') }
}

export async function ensureTemplateLibrary(paths) {
  await Promise.all([paths.root, paths.originals, paths.assets, paths.exports].map(path => fs.mkdir(path, { recursive: true })))
  return paths
}
