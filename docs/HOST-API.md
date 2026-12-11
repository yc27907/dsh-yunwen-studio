# 云文工作室 Host API

适配已安装 DSH 0.2.2-rc.5。独立原创实现；不安装或修改活动 profile。

## 接线

Host `apply(ctx,config)` 依赖 commands、tools、skills，注册均附带 Cordis effect disposer。用户 UI 使用现有根会话作为命令桥接。查看或编辑共享资料不需先选工作会话，UI 自动借用连接；底层仍至少需要一个 DSH 根会话。只有模型执行任务需要用户明确选择目标，借用连接不自动选择生成目标：

```js
const remote = await ctx.remote.commands.execute(sessionId, '/yunwen-studio '+JSON.stringify({action,payload}), [])
const execution = remote.value // RemoteResult 成功时
const response = JSON.parse(execution.result.text)
```

命令返回 `{kind:'success'|'error',text:JSON.stringify(response)}`，业务返回统一为 `{ok:true,data}` 或 `{ok:false,error:{code,message}}`。模型调用工具 `yunwen_studio({action,payload})`，使用同一个 StudioService 与持久状态。用户身份由注册入口固定，payload 中的身份声明不生效。

原创 `yunwen-studio` skill 用真实 `ctx.skills.register` 注册，读取包内 SKILL.md 并声明目录 resourceBase。目录保持在包中，无须复制到用户技能目录。Host 工具在步骤开始时解析可用集合；已经发出的模型请求保持其原工具表，后续步骤及会话仍受预设工具过滤控制。本轮未实测当前会话热加载；GUI 几何验收范围见下方验证记录。

## 操作

模型与 UI 共享：bootstrap / health / list / get / save / update / undo / versions / diff / export_html / export_pptx / validate_pptx / analyze / profiles / save_style / settings / learning / create_learning_candidate / save_learning_candidate / templates / template_get / template_preview / template_instantiate / apply_template。

仅用户命令入口：import / delete / generate / save_profile / delete_profile / select_profile / save_settings / capture_learning / approve / update_learning / delete_learning / extract_style / template_upsert / template_capture。

- `save/update`: `{id?,title?,kind?:'article'|'deck',content?,original?,html?,deck?,profileId?,expectedVersion?}`。更新接受 `find,replace,all` 或 `slideIndex,slide`。文字替换须唯一匹配，除非显式 all。保存旧版本，最近100份；版本冲突返回 VERSION_CONFLICT。
- `get/undo/analyze/export_html/export_pptx`: `{id}`。
- `versions`: `{id}`；`diff`: `{id,version?}`，默认对比上个保存版本。
- `import`: `{path,title?}`，绝对路径、显式选择的本地文件、上限30MiB。没有文件/目录自动扫描。外部HTML只解析而不执行，保留原始HTML并生成文本/受支持deck；自由DOM/CSS重排会显示说明。
- `export_html` 返回 `{path,bytes,report,html}`。article 使用净化且禁脚本的静态 iframe；rawHTML deck 复用模板 opaque `sandbox="allow-scripts"` 与断网 CSP，不含 allow-same-origin，不赋予 Host 文件访问。`export_pptx` 返回 `{path,bytes,report}`。两者写入用户root/exports下新文件，模型没有任意输出覆盖路径。`validate_pptx` 接收该目录中的 `{path}`。
- `save_profile`（仅用户）：`{id?,name,manualRules?:string[],rules?:string[]}`，保留资料身份/名称的服务权限。语法与表达规则使用 save_style；默认资料为空。
- `select_profile`（仅用户）：`{id}`；`delete_profile`（仅用户）：`{id}`。当前生效资料来自 settings.activeProfileId，独立于会话与旧 project.profileId。
- `save_settings`: `{pythonPath?}`。`styleExtraction` 固定为 `session`；旧 `localModel` 配置在初始化及保存设置时移除，Host 不调用独立模型服务。
- `capture_learning`: `{projectId,category?,note?}`，创建pending私有记录，保存当前snapshot及最近修订comparison；类别支持作品、版式与配色字体、改稿对照等用户文本。
- `extract_style`（仅用户）：`{id,expectedVersion?}`，用户点击并选择会话提交。提示包含排除代码的原文、当前稿、当前全局 rules/styleVersion。创建 queued 来源记录，返回 `{queued:true,learningId,projectId,projectVersion,sessionId}`，投递失败清理空占位。
- `save_style`：`{rules:string[],expectedVersion,note?,sourceProjectId?}`。rules 为完整全局字符串数组，expectedVersion 为当前 active profile.styleVersion，立即覆盖生效；相同规则幂等。返回 active profile 含 rules/styleVersion/styleHistory（最近 50 份）。VERSION_CONFLICT 先读最新再写，无人工认可前置。
- `create_learning_candidate`：`{projectId,expectedVersion,styleVersion,rules:string[],note}`。expectedVersion 为项目版本，styleVersion 为当前全局版本，rules 为整份快照，立即应用并保存来源。已有 queued 请求应回写原 id。
- `save_learning_candidate`：`{id,expectedVersion,projectVersion,rules:string[],note?}`。沿用回调，内部核对队列保存的 globalProfileId/styleVersion，无需 payload.styleVersion。完整规则立即覆盖生效；版本变化返回 VERSION_CONFLICT，已删除记录不复活。
- `templates` / `template_get`：列表省略 deck/html，增加 `title:name,private:true,slides,hasHtml`；get 接受 `{id}`，返回完整私有模板元数据与 canonical deck/html。
- `template_upsert`（仅用户）：`{id?,expectedVersion?,name,description?,deck?,html?,assets?:[{name,sourcePath}]}`。资产 sourcePath 为显式绝对本地文件，最多 30 份、每份 50MB；name 为受支持扩展名的普通文件名。复制进私有 `template-assets/<id>/<sha256>-<name>`；相同元数据/资产不增版本，冲突返回 VERSION_CONFLICT。
- `template_capture`（仅用户）：`{projectId,name?,description?,expectedVersion?}`，从项目创建私有模板。
- `template_instantiate`：`{id,title?,profileId?,expectedVersion?}`，优先复用 deck，否则只解析 HTML（含私有 HTML 资产），保存为新项目；不修改原模板。
- `apply_template`：`{id:projectId,templateId,expectedVersion}`，保留项目正文、原稿，替换版式参考（含样例文本）并清理过期 HTML，创建可撤销版本。须通过 generate 再以当前文章重排。相同模板重复应用为 no-op。
- `capture_learning / update_learning / approve` 保留旧入口兼容，不构成认可前置；新 UI 无认可按钮。
- `delete_learning`：`{id}`，删除历史来源记录；生效规则以完整快照保存，不从历史无限累加。模型可用 save_style 整份纠正。
- `generate`：`{id,expectedVersion?,instruction?,mode?,pageIndex?,objectId?,designRoute?,genre?,rewritePolicy?,protectedText?}`，向用户选择的现有会话投递。提示含原稿/HTML/deck、原创 skill、公共规则及当前全局生效资料，不读取旧 project.profileId 作为生效来源。HTML 最多 80000 字符并标记截断，模型用 update 回写。

