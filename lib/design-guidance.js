/** Model-neutral deck authoring contract; no model, provider or network configuration. */
export const DESIGN_ROUTES = Object.freeze({
  'swiss-grid': {
    name: '瑞士网格',
    composition: '12列网格、72–96px外边距、24px栏沟；非对称2:1分栏、跨栏大标题、对齐的表格/数据；线条代替满屏圆角卡片。',
    palette: '纸白#F5F4EF、近黑#161616、朱红#D83A2E；强调色不超过视觉面积10%。',
    typography: '无衬线标题64–100px、正文28–36px、标注20–24px；粗细与字号形成明确层级，数字用等宽或等宽数字。',
    motion: '章节标题淡入，数据按论证次序出现；不用弹跳或连续背景运动。'
  },
  'editorial-boundary': {
    name: '编辑与边界',
    composition: '6列或双栏编辑网格；窄注释栏+宽叙述栏；大留白、页边分界线、引语页、图版与正文交替。',
    palette: '暖纸#EEE9DF、墨黑#202321、灰绿#647264；整套只保留一种克制的强调色。',
    typography: '有字体可用时仅为章节/引语采用衬线，中文正文保持清晰无衬线；标题60–88px、正文28–34px、注释20–24px。',
    motion: '按阅读方向淡入或小幅上移；段落之间保持停顿，不逐字飞入。'
  },
  'industrial-signal': {
    name: '工业图形',
    composition: '严格轴线、1px分隔线、矩形裁切、编号流程、方向箭头和少量斜切；信息像工程图一样分层，深浅整页交替；标号必须表示真实顺序。',
    palette: '石墨#181C1E、雾白#E7ECE9、信号黄#D7ED3D；警示色只标真实重点，不填满所有模块。',
    typography: '紧凑无衬线标题64–88px，中文正文28–34px；等宽字体仅用于真实参数、代码、索引，避免装饰英文和假遥测。',
    motion: '顺序揭示流程/路径；可用wipe表达推进；避免扫描循环、噪点遮字和大幅闪烁。'
  }
});

