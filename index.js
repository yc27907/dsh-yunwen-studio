import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { StudioService, PACKAGE_DIR } from './lib/service.js'

export const name = 'dsh-yunwen-studio'
export const inject = ['commands', 'tools', 'skills']
const ACTIONS = ['bootstrap','health','list','get','save','update','undo','versions','diff','export_html','export_pptx','validate_pptx','analyze','profiles','save_style','settings','learning','extract_style','save_learning_candidate','create_learning_candidate','templates','template_get','template_preview','template_instantiate','apply_template']

export async function apply(ctx, config = {}) {
  const service = await new StudioService(config).init()
  const skillPath = join(PACKAGE_DIR, 'skills', 'yunwen-studio', 'SKILL.md')
  const skillContent = (await readFile(skillPath, 'utf8')).replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '')
  ctx.effect(() => ctx.skills.register({ name: 'yunwen-studio', description: '在云文工作室润色原创文章、逐页编辑演示稿并导出可编辑 PPTX，使用当前会话工具保存项目。', source: 'bundled', path: skillPath, resourceBase: { kind: 'directory', path: join(PACKAGE_DIR, 'skills', 'yunwen-studio') }, content: skillContent }), 'yunwen-studio: original bundled skill')
  const humanizerPath = join(PACKAGE_DIR, 'skills', 'dsh-yunwen-humanizer', 'SKILL.md')
  const humanizerContent = (await readFile(humanizerPath, 'utf8')).replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '')
  ctx.effect(() => ctx.skills.register({ name: 'dsh-yunwen-humanizer', description: '润色中文文章、技术文档和口播稿，减少空话与机械表达，保留事实、引用和作者声音。', source: 'bundled', path: humanizerPath, resourceBase: { kind: 'directory', path: join(PACKAGE_DIR, 'skills', 'dsh-yunwen-humanizer') }, content: humanizerContent }), 'dsh-yunwen-studio: public editing skill')
  ctx.effect(() => ctx.commands.register({
    name: 'yunwen-studio', description: '云文工作室：项目、原创文本、演示文稿与个人风格资料',
    input: { hint: '{"action":"bootstrap","payload":{}}' }, recordInput: false,
    handler: async ({ agent, rawInput, signal }) => {
      let request
      try { request = JSON.parse(rawInput.trim() || '{}') }
      catch { return { kind: 'error', text: JSON.stringify({ ok: false, error: { code: 'INVALID_JSON', message: 'Command input must be JSON' } }) } }
      const result = await service.call(request.action, request.payload || {}, { kind: 'user', agent, signal })
      return { kind: result.ok ? 'success' : 'error', text: JSON.stringify(result) }
    },
  }), 'yunwen-studio: user command')
  ctx.effect(() => ctx.tools.register({
    name: 'yunwen_studio', description: '云文工作室：读写原创文章与1600×900 deck，保存版本、局部修改、撤销、分析、全局共享语法与表达资料及HTML/PPTX导出。生成后用update回写完整content或deck；局部修改用find/replace或slideIndex/slide。模型可读取当前全局资料并用 save_style 整份覆盖，保存即生效；版本冲突先读取最新状态。',
    parameters: {
      type: 'object', properties: {
        action: { type: 'string', enum: ACTIONS, description: 'Studio operation' },
        payload: { type: 'object', description: 'Load yunwen-studio skill for full contracts. get/update/undo/exports/diff require id; update uses expectedVersion and content, find/replace/all, or slideIndex/slide. save/update accept title,kind,content,original,html,deck. analyze is read-only: {id?,content?,original?,title?,source:current|original|draft,genre:article|technical|spoken,rewritePolicy:auto|faithful|flexible,protectedText?}; legacy {id} targets original. protectedText is at most 30 exact non-code lines/10000 UTF16. writingAudit returns bound hashes, policy, located hints and model checklist; zero hits is not approval. Review-only update requires existing id, integer expectedVersion, writingReview:{contentHash,originalHash,profileId,styleVersion,source,genre,rewritePolicy,protectedText,checks:[{ruleId,quote,location:{field:content|title,start,end},conclusion,reason,suggestion?}]}; use canonical policy fields from audit; exact non-code UTF16 quotations required. Review cannot mix manuscript edits; partial/model-self-report is not whole-document or fact approval. bootstrap/profiles use settings.activeProfileId, not project profile. save_style uses complete rules and expectedVersion=styleVersion, applies immediately. create_learning_candidate uses projectId,expectedVersion,styleVersion,rules,note; save_learning_candidate uses id,expectedVersion,projectVersion,rules,note and stored global binding. Re-read conflicts; deleted records stay deleted. template_get/preview/instantiate require id; preview embeds local dependencies for sandbox iframe; apply_template requires id,templateId,expectedVersion. Profile identity/hardware changes and extract_style are UI-only.', additionalProperties: true },
      }, required: ['action','payload'], additionalProperties: false,
    },
    output: { schema: { type: 'object', properties: { ok: { type: 'boolean' }, data: {}, error: {} }, required: ['ok'], additionalProperties: false },
      render: (_args, result) => [{ type: 'text', text: JSON.stringify(result) }] },
    execute: (args, exec) => service.call(args.action, args.payload, { kind: 'agent', agent: exec.agent, signal: exec.signal }),
  }), 'yunwen-studio: shared agent tool')
}