## 0.4.1 编辑合同

analyze 支持只读 `{id?,content?,original?,title?,source?:current|original|draft,genre?:article|technical|spoken,rewritePolicy?:auto|faithful|flexible,protectedText?:string}`。legacy `{id}` 仍分析原稿。generate 接受同一 genre/rewritePolicy/protectedText；mode:audit 只审读，其他模式按范围改稿。auto 对 technical 解析为 faithful，其他文体为 flexible；严谨非技术文体应显式 faithful。任何模式均保护技术关键含义和事实证据，不编造真实经历。

protectedText 输入上限 10000 UTF-16，一行一条、最多 30 条，逐行 trim/去空行；每条须精确存在本次目标非代码正文，否则 INVALID_REWRITE_POLICY。writingAudit.rewritePolicy 返回 requested/effective/protectedText/protectedEntries/instruction。requested/effective/canonical protectedText 进入 contentHash，切换策略或范围使旧审读 stale。

article save/update 显式带 protectedText 时，服务对旧正文（如存在）及最终正文双向校验条目的非代码精确存在性；find/replace 亦在形成最终正文后校验，失败保持正文、历史和版本。生成模型须回传 rewritePolicy/protectedText。省略字段的旧调用不形成持久锁，deck 沿用旧写入逻辑。该检查只证明字面存在，技术语义由模型复核。

审读回写使用现存 id、整数 expectedVersion 以及 writingReview:{contentHash,originalHash,profileId,styleVersion,source,genre,rewritePolicy:requested,protectedText:canonical,checks:[{ruleId,quote,location:{field:content|title,start,end},conclusion,reason,suggestion?}]}。精确非代码引文与绑定校验通过后，仅写独立元数据；不改正文/历史/版本，partial 或 checklist-covered 不代表全文通过或事实验证。draft/current 的相同对象可共享绑定。suggestion 是建议，未自动应用。

新增近邻重复、感受主体歧义、视角跳跃及口水铺垫提示，仅作线索；引用/代码排除这组启发式。模型第一轮逐句检查上下文和信息增量，第二轮通读；删去无新增信息的铺垫、重复解释、例后复述和冗余收尾，保留必要条件、因果及技术细节。

## 0.4.2 结构复核与 deck 设计投递