export const DESIGN_REFERENCES = Object.freeze([
  { id: 'design:d3-subgrid', source: 'ui-design/library/picker/previews/common/子网格.html', evidence: '实际读取源码：共享1fr/2fr栏线、8px间距；借鉴跨页轴线对齐，不搬运卡片实现。' },
  { id: 'motion:prm', source: 'ui-design/library/picker/previews/motion/缓动对照.html', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion', evidence: '实际读取源码：ease/linear/linear()对照与暂停；播放器显式停用reduced-motion动效。' },
  { id: 'endfield-official', url: 'https://endfield.gryphline.com/en-us', evidence: 'HTTP 200文本可核验首页/Operators/Lore/Gameplay/AIC导航与REC标签；未做渲染画面审查。工业图形路线为独立创作，不宣称复刻官网。' },
  { id: 'arknights-official', url: 'https://www.arknights.global/', evidence: 'HTTP 200仅提取到Arknights标题；视觉细节尚无渲染证据，不据此宣称已验证具体配色或字体。' }
]);

/** Font candidates do not establish installation, coverage or licensing. */
export const FONT_PREFERENCES = Object.freeze({
  chinese: Object.freeze(['MiSans', 'OPPO Sans 4.0', 'HarmonyOS Sans SC', '舟方日明(Sthginkra)']),
  latin: Object.freeze(['Neo Sans Pro', 'DIN 1451 Mittelschrift', 'Eras Medium ITC', 'MNCHINESGDBO1', 'Myriad Pro', 'AvantGarde', 'SACKERS GOTHIC (LIGHT AT)'])
});

export function fontDesignInstruction() {
  return `字体偏好与核验合同：
中文文字系候选：${FONT_PREFERENCES.chinese.join('、')}。舟方日明(Sthginkra)等专名保持原样，未知名称不猜改。
拉丁文字系候选：${FONT_PREFERENCES.latin.join('、')}。这些是推荐候选，不是已安装清单，也不从名称推定授权、字形覆盖或渲染可用性。
分别为中文正文与拉丁标题、数字、标签选择适合任务的字体角色；可跨文字系搭配，不强制整稿同一字体，也不要求把所有候选用一遍。先只读核对真实安装状态、准确font family名称、目标字重/字形是否存在，再决定采用或替代；用户给定的专名与操作系统报告的family应分开记录。Windows GDI枚举只是该环境的一项证据，不代表浏览器、PowerPoint、所有程序或目标机都能发现和使用该字体。
检查中英混排、汉字、拉丁字母、数字、标点及实际任务所需字符的缺字回退；字体安装不等于字形齐全。核对常规/粗体/所选字重，区分真实字重和查看器合成。优先在同一渲染器中检查实际文本的字形、换行、行高、文字框溢出；字体替换后重新检查，HTML与PPTX分别验证一致性，未实测的项目标pending。
最终保存每个文字对象的fontFamily与实际支持的粗细属性；当前deck对象按单一fontFamily导出，拉丁专用字体与中文正文需独立角色时可拆成对齐的原生文字对象，不把CSS逗号字体栈当成PPTX的font family，也不承诺尚未实现的逐run字体配置。交付deck的字体审计元数据或交付报告按slideId/objectId逐项记录：角色、推荐/请求名、实际family、字重、缺失与替代、缺字回退、HTML/PPTX验证证据及pending状态；确认结果来自实际核验，不凭推荐表自动标通过。只保存字体名称与策略/核验记录，不复制、下载或打包字体二进制。`;
}

/** Call for deck generation only. Existing absolute positions remain authoritative. */
export function deckDesignInstruction({ route, instruction = '', width = 1600, height = 900 } = {}) {
  const selected = Object.hasOwn(DESIGN_ROUTES, route) ? route : null;
  const routes = selected ? [[selected, DESIGN_ROUTES[selected]]] : Object.entries(DESIGN_ROUTES);
  const canvas = `${Number.isFinite(width) && width > 0 ? width : 1600}×${Number.isFinite(height) && height > 0 ? height : 900}`;
  return `演示文稿设计合同（适用于当前会话的任何AI；不创建独立模型/API配置）：
先理解原稿论证、受众和使用场景；列出每页的唯一结论、支撑证据和拟用结构。没有来源的数字、引语、图表或官方素材不得补造。已有完整deck时以它的画布、绝对坐标和已确认视觉为准；局部修改只调整指定对象/页，完整重排须来自用户任务。
画布默认${canvas}；所有对象使用源画布坐标。不要用浏览器视口单位改写对象几何，窄屏由播放器整体等比适配。输出仍使用text/rect/line/image原生对象；图表用可编辑文本、线与矩形构成；图片须为实际可读取的本地/嵌入素材，整页截图不代替可编辑PPTX。
${selected ? '本次显式选择' : '用户明确指定的风格优先，也可以采用下列候选以外的有依据路线；未指定时从下列候选选择最符合任务的一条，在工作说明中写明理由，同一稿保持统一'}：
${routes.map(([id, r]) => `${id}｜${r.name}：${r.composition} 配色：${r.palette} 字体：${r.typography} 动效：${r.motion}`).join('\n')}
结构按语义选择：章节大字、证据图版、双栏比较、流程、时间线、数据图、表格、引语、整幅图片均可。超过4页至少出现3种真正不同的版式；不要把每页都装进圆角卡片，不用任意英文眉标、假状态码和无意义编号装饰。中文避免孤字、窄列和连续标点挤压；按文本实际长度给足框宽与高度，正文行长以18–30个汉字为起点。不要缩小整页正文来硬塞信息，必要时拆页并保留逻辑。
颜色按背景/正文/次要文字/强调分配角色；普通文本对比度目标4.5:1，大字3:1。
${fontDesignInstruction()}
当前原生导出支持fade/wipe/fly-up的近似入场；动效应解释顺序，reduced-motion和capture模式全部静态，PPTX播放效果须另验。
交付前逐页检查：对象在画布内，文字框够高，无遮盖或截断；图形和文字可编辑；讲稿保留来源与不确定程度。检查宽屏、窄屏、嵌入预览、键盘翻页与讲稿开关；查看实际渲染后再评价视觉。几何/结构校验不等于文字排版、字体实播或审美验收；未做的检查应标pending，不宣称已通过。设计说明留在回复/报告中，不放进面向观众的页面。参考官方作品只吸收信息层次、轴线、图形语言，不复制Logo、角色、插画、品牌字体文件或整页构图。`;
}
