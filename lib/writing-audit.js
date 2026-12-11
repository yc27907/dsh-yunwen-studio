import { createHash } from 'node:crypto'

// Deterministic editorial hints only. No author detection, scoring or model verdicts.
// Mask code without shifting UTF-16 offsets used by the editor.
export function maskCode(value) {
  const text = String(value || '')
  let fence = null, offset = 0
  const chars = text.split('')
  const blank = (start, end) => { for (let i = start; i < end; i++) if (chars[i] !== '\n' && chars[i] !== '\r') chars[i] = ' ' }
  for (const line of text.split('\n')) {
    const close = line.match(/^ {0,3}(`+|~+)[ \t\r]*$/)
    const open = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/)
    if (fence) { blank(offset, offset + line.length); if (close && close[1][0] === fence[0] && close[1].length >= fence.length) fence = null }
    else if (open && !(open[1][0] === '`' && open[2].includes('`'))) { fence = open[1]; blank(offset, offset + line.length) }
    else if (/^(?: {4}|\t)/.test(line)) blank(offset, offset + line.length)
    offset += line.length + 1
  }
  const masked = chars.join('')
  // Precompute the next delimiter of each length once. Advancing directly beyond
  // a closed span avoids rescanning suffixes and only blanks disjoint intervals.
  const runs = [...masked.matchAll(/`+/g)].map(m => ({ start: m.index, length: m[0].length, next: -1 }))
  const nextByLength = new Map()
  for (let i = runs.length - 1; i >= 0; i--) {
    runs[i].next = nextByLength.get(runs[i].length) ?? -1
    nextByLength.set(runs[i].length, i)
  }
  for (let i = 0; i < runs.length;) {
    const run = runs[i], close = run.next
    if (close < 0) { i++; continue }
    blank(run.start, runs[close].start + runs[close].length)
    i = close + 1
  }
  return chars.join('')
}

export function normalizeRewritePolicy(requested = 'auto', protectedText = '', genre = 'article', content = '') {
  const bad = () => { throw Object.assign(new Error('Invalid rewrite policy: protected lines must match non-code target text'), { code: 'INVALID_REWRITE_POLICY' }) }
  if (!['auto', 'faithful', 'flexible'].includes(requested) || typeof protectedText !== 'string' || protectedText.length > 10000) bad()
  const entries = protectedText.split(/\r?\n/).map(x => x.trim()).filter(Boolean), masked = maskCode(content)
  if (entries.length > 30 || entries.some(x => !masked.includes(x))) bad()
  return { requested, effective: requested === 'auto' ? genre === 'technical' ? 'faithful' : 'flexible' : requested, protectedText: entries.join('\n'), protectedEntries: entries,
    instruction: 'faithful保留原意与事实关系；flexible可调整观点侧重、意象、结构和排版，不必死守措辞。任何文体均保护代码、公式、数值单位、关键术语、条件和引用，由模型识别并报告具体片段。逐字保留用户保护内容；不编造真实个人经历、引语、数字或证据。' }
}
const contextProse = value => maskCode(value).replace(/“[^”\n]*”|「[^」\n]*」|『[^』\n]*』|"[^"\n]*"|^ {0,3}>[^\n]*/gm, x => x.replace(/[^\r\n]/g, ' '))

// Shared model guidance, not a deterministic semantic detector or a fixed outline.
// Existing quoted checks can carry structural evidence without a second review schema.
export const STRUCTURE_REVIEW_INSTRUCTION = '结构复核先用一句话概括本篇主旨，再按文体辨认段落功能（提出问题、界定前提、解释机制、举证、限制、推论等，按实际需要选择，不要求每段都有结论）。核对段落及分句之间究竟是同层并列、根基向外展开、因果、条件、递进、对照还是时序，并从原文与上下文给出依据；关系不明时标记待确认，不凭空补因果。特别检查是否把共同根基及其展开拆成一串同层事项；反复把同时/也/还互换并未修复结构。连接词出现次数或密度不是语义证明，不机械删并列、替连接词，也不把所有文体套成根基→展开的模板。原文支持时可先用较长引入句交代共同前提和统领关系，再分句或分段展开；不是把全文堆成长句，技术报告精简但保留条件、依赖、机制和结果的逻辑链。检查开头是否为本篇建立必要主题与语境，结尾是否完成本篇实际任务；识别空泛起兴、硬凑分论点、逐段拔高和重复点题形成的模板作文，口语措辞本身不证明自然。随笔可保留情绪、留白与开放收束，技术报告可直接报告结果和限制，不强制设问引入、例后推论或升华收尾。结构调整仍服从faithful/flexible和保护合同，保留技术关键语义、独立信息与确定程度；代码和引用不作为作者结构毛病的词面证据。结构问题沿用checks，quote/location精确绑定当前正文或标题，reason写清段落功能、与上下文的真实关系、原文依据及不确定处，suggestion可给出有依据的重组建议；没有问题可保留原结构，禁止仅凭连接词断言审读通过。'

const CHECKLIST = [
  { ruleId: 'personal-rules', text: '先按当前共享个人规则审读；通用提示与个人偏好冲突时服从个人规则，不改写规则。' },
  { ruleId: 'thesis-causality', text: '用一句话核对主旨，逐段检查结论、主语、前提和真实因果；不要凭空补因果，不要求所有段落构成同一种推理链。' },
  { ruleId: 'discourse-relations', text: '逐段及分句核对真实关系：同层并列、共同根基向外展开、因果、条件、递进、对照、时序等；用原文和上下文支持判断，关系不明标记待确认。连接词密度不是语义证明，不以同时/也/还换词代替结构调整，也不机械删除合理并列。' },
  { ruleId: 'paragraph-functions', text: '按本篇主旨辨认各段承担的实际功能、层级与推进，检查是否把共同前提和展开拆成同层事项，是否重复分论点或省去必要桥梁；不强制每段有结论、例后推论或根枝结构。' },
  { ruleId: 'opening-ending', text: '复核开头建立的主题、语境与结尾完成的任务是否适合本篇；检查空泛起兴、硬凑分论点、逐段拔高和重复点题的模板作文感。口语措辞本身不证明自然，技术报告、随笔和口播不套同一个引入—分论点—升华模板。' },
  { ruleId: 'structural-rhythm', text: '原文支持时用较长引入句说明共同前提与统领关系，再分句分段展开；不堆成长句，不为短句切断依赖和逻辑。技术报告精简但保留条件、机制、结果与限制，随笔可保留留白与开放收束。' },
  { ruleId: 'specific-language', text: '检查措辞是否具体、对象是否明确、衔接是否自然；技术正文保留必要术语和信息密度，不机械套用口播规则。' },
  { ruleId: 'headings', text: '标题直接指向核心内容；检查动作包装和幼稚设问，确有信息的判断保留。' },
  { ruleId: 'information-economy', text: '逐句问是否新增信息；删除无信息铺垫、口水话、重复解释、例后复述和冗余收尾，不用同义句补回。邻句是否复述结合上下文判断；保留必要条件、因果、证据及技术细节，不为缩短而压掉独立信息。' },
  { ruleId: 'rhythm-ending', text: '检查碎句、重复过渡及空泛价值收尾；短句和单字可自然保留，不为清零改过头。' },
  { ruleId: 'fidelity', text: '对照原文核对数字、标识、否定、范围、前提和推测语气；保留事实与确定程度。' },
  { ruleId: 'context-continuity', text: '第一轮逐句核对主语、指代、视角、感受主体、近邻同根或近义重复与段落承接；有意复沓、引用和合理人称变化可以保留。' },
  { ruleId: 'rewrite-policy', text: '按rewritePolicy编辑，识别并报告代码、公式、数值单位、关键术语、条件、引用及用户保护内容。flexible允许调整观点侧重、意象、结构和排版，不编造真实经历、引语、数字或证据。' },
  { ruleId: 'two-pass-read', text: '第二轮通读全文，复核主旨、视角、语气和段落连续性；发现具体问题给出精确旧句、建议新句（suggestion）与理由，不以零命中当通过。' },
  { ruleId: 'author-read', text: '通篇审读实际交付内容，留待作者核对语气；机器零命中不代表自然或通过，也不判断作者的 AI 身份。' },
]

export const originalHash = text => createHash('sha256').update(String(text || '')).digest('hex')

const reviewSource = source => source === 'draft' ? 'current' : source

export function validateWritingReview(review, audit, content, title = '') {
  const bad = () => { throw Object.assign(new Error('Review must match current content, original and shared rules, with nonempty quoted checks'), { code: 'INVALID_WRITING_REVIEW' }) }
  if (!review || typeof review !== 'object' || review.contentHash !== audit.contentHash || review.originalHash !== audit.originalHash || review.profileId !== audit.profile?.id || review.styleVersion !== audit.profile?.styleVersion || reviewSource(review.source) !== reviewSource(audit.source) || review.genre !== audit.genre || (review.rewritePolicy ?? 'auto') !== audit.rewritePolicy.requested || (review.protectedText ?? '') !== audit.rewritePolicy.protectedText || !Array.isArray(review.checks) || !review.checks.length || review.checks.length > 100) bad()
  const inputs = { content, title }, masks = { content: maskCode(content), title: maskCode(title) }
  const checks = review.checks.map(check => {
    if (!check || !['ruleId', 'quote', 'conclusion', 'reason'].every(k => typeof check[k] === 'string' && check[k].trim() && check[k].length <= 10000)) bad()
    const loc = check.location
    if (!loc || !['content', 'title'].includes(loc.field) || !Number.isInteger(loc.start) || !Number.isInteger(loc.end) || loc.start < 0 || loc.end <= loc.start) bad()
    const input = inputs[loc.field], masked = masks[loc.field]
    if (input.slice(loc.start, loc.end) !== check.quote || masked.slice(loc.start, loc.end) !== check.quote || !check.quote.trim()) bad()
    if (check.suggestion !== undefined && (typeof check.suggestion !== 'string' || !check.suggestion.trim() || check.suggestion.length > 10000)) bad()
    return { ...(check.suggestion !== undefined ? { suggestion: check.suggestion } : {}), ruleId: check.ruleId, quote: check.quote, location: { field: loc.field, start: loc.start, end: loc.end }, conclusion: check.conclusion, reason: check.reason }
  })
  return { rewritePolicy: audit.rewritePolicy.requested, protectedText: audit.rewritePolicy.protectedText, contentHash: review.contentHash, originalHash: review.originalHash, profileId: review.profileId, styleVersion: review.styleVersion, source: review.source, genre: review.genre, checks, provenance: 'model-self-report', recordedAt: new Date().toISOString() }
}

const FINDING_LIMIT = 200, LOCATION_LIMIT = 20, SEQUENCE_LIMIT = 50, QUOTE_LIMIT = 500
const lineStarts = input => { const starts = [0]; for (let i = 0; i < input.length; i++) if (input.charCodeAt(i) === 10) starts.push(i + 1); return starts }

export function writingAudit({ content = '', original, title = '', source = 'draft', genre = 'article', profile = null, review = null, rewritePolicy = 'auto', protectedText = '' } = {}) {
  const text = String(content), masked = maskCode(text), findings = [], comparisonFindings = []
  let machineTotal = 0, comparisonTotal = 0, detailTruncated = false
  const policy = normalizeRewritePolicy(rewritePolicy, protectedText, genre, text)
  const contentHash = createHash('sha256').update(JSON.stringify({ content: text, title: String(title), genre, rewritePolicy: { requested: policy.requested, effective: policy.effective, protectedText: policy.protectedText } })).digest('hex')
  const lines = { content: lineStarts(text), title: lineStarts(String(title)), original: lineStarts(typeof original === 'string' ? original : '') }
  const locate = (start, end, field = 'content') => {
    const starts = lines[field]; let low = 0, high = starts.length
    while (low + 1 < high) { const mid = (low + high) >>> 1; if (starts[mid] <= start) low = mid; else high = mid }
    return { field, start, end, line: low + 1, column: start - starts[low] + 1 }
  }
  const add = (ruleId, start, quote, message, explanation, field = 'content') => {
    machineTotal++
    if (findings.length >= FINDING_LIMIT) return
    const excerpt = quote.slice(0, QUOTE_LIMIT), quoteTruncated = excerpt.length < quote.length
    detailTruncated ||= quoteTruncated
    findings.push({ id: `${ruleId}:${field}:${start}`, ruleId, severity: 'hint', message, explanation, location: locate(start, start + excerpt.length, field), quote: excerpt, ...(quoteTruncated ? { quoteTruncated: true } : {}) })
  }
  const compare = build => { comparisonTotal++; if (comparisonFindings.length < FINDING_LIMIT) comparisonFindings.push(build()) }
  const scan = (regex, ruleId, message, explanation) => { for (const m of masked.matchAll(regex)) add(ruleId, m.index, text.slice(m.index, m.index + m[0].length), message, explanation) }
  scan(/赋能|抓手|时代的浪潮|不难发现|毋庸置疑|综上所述|总而言之|说白了|说到底|简单来说/g, 'stock-expression', '可能存在模板化表达', '结合上下文与个人规则判断是否有具体信息；命中词表不是质量结论，也不要求机械替换。')
  const headingCheck = (heading, start, field) => {
    const lastSentence = heading.slice(heading.lastIndexOf('。') + 1)
    if (/^(?:先|接下来|最后|首先|让我们|带你|教你|一起)(?:[\s，,:：]|[\u4e00-\u9fff])/.test(heading) || (/[？?]$/.test(heading) && /怎么|如何|为什么|哪几|什么/.test(lastSentence))) add('heading-packaging', start, heading, '核对标题是否直接指向核心内容', '动作包装或引导设问可能遮住主题；准确的问题型研究标题和有信息的判断可以保留。', field)
  }
  if (String(title).trim()) headingCheck(String(title), 0, 'title')
  for (const m of masked.matchAll(/^ {0,3}#{1,6}[ \t]+([^\n\r]+)/gm)) { const start = m.index + m[0].indexOf(m[1]); headingCheck(m[1], start, 'content') }
  scan(/(?:这不仅|这也|这将|让我们|让用户|从而)[^。！？\n]{0,45}(?:价值|未来|无限可能|美好|新篇章|体验|效率)[。！？]?/g, 'value-ending', '核对是否为冗余价值收尾', '只有在增加独立信息或补足必要推论时保留；不要删去真实结果、指标和必要因果。')
  scan(/(?:[^\s。！？\n]{1,7}[。！？][ \t]*){3,}/g, 'short-sentence-run', '连续短句，建议通读衔接', '可能适合停顿、标签或强调；仅在同一意思被切碎时合并，不用统一句长。')
  if (genre === 'spoken') scan(/(?:^|[，。！？；\n])(?:查|测|改|看|做)(?=[，。！？；\n])/g, 'spoken-single-verb', '口播单字动作提示', '按意思核对是否需要完整动词；单字和双字可以交替，不自动替换，不应用于技术正文。')
  const contextual = contextProse(text), last = new Map()
  for (const m of contextual.matchAll(/值得一提的是|需要指出的是|从某种意义上来说|众所周知的是/g)) add('information-padding', m.index, text.slice(m.index, m.index + m[0].length), '核对铺垫是否增加信息', '仅为提示；确无新增信息时直接删去，不用同义句补回。引出必要条件、因果、证据或技术细节时保留相应内容，不一律删句。')
  // Finite vocabulary and fixed neighbourhood: a single linear pass, never suffix rescans.
  for (const m of contextual.matchAll(/想到|想起|回想|记起|回忆|感觉|感受|觉得/g)) {
    const family = /想|记|忆/.test(m[0]) ? 'memory' : 'feeling', previous = last.get(family)
    if (previous && m.index - previous.index <= 80 && !/[。！？\n]/.test(contextual.slice(previous.index, m.index))) add('nearby-repetition', previous.index, text.slice(previous.index, m.index + m[0].length), '核对近邻同根或近义表达是否重复', '可能是有意复沓或不同含义，请结合上下文判断；不机械替换同义词。')
    last.set(family, { index: m.index })
  }
  for (const m of contextual.matchAll(/[^。！？\n]{0,180}(?:感觉|感受)[^。！？\n]{0,60}/g)) {
    if (/(?:那种|这种|那份|这份)/.test(m[0]) && /被|淡了|消失|变淡/.test(m[0]) && !/我(?:的|觉得|感觉)|他(?:的|觉得|感觉)|她(?:的|觉得|感觉)|读者|作者/.test(m[0])) add('ambiguous-experiencer', m.index, text.slice(m.index, m.index + m[0].length), '核对感受主体及动作归属', '确认是谁翻看、谁写下或传出、谁产生或失去感受；上下文可能已交代，不自动补造主体。')
  }
  let firstPerson = false
  for (const m of contextual.matchAll(/[^。！？\n]+[。！？]?/g)) {
    const sentence = m[0]
    if (/(?:^|[，；：\s])我(?:们)?|^我/.test(sentence)) firstPerson = true
    if (firstPerson && /(?:曾经|曾|当年)在这里(?:做过|写过|留下)/.test(sentence) && !/我|他|她|人们|同事|作者|读者|有人|你/.test(sentence)) add('perspective-shift', m.index, text.slice(m.index, m.index + sentence.length), '核对前后叙述视角是否连续', '前文第一人称与此处省略主体可能衔接不清，也可能是自然省略；逐句通读后判断。')
  }
  for (const entry of policy.protectedEntries) add('protected-text', masked.indexOf(entry), entry, '用户指定逐字保护的内容', '改写与建议须保留该原句或关键内容；这是保护提示，并非文字错误。')
  if (typeof original === 'string' && original !== text) {
    const before = maskCode(original)
    const groups = [
      ['numbers', /(?<![A-Za-z0-9_])\d+(?:[.,]\d+)*(?:%|％|倍|万|亿|ms|MB|GB|秒|分钟)?/g, '数字或单位'],
      ['identifiers', /\b[A-Za-z_][A-Za-z0-9_]*(?:[./:-][A-Za-z0-9_]+)*\b/g, '英文标识或名称'],
      ['conditions', /并非|不是|不再|不得|不能|没有|未必|未|不|仅当|只有|除非|如果|若|仅|至少|至多|最多|最少|可能|或许|大约|预计|部分|全部|一定|必须|通常|一般|始终|从不/g, '否定、条件、范围或确定程度'],
      ['classifiers', /一(?:个|项|种|次|份|条|段|位|套|组|本|张|台)/g, '「一」与量词'],
    ]
    const tokens = (input, regex) => {
      const list = [], occurrences = new Map()
      for (const m of input.matchAll(regex)) {
        const token = { value: m[0], index: m.index }; list.push(token)
        if (!occurrences.has(token.value)) occurrences.set(token.value, [])
        occurrences.get(token.value).push(token)
      }
      return { list, occurrences }
    }
    for (const [group, regex, label] of groups) {
      const { list: a, occurrences: ca } = tokens(before, regex), { list: b, occurrences: cb } = tokens(masked, regex)
      if (a.length === b.length && a.some((x, i) => x.value !== b[i].value) && [...ca].every(([value, hits]) => cb.get(value)?.length === hits.length)) {
        const at = a.findIndex((x, i) => x.value !== b[i].value), current = b[at]
        compare(() => {
          const quote = current.value.slice(0, QUOTE_LIMIT), sequenceOmitted = Math.max(0, a.length - SEQUENCE_LIMIT)
          detailTruncated ||= sequenceOmitted > 0 || quote.length < current.value.length || a.some(x => x.value.length > QUOTE_LIMIT)
          return { id: `change:${group}:order`, ruleId: `changed-${group}`, severity: group === 'classifiers' ? 'hint' : 'verify', message: `${label}顺序变化，请核对对应对象和作用范围`, explanation: '同一组词的出现次数相同，但顺序变化可能改变数字归属或限定条件。正常重排也会触发提示。', quote, location: locate(current.index, current.index + quote.length), beforeSequence: a.slice(0, SEQUENCE_LIMIT).map(x => x.value.slice(0, QUOTE_LIMIT)), afterSequence: b.slice(0, SEQUENCE_LIMIT).map(x => x.value.slice(0, QUOTE_LIMIT)), sequenceOmitted, quoteTruncated: quote.length < current.value.length }
        })
      }
      for (const value of new Set([...ca.keys(), ...cb.keys()])) {
        const oldHits = ca.get(value) || [], hits = cb.get(value) || [], oldCount = oldHits.length, newCount = hits.length
        if (oldCount === newCount) continue
        compare(() => {
          const at = hits[0]?.index, quote = value.slice(0, QUOTE_LIMIT), originalLocationsOmitted = Math.max(0, oldHits.length - LOCATION_LIMIT)
          detailTruncated ||= originalLocationsOmitted > 0 || quote.length < value.length
          return { id: `change:${group}:${comparisonFindings.length}`, ruleId: `changed-${group}`, severity: group === 'classifiers' ? 'hint' : 'verify', message: `${label}出现次数变化，请对照原文核对`, explanation: '这是词面差异提示，可能来自正常重述或移位；不代表事实错误，不自动恢复。', quote, beforeCount: oldCount, afterCount: newCount, location: at === undefined ? null : locate(at, at + quote.length), originalLocations: oldHits.slice(0, LOCATION_LIMIT).map(x => locate(x.index, x.index + quote.length, 'original')), originalLocationsOmitted, quoteTruncated: quote.length < value.length }
        })
      }
    }
  }
  const audit = {
    schemaVersion: 1, rewritePolicy: policy, contentHash, originalHash: originalHash(original), profileId: profile?.id ?? null, styleVersion: profile?.styleVersion || 0, source, genre,
    machine: { status: machineTotal || comparisonTotal ? 'hints' : 'no-hits', findings, limit: FINDING_LIMIT, total: machineTotal, omitted: Math.max(0, machineTotal - findings.length), truncated: machineTotal > findings.length },
    comparison: { available: typeof original === 'string', findings: comparisonFindings, limit: FINDING_LIMIT, total: comparisonTotal, omitted: Math.max(0, comparisonTotal - comparisonFindings.length), truncated: comparisonTotal > comparisonFindings.length },
    truncation: { truncated: machineTotal > findings.length || comparisonTotal > comparisonFindings.length || detailTruncated, machineOmitted: Math.max(0, machineTotal - findings.length), comparisonOmitted: Math.max(0, comparisonTotal - comparisonFindings.length), detailTruncated, locationLimit: LOCATION_LIMIT, sequenceLimit: SEQUENCE_LIMIT, quoteLimit: QUOTE_LIMIT },
    modelReview: { status: 'not-reviewed', contentHash, checklist: CHECKLIST.map(x => ({ ...x })), instruction: `请由 DSH 当前会话模型按清单审读本次内容；本接口不调用另起的模型服务，也未记录审读通过。${STRUCTURE_REVIEW_INSTRUCTION}` },
    profile: profile ? { id: profile.id, styleVersion: profile.styleVersion || 0, rules: [...(profile.rules || [])] } : null,
    notice: '确定性审计只提供编辑线索。零命中不等于自然；个人规则优先，不为清零改过头，不作作者身份检测。',
  }
  if (audit.truncation.truncated) audit.notice += ` 展示已截断：机器提示省略 ${audit.machine.omitted} 条，比较提示省略 ${audit.comparison.omitted} 条；每类最多 ${FINDING_LIMIT} 条，原文位置最多 ${LOCATION_LIMIT} 处、顺序样本最多 ${SEQUENCE_LIMIT} 项、引用最多 ${QUOTE_LIMIT} 个 UTF-16 单位。完整正文仍须通篇审读。`
  if (review) {
    try {
      const validated = validateWritingReview(review, audit, text, String(title)), checkedRuleIds = [...new Set(validated.checks.map(x => x.ruleId))]
      const remainingRuleIds = CHECKLIST.map(x => x.ruleId).filter(x => !checkedRuleIds.includes(x))
      audit.modelReview = { ...audit.modelReview, status: 'reviewed', coverage: { status: remainingRuleIds.length ? 'partial' : 'checklist-covered', checkedRuleIds, remainingRuleIds }, record: { ...validated, recordedAt: review.recordedAt || validated.recordedAt }, instruction: '仅记录所列引用与规则的模型自述审读，非整篇通过、事实验证或作者认可；未覆盖项目仍待审读。' }
    }
    catch { audit.modelReview = { ...audit.modelReview, status: 'stale', instruction: '已有审读与本次内容、原文或共享规则不匹配，请重新交给当前 DSH 会话审读。' } }
  }
  return audit
}
