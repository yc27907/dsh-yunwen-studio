import { StudioService } from './service.js'
import { apply } from '../index.js'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { resolveTemplateLibrary } from './template-storage.js'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
const root = await mkdtemp(join(tmpdir(), 'yunwen-host-integration-'))
const user = { kind: 'user' }, model = { kind: 'agent' }
const service = await new StudioService({ dataRoot: root }).init()
let checks = 0
const check = (value, message) => { assert(value, message); checks++ }
const call = async (action, payload = {}, who = user) => {
  const response = await service.call(action, payload, who)
  assert.equal(response.ok, true, JSON.stringify(response)); return response.data
}
// Strict contract mock: the real Inbox rejects identities shared across next-turn/next-step.
// Validate UserMessage too; permissive callbacks previously hid missing id/role.
const strictInbox = () => {
  const messages = [], ids = new Set()
  const followup = message => {
    assert.equal(typeof message.id, 'string', 'SDK requires stable message identity')
    assert.match(message.id, /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i)
    assert.equal(message.role, 'user', 'SDK requires user role')
    assert.equal(message.source?.kind, 'user')
    assert(Array.isArray(message.content) && message.content.length > 0)
    for (const block of message.content) { assert.equal(block.type, 'text'); assert.equal(typeof block.text, 'string') }
    if (ids.has(message.id)) throw new Error(`message "${message.id}" is already pending`)
    ids.add(message.id); messages.push(message)
  }
  return { messages, followup }
}
try {
  // Exercise the actual legacy layout, not only CRUD against a newly empty library.
  const legacyRoot = join(root, 'legacy-fixture'), libraryRoot = join(root, 'migrated-library')
  await mkdir(join(legacyRoot, 'templates'), { recursive: true })
  await mkdir(join(legacyRoot, 'template-assets', 'legacy-fixture'), { recursive: true })
  const legacyFile = join(legacyRoot, 'templates', 'legacy-fixture.json')
  const legacyAsset = join(legacyRoot, 'template-assets', 'legacy-fixture', 'reference.html')
  await writeFile(legacyAsset, '<html>legacy asset</html>')
  await writeFile(legacyFile, JSON.stringify({ id: 'legacy-fixture', name: 'Legacy fixture', html: '<html>fixture</html>', version: 1, assets: [{ name: 'reference.html', path: 'template-assets/legacy-fixture/reference.html' }] }))
  const migratedService = await new StudioService({ dataRoot: legacyRoot, templateRoot: libraryRoot }).init()
  const migratedTemplate = await migratedService.template('legacy-fixture')
  check(migratedTemplate.assets[0].path === 'assets/legacy-fixture/reference.html', 'migration rewrites asset references')
  check(await readFile(await migratedService.registeredAsset(migratedTemplate, migratedTemplate.assets[0]), 'utf8') === '<html>legacy asset</html>', 'migrated registered asset remains readable')
  check(JSON.parse(await readFile(legacyFile, 'utf8')).assets[0].path.startsWith('template-assets/'), 'migration preserves original metadata')
  check(await readFile(legacyAsset, 'utf8') === '<html>legacy asset</html>', 'migration preserves original assets')
  await migratedService.templateWrite('legacy-fixture', { ...migratedTemplate, name: 'Preserved edit' })
  const reloadedService = await new StudioService({ dataRoot: legacyRoot, templateRoot: libraryRoot }).init()
  check((await reloadedService.template('legacy-fixture')).name === 'Preserved edit', 'repeat initialization preserves migrated edits')
  check((await reloadedService.templateCollection()).filter(x => x.id === 'legacy-fixture').length === 1, 'repeat migration creates no duplicate records')
  check(resolveTemplateLibrary({ dataRoot: root }, {}) === join(root, 'template-library'), 'explicit data root isolates template storage')
  check(resolveTemplateLibrary({}, { DSH_HOME: root }) === join(root, 'templates', 'yunwen-studio'), 'unverified installations use durable user storage')
  const boot = await call('bootstrap'); check(!boot.profile.rules.length && !boot.profile.manualRules.length, 'default profile blank')
  const source = '某工业系统包括传感器、采集节点与总线通信。采样周期为20毫秒。'
  const project = await call('save', { title: 'Synthetic project', kind: 'deck', content: source })
  const updated = await call('update', { id: project.id, find: '20毫秒', replace: '25毫秒', expectedVersion: 1 })
  check(updated.original === source && updated.version === 2, 'original source and version')
  const conflict = await service.call('update', { id: project.id, content: 'conflicting text', expectedVersion: 1 }, user)
  check(conflict.error.code === 'VERSION_CONFLICT', 'stale write blocked')
  let queued
  await call('generate', { id: project.id, instruction: 'Create the deck from the source' }, { kind: 'user', agent: { session: { id: 'synthetic-session' }, followup: async message => { queued = message } } })
  const prompt = queued.content[0].text
  check(prompt.includes('传感器') && prompt.includes('25毫秒'), 'article-to-deck prompt includes article')
  check(prompt.includes('public-defaults') && prompt.includes('slides数组含objects'), 'public rules and canonical schema')
  await call('save_profile', { id: 'default', name: 'Private profile', manualRules: ['Manual preference'], rules: [] })
  const noOp = await call('update', { id: project.id, content: updated.content, deck: updated.deck, title: updated.title })
  check(noOp.version === updated.version && noOp.history.length === updated.history.length, 'unchanged save does not create a version or undo entry')
  const record = await call('capture_learning', { projectId: project.id, category: '改稿对照' })
  check(record.status === 'pending' && record.snapshot.content.includes('25毫秒') && record.comparison.content.includes('20毫秒'), 'private candidate contains comparison')
  check(record.comparisonChanged && record.comparison.content !== record.snapshot.content, 'unchanged save before capture retains a real revision comparison')
  await call('update_learning', { id: record.id, rules: ['Approved preference'] })
  await call('approve', { id: record.id })
  check((await call('bootstrap')).profile.rules.includes('Approved preference'), 'approved rule effective')
  await call('update_learning', { id: record.id, rules: ['Corrected preference'] })
  const corrected = (await call('bootstrap')).profile.rules
  check(corrected.includes('Corrected preference') && !corrected.includes('Approved preference'), 'approved correction replaces rule')
  await call('delete_learning', { id: record.id })
  const deleted = (await call('bootstrap')).profile.rules
  check(deleted.length === 1 && deleted[0] === 'Corrected preference', 'history deletion leaves current complete snapshot unchanged')
  for (const action of ['delete_learning', 'save_profile']) {
    const blocked = await service.call(action, { id: project.id }, model)
    check(blocked.error.code === 'USER_ONLY', `${action} user boundary`)
  }
  const health = await call('health'); check(health.worker.ready, 'actual Python dependencies')
  const analysis = await call('analyze', { id: project.id }); check(analysis.characters > 0, 'actual worker analyze')
  const analyzeProject = await call('save', { content: '原稿。' })
  await call('update', { id: analyzeProject.id, content: '这是字数明显不同的当前改稿。' })
  const originalStats = await call('analyze', { id: analyzeProject.id })
  check(originalStats.source === 'original' && originalStats.characters === 3, 'analyze uses original source when UI labels source statistics')
  const styleProject = await call('save', { content: '先说明原因，再交代结果。\n````js\nPRIVATE_CODE_MARKER\n```\nSTILL_CODE_MARKER\n````\n保留态度。`INLINE_CODE_MARKER`' })
  let styleMessage
  const styleCaller = { kind: 'user', agent: { session: { id: 'style-session' }, followup: async message => { styleMessage = message } } }
  const extracted = await call('extract_style', { id: styleProject.id, expectedVersion: 1 }, styleCaller)
  check(extracted.queued && extracted.sessionId === 'style-session', 'extraction uses existing session')
  const stylePrompt = styleMessage.content[0].text
  check(stylePrompt.includes('先说明原因') && !/PRIVATE_CODE_MARKER|STILL_CODE_MARKER|INLINE_CODE_MARKER/.test(stylePrompt), 'code removed before model submission')
  check(stylePrompt.includes('save_learning_candidate') && stylePrompt.includes('projectVersion:1'), 'prompt specifies versioned tool callback')
  check((await service.call('approve', { id: extracted.learningId }, user)).error.code === 'CANDIDATE_STATE', 'queued extraction not approved')
  const duplicateRequest = await call('extract_style', { id: styleProject.id }, styleCaller)
  check(duplicateRequest.reused && duplicateRequest.learningId === extracted.learningId, 'double click reuses queued request')
  const candidate = await call('save_learning_candidate', { id: extracted.learningId, expectedVersion: 1, projectVersion: 1, rules: ['原因先行。'], note: 'Synthetic guidance', status: 'approved', profileId: 'other' }, model)
  check(candidate.profileId === styleProject.profileId && candidate.status === 'applied' && candidate.version === 2 && candidate.extractionStatus === 'completed', 'model snapshot directly applied')
  check((await call('bootstrap')).profile.rules.includes(candidate.rules[0]), 'candidate directly effective')
  const sameCandidate = await call('save_learning_candidate', { id: candidate.id, expectedVersion: 2, projectVersion: 1, rules: candidate.rules, note: candidate.note }, model)
  check(sameCandidate.version === 2 && sameCandidate.updatedAt === candidate.updatedAt, 'candidate no-op')
  check((await service.call('save_learning_candidate', { id: candidate.id, expectedVersion: 1, projectVersion: 1, rules: ['Other'] }, model)).error.code === 'VERSION_CONFLICT', 'stale candidate blocked')
  await call('update', { id: styleProject.id, content: 'Changed source.' })
  check((await service.call('save_learning_candidate', { id: candidate.id, expectedVersion: 2, projectVersion: 1, rules: ['Other'] }, model)).error.code === 'VERSION_CONFLICT', 'changed source blocks extraction callback')
  check((await service.call('extract_style', { id: styleProject.id }, user)).error.code === 'NO_AGENT', 'missing session explicit')
  check((await service.call('extract_style', { id: styleProject.id }, model)).error.code === 'USER_ONLY', 'agent cannot recurse extraction')
  const direct = await call('create_learning_candidate', { projectId: styleProject.id, expectedVersion: 2, styleVersion: (await call('bootstrap')).profile.styleVersion, rules: ['Direct abstract rule'], note: 'Synthetic', profileId: 'other', status: 'approved' }, model)
  check(direct.profileId === styleProject.profileId && direct.status === 'applied', 'direct model snapshot applied with source project identity')
  const directAgain = await call('create_learning_candidate', { projectId: styleProject.id, expectedVersion: 2, rules: direct.rules, note: direct.note }, model)
  check(directAgain.id === direct.id, 'direct candidate duplicate suppressed')
  const beforeFailure = (await call('learning')).length
  const failedQueue = await service.call('extract_style', { id: styleProject.id }, { kind: 'user', agent: { followup: async () => { throw new Error('fixture queue failure') } } })
  check(!failedQueue.ok && (await call('learning')).length === beforeFailure, 'failed queue removes request')
  const codeOnly = await call('save', { content: '```js\nCODE_ONLY\n```' })
  check((await service.call('extract_style', { id: codeOnly.id }, styleCaller)).error.code === 'EMPTY_STYLE_SOURCE', 'code-only source rejected')
  const inbox = strictInbox()
  const sdkCaller = { kind: 'user', agent: { session: { id: 'strict-sdk-session' }, followup: inbox.followup } }
  await call('generate', { id: project.id, instruction: 'First pending request' }, sdkCaller)
  await call('generate', { id: project.id, instruction: 'Second pending request' }, sdkCaller)
  check(inbox.messages.length === 2 && inbox.messages[0].id !== inbox.messages[1].id, 'two generated pending messages have unique SDK identities')
  const sdkStyleA = await call('save', { content: '第一段可提炼的测试文章。' })
  const sdkStyleB = await call('save', { content: '第二段可提炼的测试文章。' })
  const sdkRequestA = await call('extract_style', { id: sdkStyleA.id }, sdkCaller)
  const sdkRequestB = await call('extract_style', { id: sdkStyleB.id }, sdkCaller)
  check(inbox.messages.length === 4 && new Set(inbox.messages.map(x => x.id)).size === 4, 'generation and extraction share collision-free inbox')
  check(sdkRequestA.learningId !== sdkRequestB.learningId, 'two actual extraction submissions use distinct pending records')
  const sdkReuse = await call('extract_style', { id: sdkStyleB.id }, sdkCaller)
  check(sdkReuse.reused && inbox.messages.length === 4, 'dedup reuses queued record without extra message')
  assert.throws(() => inbox.followup({ content: [{ type: 'text', text: 'old malformed input' }], source: { kind: 'user' } }), /identity/)
  checks++
  assert.throws(() => inbox.followup({ ...inbox.messages[0], role: undefined }), /user role/)
  checks++
  assert.throws(() => inbox.followup(inbox.messages[0]), /already pending/)
  checks++
  const failedSdk = strictInbox(), failingSdkProject = await call('save', { content: 'SDK失败提交清理测试。' })
  const failureCount = (await call('learning')).length
  const failedSdkResult = await service.call('extract_style', { id: failingSdkProject.id }, { kind: 'user', agent: { session: { id: 'failing-sdk' }, followup: message => { failedSdk.followup(message); throw new Error('strict SDK enqueue failure fixture') } } })
  check(!failedSdkResult.ok && failedSdk.messages.length === 1 && (await call('learning')).length === failureCount, 'valid message submission error cleans queued learning request')
  check((await service.call('generate', { id: project.id }, { kind: 'user', agent: {} })).error.code === 'NO_AGENT', 'generate validates followup function before work')
  // Migration exercises real service entry points, with SDK-shaped inbox snapshots/splice.
  const legacy = text => ({ content: [{ type: 'text', text }], source: { kind: 'user' } })
  const migratableInbox = (nextTurn = [], nextStep = []) => {
    const sdk = strictInbox(), splices = []
    const inbox = { nextTurn: [...nextTurn], nextStep: [...nextStep], splice(target, index, count, inserted) {
      assert(['next-turn', 'next-step'].includes(target)); assert.equal(count, 1); assert.deepEqual(inserted, [])
      const list = target === 'next-turn' ? this.nextTurn : this.nextStep
      splices.push({ target, index }); return list.splice(index, count, ...inserted)
    } }
    return { inbox, splices, messages: sdk.messages, followup(message) { sdk.followup(message); inbox.nextTurn.push(message) } }
  }
  const migrateProject = await call('save', { content: '旧SDK消息迁移测试。' })
  const otherProject = await call('save', { content: '另一个项目保持原样。' })
  const generationLegacy = legacy(`云文工作室项目 ${migrateProject.id}，当前版本 1。任务：合成测试`)
  const validSameProject = { ...generationLegacy, id: '11111111-1111-4111-8111-111111111111', role: 'user' }
  const differentProject = legacy(`云文工作室项目 ${otherProject.id}，当前版本 1。任务：其他项目`)
  const ordinary = legacy('用户自己的普通消息')
  const keepRole = { ...generationLegacy, role: 'user' }
  const keepId = { ...generationLegacy, id: 'existing-non-uuid-identity' }
  const keepSource = { ...generationLegacy, source: { kind: 'other' } }
  const migrationInbox = migratableInbox([ordinary, validSameProject, differentProject], [keepRole, generationLegacy, keepId, keepSource])
  const migrated = await call('generate', { id: migrateProject.id, instruction: 'Migration test' }, { kind: 'user', agent: { session: { id: 'migration-session' }, ...migrationInbox } })
  check(migrated.queued && migrationInbox.splices.length === 1 && migrationInbox.splices[0].target === 'next-step' && migrationInbox.splices[0].index === 1, 'exactly one malformed project request spliced from next-step')
  check(migrationInbox.inbox.nextTurn.slice(0, 3).every((x, index) => x === [ordinary, validSameProject, differentProject][index]) && migrationInbox.inbox.nextStep.every((x, index) => x === [keepRole, keepId, keepSource][index]), 'unrelated content, other project, source, any valid identity and role preserved')
  check(migrationInbox.messages.length === 1 && migrationInbox.messages[0].role === 'user' && typeof migrationInbox.messages[0].id === 'string', 'legacy replacement submitted with complete independent identity')
  const zeroMatch = migratableInbox([ordinary, differentProject, validSameProject])
  await call('generate', { id: migrateProject.id }, { kind: 'user', agent: { ...zeroMatch } })
  check(zeroMatch.splices.length === 0 && zeroMatch.inbox.nextTurn.length === 4, 'zero migration matches preserves existing inbox')
  const ambiguous = migratableInbox([generationLegacy], [legacy(generationLegacy.content[0].text)])
  const multipleResult = await service.call('generate', { id: migrateProject.id }, { kind: 'user', agent: { ...ambiguous } })
  check(multipleResult.error.code === 'LEGACY_INBOX_AMBIGUOUS' && ambiguous.splices.length === 0 && ambiguous.messages.length === 0 && ambiguous.inbox.nextTurn.length === 1 && ambiguous.inbox.nextStep.length === 1, 'multiple malformed matches report diagnostic without modifying either list')
  const shortProject = { ...await call('save', { content: '非UUID项目。' }), id: 'short-legacy-project' }
  await service.write(`projects/${shortProject.id}.json`, shortProject)
  const shortInbox = migratableInbox([legacy(`云文工作室项目 ${shortProject.id}，当前版本 1。` )])
  await call('generate', { id: shortProject.id }, { kind: 'user', agent: { ...shortInbox } })
  check(shortInbox.splices.length === 0 && shortInbox.inbox.nextTurn.length === 2, 'non-UUID current project never triggers migration')
  let unsupportedSubmitted = false
  await call('generate', { id: migrateProject.id }, { kind: 'user', agent: { inbox: { nextTurn: {}, nextStep: [], splice() { throw new Error('unsupported inbox mutation') } }, followup() { unsupportedSubmitted = true } } })
  check(unsupportedSubmitted, 'unsupported inbox structure remains compatible without migration')
  const oldStyleProject = await call('save', { content: '旧提炼迁移保留同一学习记录。' })
  let oldStyleMessage
  const oldStyleSession = 'legacy-style-session'
  const oldStyleRequest = await call('extract_style', { id: oldStyleProject.id }, { kind: 'user', agent: { session: { id: oldStyleSession }, followup(message) { oldStyleMessage = message } } })
  const oldStyleInbox = migratableInbox([legacy(oldStyleMessage.content[0].text), differentProject, ordinary])
  const beforeStyleMigration = (await call('learning')).length
  const styleMigrated = await call('extract_style', { id: oldStyleProject.id }, { kind: 'user', agent: { session: { id: oldStyleSession }, ...oldStyleInbox } })
  check(styleMigrated.learningId === oldStyleRequest.learningId && !styleMigrated.reused && oldStyleInbox.splices.length === 1 && oldStyleInbox.messages.length === 1 && (await call('learning')).length === beforeStyleMigration, 'old style request is requeued using same learningId without duplicate candidate')
  check(oldStyleInbox.inbox.nextTurn[0] === differentProject && oldStyleInbox.inbox.nextTurn[1] === ordinary, 'style migration retains unrelated requests')
  const unboundStyle = migratableInbox([legacy(oldStyleMessage.content[0].text)])
  await call('generate', { id: migrateProject.id }, { kind: 'user', agent: { session: { id: oldStyleSession }, ...unboundStyle } })
  check(unboundStyle.splices.length === 0, 'shared old style prefix never deletes another project request')
  const wrongSessionStyle = migratableInbox([legacy(oldStyleMessage.content[0].text)])
  const wrongSessionResult = await service.call('generate', { id: oldStyleProject.id }, { kind: 'user', agent: { session: { id: 'different-session' }, ...wrongSessionStyle } })
  check(wrongSessionResult.error.code === 'LEGACY_INBOX_STATE' && wrongSessionResult.error.message.includes('sessionId') && wrongSessionStyle.splices.length === 0, 'old style candidate must belong to current session')
  const failingMigration = migratableInbox([legacy(oldStyleMessage.content[0].text)])
  const migrateFailure = await service.call('extract_style', { id: oldStyleProject.id }, { kind: 'user', agent: { session: { id: oldStyleSession }, inbox: failingMigration.inbox, followup() { throw new Error('requeue failure fixture') } } })
  check(!migrateFailure.ok && failingMigration.splices.length === 1 && !(await call('learning')).some(x => x.id === oldStyleRequest.learningId), 'failed migrated extraction removes queued learning placeholder')
  const styleToGenerate = await call('save', { content: '旧提炼切换到生成请求的清理测试。' })
  let crossMessage
  const crossCaller = { kind: 'user', agent: { session: { id: 'cross-operation' }, followup(message) { crossMessage = message } } }
  const crossRequest = await call('extract_style', { id: styleToGenerate.id }, crossCaller)
  const crossInbox = migratableInbox([legacy(crossMessage.content[0].text), ordinary])
  await call('generate', { id: styleToGenerate.id }, { kind: 'user', agent: { session: { id: 'cross-operation' }, ...crossInbox } })
  check(crossInbox.splices.length === 1 && !(await call('learning')).some(x => x.id === crossRequest.learningId) && crossInbox.inbox.nextTurn[0] === ordinary, 'generation migration clears only its canceled legacy style placeholder')
  const freshCrossRequest = await call('extract_style', { id: styleToGenerate.id }, crossCaller)
  check(freshCrossRequest.learningId !== crossRequest.learningId && !freshCrossRequest.reused, 'later extraction queues fresh work after generation cancels legacy style')
  const ambiguityProject = await call('save', { content: '提炼双重旧消息诊断。' })
  const ambiguityLegacy = legacy(`云文工作室项目 ${ambiguityProject.id}，当前版本 1。`)
  const ambiguityInbox = migratableInbox([ambiguityLegacy, legacy(ambiguityLegacy.content[0].text)])
  const ambiguityCount = (await call('learning')).length
  const extractionAmbiguity = await service.call('extract_style', { id: ambiguityProject.id }, { kind: 'user', agent: { ...ambiguityInbox } })
  check(extractionAmbiguity.error.code === 'LEGACY_INBOX_AMBIGUOUS' && ambiguityInbox.splices.length === 0 && ambiguityInbox.messages.length === 0 && (await call('learning')).length === ambiguityCount, 'ambiguous extraction never creates learning placeholder or submits task')
  await call('update', { id: oldStyleProject.id, content: '源项目已经修订。' })
  const staleStyleInbox = migratableInbox([legacy(oldStyleMessage.content[0].text)])
  await call('generate', { id: oldStyleProject.id }, { kind: 'user', agent: { session: { id: oldStyleSession }, ...staleStyleInbox } })
  check(staleStyleInbox.splices.length === 0, 'unbound or obsolete learning request never migrates by prefix alone')
  const modifiedStyleProject = await call('save', { content: '有修改的候选记录必须保留。' })
  let modifiedStyleText
  const modifiedSession = 'modified-style-session'
  const modifiedRequest = await call('extract_style', { id: modifiedStyleProject.id }, { kind: 'user', agent: { session: { id: modifiedSession }, followup(message) { modifiedStyleText = message.content[0].text } } })
  const pristine = (await call('learning')).find(x => x.id === modifiedRequest.learningId)
  for (const [field, value] of [['rules', ['User edited rule']], ['note', 'User edited note'], ['version', 2]]) {
    const changed = { ...pristine, [field]: value }
    await service.write(`learning/${changed.id}.json`, changed)
    const modifiedInbox = migratableInbox([legacy(modifiedStyleText), ordinary])
    const modifiedResult = await service.call('generate', { id: modifiedStyleProject.id }, { kind: 'user', agent: { session: { id: modifiedSession }, ...modifiedInbox } })
    check(modifiedResult.error.code === 'LEGACY_INBOX_STATE' && modifiedResult.error.message.includes(field) && modifiedInbox.splices.length === 0 && modifiedInbox.messages.length === 0 && JSON.stringify((await call('learning')).find(x => x.id === changed.id)) === JSON.stringify(changed), `modified ${field} is diagnosed and both inbox/learning remain untouched`)
  }
  const html = await call('export_html', { id: project.id }); check(html.html.includes('<html') && html.bytes > 0, 'real HTML export with source preview')
  const pptx = await call('export_pptx', { id: project.id }); check(pptx.bytes > 0, 'real PPTX export')
  const checked = await call('validate_pptx', { path: pptx.path })
  check(checked.valid && JSON.stringify(checked.texts).includes('25毫秒'), 'PPTX reopens with article text')
  const undone = await call('undo', { id: project.id }); check(undone.content.includes('20毫秒'), 'undo restores source')
  check(undone.history.length === 0, 'undo after unchanged save consumes only real edit')
  const deck = { width: 1600, height: 900, slides: [{ elements: [{ type: 'text', x: 50, y: 50, w: 500, h: 100, text: 'Native object' }] }] }
  const canonical = await call('save', { kind: 'deck', title: 'Canonical deck', deck })
  check(canonical.deck.slides[0].objects && !canonical.deck.slides[0].elements, 'element alias normalized')
  const assetPath = join(root, 'private-source.html'); await writeFile(assetPath, '<html><body><h1>Private template reference</h1></body></html>')
  const template = await call('template_upsert', { id: 'local-regression', name: '私有回归模板', description: 'Private reference', deck: canonical.deck, assets: [{ name: 'reference.html', sourcePath: assetPath }] })
  check(template.version === 1 && template.assets[0].path.startsWith('assets/'), 'private template assets stored')
  const templates = await call('templates', {}, model)
  check(templates.some(x => x.id === template.id && x.title === '私有回归模板' && x.private && !x.deck), 'metadata-only local template listing')
  check((await call('bootstrap')).templates.length === 19, 'bootstrap includes bundled and local templates')
  const builtins = templates.filter(x => x.builtIn)
  check(builtins.length === 18 && new Set(builtins.map(x => x.id)).size === 18, 'all eighteen bundled templates are discoverable')
  check(builtins.every(x => !x.private && x.hasHtml && !x.html && !x.deck && x.assets.length === 0 && Number.isInteger(x.slides) && x.slides > 0), 'bundled summaries contain public metadata only')
  const firstBuiltin = await call('template_get', { id: builtins[0].id }, model)
  for (const item of builtins) {
    const preview = await call('template_preview', { id: item.id }, model)
    check(preview.requiresSandbox && !preview.warnings.length && preview.html.includes('<html'), `offline preview: ${item.id}`)
    const fresh = await call('template_instantiate', { id: item.id, title: `Public ${item.title}` }, model)
    check(fresh.kind === 'deck' && fresh.html.length > 1000 && fresh.content.length > 10, `new project: ${item.id}`)
  }
  const restarted = await new StudioService({ dataRoot: root }).init()
  check((await restarted.templateCollection()).length === 19 && (await restarted.template(firstBuiltin.id)).updatedAt === firstBuiltin.updatedAt && (await restarted.template(template.id)).name === template.name, 'restart neither duplicates builtins nor replaces local data')
  const templateNoOp = await call('template_upsert', { id: template.id, expectedVersion: 1, name: template.name, deck: template.deck, assets: [{ name: 'reference.html', sourcePath: assetPath }] })
  check(templateNoOp.version === 1 && templateNoOp.updatedAt === template.updatedAt, 'template asset no-op')
  check((await service.call('template_upsert', { id: template.id, expectedVersion: 99, name: 'Conflict' }, user)).error.code === 'VERSION_CONFLICT', 'template version conflict')
  const instance = await call('template_instantiate', { id: template.id, title: 'New template project' }, model)
  check(instance.id !== canonical.id && instance.deck.slides[0].objects[0].text === 'Native object', 'canonical template instantiation')
  const applied = await call('apply_template', { id: styleProject.id, templateId: template.id, expectedVersion: 2 }, user)
  check(applied.version === 3 && applied.content === 'Changed source.' && applied.original.includes('先说明原因'), 'apply preserves article and original')
  check((await call('apply_template', { id: applied.id, templateId: template.id, expectedVersion: 3 })).version === 3, 'reapply no-op')
  check((await service.call('apply_template', { id: applied.id, templateId: template.id, expectedVersion: 2 }, user)).error.code === 'VERSION_CONFLICT', 'stale apply blocked')
  check((await call('template_capture', { projectId: instance.id, name: 'Captured', expectedVersion: 1 })).deck.slides.length === 1, 'capture canonical project')
  const htmlTemplate = await call('template_upsert', { name: 'HTML only', assets: [{ name: 'reference.html', sourcePath: assetPath }] })
  check((await call('template_instantiate', { id: htmlTemplate.id })).content.includes('Private template reference'), 'HTML asset template imported')
  check((await service.call('template_upsert', { name: 'bad', deck: canonical.deck, assets: [{ name: '../escape.html', sourcePath: assetPath }] }, user)).error.code === 'TEMPLATE_ASSET', 'asset traversal blocked')
  check((await service.call('template_upsert', { name: 'bad', deck: canonical.deck }, model)).error.code === 'USER_ONLY', 'model file capture blocked')
  check((await call('settings')).styleExtraction === 'session' && !(await call('settings')).localModel, 'separate local model removed')
  const commands = [], tools = [], skills = [], disposers = []
  const ctx = { effect: fn => disposers.push(fn()), commands: { register: def => { commands.push(def); return () => {} } }, tools: { register: def => { tools.push(def); return () => {} } }, skills: { register: def => { skills.push(def); return () => {} } } }
  await apply(ctx, { dataRoot: join(root, 'plugin') })
  check(commands[0].name === 'yunwen-studio' && tools[0].name === 'yunwen_studio' && skills[0].name === 'yunwen-studio', 'command tool original skill registered')
  check(skills.length === 2 && skills.some(x => x.name === 'dsh-yunwen-humanizer' && x.content.includes('确定程度') && x.source === 'bundled'), 'standalone public editing skill registered with lifecycle')
  check(tools[0].parameters.properties.action.enum.includes('save_learning_candidate') && tools[0].parameters.properties.action.enum.includes('apply_template'), 'new actions registered')
  const result = await commands[0].handler({ rawInput: JSON.stringify({ action: 'save', payload: { content: 'Shared service fixture', title: 'Shared' } }), agent: {}, signal: new AbortController().signal })
  check(result.kind === 'success', 'command returns required kind/text wire')
  const saved = JSON.parse(result.text).data
  const same = await tools[0].execute({ action: 'get', payload: { id: saved.id } }, { signal: new AbortController().signal })
  check(same.data.content === 'Shared service fixture', 'UI command and model tool use same state')
  const external = await call('save', { kind: 'deck', html: '<!doctype html><html><body><h1>External material</h1><p>Editable imported paragraph.</p></body></html>' })
  check(external.content.includes('Editable imported paragraph.') && external.importWarnings.length, 'external HTML parsed with explicit reflow note')
  const htmlEdited = await call('update', { id: external.id, html: '<!doctype html><html><body><h1>Changed HTML</h1></body></html>' })
  check(htmlEdited.content.includes('Changed HTML'), 'HTML edit updates export source')
  const unicode = await call('save', { content: '中文完整文本'.repeat(20000) })
  const unicodeAnalysis = await call('analyze', { id: unicode.id })
  check(unicodeAnalysis.hanCharacters > 0, 'UTF-8 worker bridge remains valid for a large source')
  const traversal = await service.call('get', { id: '../../outside' }, user); check(!traversal.ok, 'identifier path traversal blocked')
  const invalidImage = await service.call('save', { kind: 'deck', deck: { slides: [{ objects: [{ type: 'image', src: 'file:///private', x: 0, y: 0, w: 50, h: 50 }] }] } }, user)
  check(!invalidImage.ok, 'unembedded image rejected')
  console.log(JSON.stringify({ ok: true, checks, health: health.worker.ready, htmlBytes: html.bytes, pptxBytes: pptx.bytes, shapeCount: checked.shapeCount }))
} finally { await rm(root, { recursive: true, force: true }) }