模型清单新增 `discourse-relations/paragraph-functions/opening-ending/structural-rhythm`，检查主旨、段落功能、共同根基及展开与合理并列、真实关系和首尾任务；长引入可合理拆分，技术精简保留逻辑，不强制每文同一因果链或模板。连接词次数/密度不充当语义证据。结构结论复用现有 `checks[].quote/location/conclusion/reason/suggestion?`，reason 说明上下文关系、原文依据和未决项；建议不自动应用，partial/checklist-covered 不代表全文或事实通过。保护、策略绑定、代码和引用排除及审读元数据原子性合同保持不变。

仅非 audit 的 deck generate 追加运行时设计指引；`designRoute` 可为 `auto`、`swiss-grid`、`editorial-boundary`、`industrial-signal`，省略/null 同 auto。auto 列出三条开放候选供当前模型选择，用户明确风格优先，也允许候选以外的有依据路线；instruction 中提及或否定路线不触发关键词选路。未知字段值返回 `INVALID_DESIGN_ROUTE`，不调用 followup；expectedVersion 不匹配仍先返回 VERSION_CONFLICT。article 不验证 deck 路线、不注入 deck 专属运行时合同（共用 skill 文本仍包含各工作流说明）。`mode:"slide"` 保留 pageIndex 的零基页号及可选 objectId，提示限定指定页/对象、其余保持原状。

生成消息保留真实 UserMessage 形状：独立 UUID、role:user、text content、source.kind:user；queued 只表投递成功，不表内容已生成。自定 deck.width/height 同时进入设计合同与回写示例，保持源绝对坐标；新建默认 1600×900。播放器负责唯一整体等比缩放，iframe 外壳不二次 scale，响应式适配不回写几何。跨屏验收包括宽/窄屏、嵌入/导出、键盘/讲稿、长文本和中文换行，未实测项单独标待验。

原生导出保留 text/rect/line/image 可编辑对象；复杂局部栅格化及字体/自由 CSS 降级以报告为准，fade/wipe/fly-up 为近似入场。结构化校验不代表模型语义、像素视觉或 PPT 实播。已知 rich-text runs 尚未实现：本地教学参考模板第7页 metadata 的 52px 数字与 18px 后缀导出被拍平为 52px 并折行，状态 `partial_render_review`；旧模板没有全面无损的验收结论。制作/审查视觉时按需加载 ui-design/ppt-studio 并读取实际沙盒预览；参考资产只作本地教学，不写个人偏好、不分发私人材料。

字体选型为模型指导，没有新增安装字体或复制字体文件的 API。中文（如 MiSans、OPPO Sans 4.0、HarmonyOS Sans SC、舟方日明）与拉丁（如 Neo Sans Pro、DIN1451 Mittelschrift、Myriad Pro）分别选型，按角色配置并检查缺字回退；系统存在性与目标查看器呈现须实测，名称不证明安装或使用许可，发行包不含字体二进制。

客户端全屏对照左右独立滚动，窄屏上下独立滚动，不强制行对齐。rawHTML deck 与模板共用 opaque allow-scripts iframe 和断网 CSP：connect/frame/object/form/base 均限制，保留必要内联/嵌入资源；article 静态净化禁脚本。不要把预览隔离合同表述为浏览器已实测。

## 数据

Project: `{id,title,kind,content,original,html,deck,profileId,version,history,createdAt,updatedAt}`，HTML导入另有importWarnings。列表省略大字段。模型get省略完整history，保留versions计数；UI可获取历史用于原稿与修订查看。

Deck（1600×900 是新建默认，已有自定画布保留）: `{width:1600,height:900,slides:[{id,title,background,notes,objects:[{id,type,x,y,w,h,text,...}]}]}`。对象为text/rect/line/image；elements输入被归一为objects。图片仅嵌入data:image，不通过模型输出读取任意本地图片。文字与图形保持分开编辑。动画和字体、自由CSS差异以engine报告为准。

Learning 保留 projectId/profileId、rules、snapshot/comparison、status 与提炼状态等历史/来源字段；queued 请求另保存 globalProfileId/styleVersion 用于回写并发检查。旧 pending/approved 是兼容状态，不是生效门槛。初始化一次性去重汇总旧已完成 pending/approved 记录到当前全局资料，queued 不提前应用；之后完整覆盖。私人 snapshot/comparison 留在独立用户 root。

默认root为 `DSH_YUNWEN_DATA_DIR`，否则 `DSH_DATA_DIR || DSH_PROFILE_DIR || ~/.dsh` 下的yunwen-studio-data；Host可传config.dataRoot。projects/profiles/learning/exports/templates/template-assets与settings.json均位于该root，写入使用原子临时文件；标识与真实路径检查避免目录穿越及符号链接逃逸。发布包仅包含空白个人默认规则与公共抽象偏好，不包含用户项目。

## 验证

