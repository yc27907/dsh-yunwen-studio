import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { homedir } from 'node:os'

// Worker protocol is intentionally independent of any model provider.
export function discoverPython(settings = {}) {
  const candidates = [settings.pythonPath, process.env.DSH_PYTHON_EXECUTABLE, process.env.DSH_PYTHON, process.env.PYTHON_EXECUTABLE]
  const roots = [process.env.DSH_DEPENDENCIES_DIR, process.env.DSH_RUNTIME_DIR, process.env.DSH_RUNTIME_HOME,
    join(homedir(), '.dsh', 'dsh-runtimes', 'dsh-primary-runtime', 'dependencies')].filter(Boolean)
  for (const root of roots) for (const suffix of ['python/python.exe', 'python/bin/python3', 'python/python', 'python.exe']) candidates.push(join(root, suffix))
  return candidates.filter(Boolean).find(p => existsSync(p)) || (process.platform === 'win32' ? 'python' : 'python3')
}

export function runWorker(packageDir, command, payload, settings = {}, options = {}) {
  return new Promise((resolvePromise, reject) => {
    const executable = discoverPython(settings)
    const args = [resolve(packageDir, 'python', 'worker.py'), command]
    const child = spawn(executable, args, { shell: false, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'], signal: options.signal,
      env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' } })
    child.stdout.setEncoding('utf8'); child.stderr.setEncoding('utf8')
    let stdout = '', stderr = '', overflow = false
    const limit = 20 * 1024 * 1024
    const timer = setTimeout(() => child.kill(), options.timeoutMs || 120000)
    child.stdout.on('data', chunk => { stdout += chunk.toString('utf8'); if (Buffer.byteLength(stdout) > limit) { overflow = true; child.kill() } })
    child.stderr.on('data', chunk => { if (stderr.length < 16000) stderr += chunk.toString('utf8') })
    child.once('error', error => { clearTimeout(timer); reject(new Error(`Python worker: ${error.message}. Set pythonPath in studio settings.`)) })
    child.once('close', code => {
      clearTimeout(timer)
      if (overflow) return reject(new Error('Python worker output exceeds 20 MiB'))
      if (code !== 0) {
        let message = stderr || stdout.slice(0, 1000)
        try { const detail = JSON.parse(stdout.trim()); message = detail.error?.message || message } catch {}
        return reject(new Error(`Python worker exited ${code}: ${message}`))
      }
      try {
        const value = JSON.parse(stdout.trim())
        if (value.ok === false) return reject(new Error(typeof value.error === 'string' ? value.error : value.error?.message || JSON.stringify(value.error)))
        resolvePromise(value.ok === true && 'data' in value ? value.data : value)
      } catch (error) { reject(new Error(`Python worker JSON: ${error.message}; ${stdout.slice(0, 300)}`)) }
    })
    child.stdin.on('error', () => {})
    child.stdin.end(JSON.stringify(payload))
  })
}