`node lib/self-test.js` 在临时数据根调用真实 Python worker。`node tests/design-guidance.mjs` 使用独立临时 dataRoot、合成项目和完整 followup 消息验证设计投递合同，结束清理，不读取真实项目或个人档案，不执行模型/浏览器/PPT 实播。0.2.0 需覆盖完整规则替换、幂等、全局来源、并发冲突、迟到回写、迁移与历史上限，本轮数量和结果由主 agent 实测补充。工具 schema 应通过已安装 DSH tools 的 assertSupportedJsonSchema 检查。

整合代理提供的验收记录：真实 Edge 文章对照在四个视口通过 49 检查；旧画布在 390px 宽时出现 x=605/right=995 的越界，对照修复后的 x=0/right=390；修复版独立与 iframe 预览通过 12 检查。VM client 合同回归通过 418 检查。这里记录几何、独立滚动和嵌入适配范围，不等于所有视觉、字体或原生 rich-text runs 均无损。

真实模型全文语义审读、PowerPoint/WPS 放映、字体替换与动画播放仍待另验；导出文件存在与 OpenXML 结构通过不代表像素级视觉验收。保留上述 `partial_render_review`，不把结构校验或有限页渲染检查扩大为旧模板全面无损。包内详情图是无文字示意，不是 GUI 截图。

## 0.1.3 历史：会话消息身份契约修复

已核对当前安装 SDK：`@deepseek-ai/dsh-llm/src/message.ts` 的 MessageBase/UserMessage（138–164）与 createMessage/createUserMessage（221–252）。每条投递消息必须包含独立 UUID `id`、`role:'user'`、`content` 与 `source`。官方调用参考 `@deepseek-ai/dsh-command-goal/src/index.ts:119` 的 `agent.followup(createUserMessage(...))`。插件使用等价的依赖无关完整消息构造器，冻结外层、content 数组/文本块及 source；生成与风格提炼共用，未引入额外依赖。

`followup` 接收完整消息，不负责补齐 id 或 role。`@deepseek-ai/dsh-agent-loop/src/inbox.ts:211` 按 id 在 next-turn/next-step 两个队列联合去重。先前只传 content/source 的对象会以 undefined 作为身份，第二条投递因此碰撞。本次两处投递修复后，严格契约 mock 验证连续两条生成、两条不同项目提炼同时排队且四个身份唯一；对缺 id、缺 role 和重复 id 的旧形状明确报错。提炼投递抛错后删除 queued 学习占位，重复点击仍复用原请求。

0.1.3 历史 Host self-test 为 73 项通过，包含实际 Python 健康检查、HTML/PPTX 导出及重开。严格 inbox 是按已装 SDK 契约实现的测试 mock，不代表真实 GUI/运行中 SDK 投递验收；后者需在安装修复版后单独验证。


### 窄范围旧消息迁移

在 generate/extract_style 的实际投递前，仅当当前项目 id 为完整 UUID，且 agent.inbox 暴露 SDK 的 nextTurn/nextStep 数组与 splice 方法时检查旧消息。候选必须同时缺 id、缺 role、source.kind=user、只有一个 text block。生成旧文案必须以“云文工作室项目 当前完整UUID，”开头；旧提炼共同前缀本身不足以标识项目，还必须绑定当前项目版本/profile/session 对应的 pending+queued+v1 学习记录，以及原文案末尾精确的 save_learning_candidate payload.id 和 projectVersion。

零命中保持队列，唯一命中调用一次 inbox.splice(target,index,1,[])，多命中返回 LEGACY_INBOX_AMBIGUOUS 且保持两队列与学习记录不变。无 inbox 或结构不符的环境继续正常投递。其他项目、用户消息、已有任何 id 或 role 的消息均保留。扫描至 splice 同步执行，不使用 clear/cancel，也不修改日志文件。

提炼迁移复用原 learningId 再次投递完整消息；失败删除 queued 占位。生成若替换同项目可证明归属的旧提炼，仅删除对应空 queued 学习占位，避免下一次提炼被遗留 reused 状态卡住。没有自动认可，也没有新增 UI/action。

0.1.3 历史 Host self-test 扩展到 92 项通过；迁移测试均使用临时数据根和 SDK 结构 mock，实际会话未改动。真实 GUI 验收独立进行。


旧提炼记录迁移另要求 rules 为严格空数组、note 为严格空字符串。已确认归属当前项目但 projectVersion/profileId/sessionId/source/status/extractionStatus/version/rules/note 任一字段不符，返回 LEGACY_INBOX_STATE 并指出具体字段，保留消息和记录；有规则、有备注及版本变化均有独立回归。生成只删除唯一迁移且完全未改动的旧空占位，其余候选保持原样。真实遗留消息若已经被消费，零匹配不 splice、不删除任何记录。
