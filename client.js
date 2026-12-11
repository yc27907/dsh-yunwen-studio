/* Yunwen Studio client. No build-time or Harness UI dependencies. */
window.__ModuleLoader__.load({
  id: 'dsh-yunwen-studio',
  factory(require) {
    'use strict';
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useRef } = React;
    const copy = {
      openTemplateDirectory:['打开本机模板文件夹','Open local template folder'],templateDirectoryOpened:['已交给资源管理器打开','Sent to the file manager'],templateFileLocation:['模板编号','Template ID'],
      globalStyle:["写作习惯",'Shared writing style'], globalRules:["写作习惯（每行一条）",'Shared style rules (one per line)'],
      globalHint:["所有会话和项目共用这份写作习惯，保存后直接生效。",'All sessions and projects share the active profile. Model learning and corrections replace the style directly.'],
      styleMeta:["共 {count} 条，版本 {version}",'Active rules: {count} · revision {version}'],
      saveStyle:["保存修改",'Replace and apply'], reloadStyle:["重新加载",'Reload current style'],
      styleHistory:['历史版本','Style history'], styleSaved:["已更新写作习惯",'Style applied directly'], sourceRecorded:['来源已保存','Source recorded'], extractionFailed:['提炼失败，请重新提交','Extraction failed; submit again'],
      learningHint:["这里保留每次提炼的内容，当前使用的写作习惯以上方为准。",'Source records and past snapshots are below. The shared style above is the current version.'],
      noConnection:["DSH 中还没有可用会话，打开一个会话后，资料库会自动加载。",'Open a DSH session to connect to shared data. Choosing a working session is only needed for model tasks.'],
      chooseProfile:['选择个人资料','Choose a profile'],

      openSession:['打开所选会话','Open selected session'],newSession:['新建会话','New session'],
      chatHint:['也可以直接在 DSH 会话中说“使用云文工作室”，再说明要修改的文件或要生成的演示稿。','You can also ask the AI in any DSH conversation to use Yunwen Studio to revise a file or create a presentation.'],
      previewTemplate:['预览 HTML','Preview HTML'],openPptx:['打开 PPTX','Open PPTX'],closePreview:['关闭预览','Close preview'],previewNotes:['预览说明','Preview notes'],previewLoading:['正在加载模板…','Loading template…'],previewRetry:['重新加载预览','Reload preview'],openedPptx:['已交给默认软件打开','Sent to your default application'],
      title:['云文工作室','Yunwen Studio'], work:['创作台','Studio'], library:['资料库','Library'], settings:['设置','Settings'],
      sessionCount:["共 {count} 个可选会话",'Available root sessions: {count}'],sessionPending:['正在加载会话列表…','Loading sessions…'],sessionListEmpty:["还没有可选会话，请先在 DSH 中打开一个会话。",'Session list is empty. Open an existing session first.'],session:['工作会话','Working session'], choose:['请选择会话','Choose a session'], refresh:['刷新','Refresh'],
      projects:['项目','Projects'], newProject:['创建项目','Create project'], projectName:['项目名称','Project title'], article:['文章','Article'], deck:['演示文稿','Presentation'],
      import:['导入','Import'], paste:['粘贴原文','Paste source'], path:['本地文件路径','Local file path'], source:['原文','Source'], revised:["修改稿",'Full revision'],
      save:['保存','Save'], undo:['撤销上次修改','Undo last change'], task:['任务要求','Instructions'], generate:["按要求生成",'Generate with current model'],
      rewrite:["局部改写",'Rewrite selection'], find:["需要修改的原文或对象",'Paragraph or object to rewrite'], instruction:["写明修改要求，比如读者、篇幅、页数，或需要保留的内容。",'Describe audience, length, changes and facts to preserve'],
      preview:['预览','Preview'], export:['导出','Export'], html:['导出 HTML','Export HTML'], pptx:['导出 PPTX','Export PPTX'], report:['检查报告','Check report'],
      emptyProjects:["还没有项目，创建后可以粘贴原文或导入文件。",'Start with source material. Create a project to import, revise and design.'],
      noSession:["选择一个会话，用它的模型生成内容或提炼写作习惯。",'Select an existing session. Tasks use that session’s current model.'],
      loading:['正在处理…','Working…'], loaded:['已刷新','Refreshed'], saved:['已保存','Saved'], queued:["任务已发送。请到所选会话查看进度，完成后点击“刷新”。",'Task sent to the session. Refresh after the model writes the result.'],
      emptyPreview:["还没有 HTML 内容，生成或保存后可以在这里预览。",'Generated HTML appears here. Scripts and network access are disabled.'],
      emptyContent:["还没有修改稿，可以先保存原文，再提交修改要求。",'No revision yet. Save source material or submit a task.'], pages:["页面内容",'Page editor'], page:['页面','Page'], objects:['文本对象','Text objects'],
      profile:['个人资料','Personal profile'], newProfile:["新建资料",'Create isolated profile'], profileName:['资料名称','Profile name'], rules:["写作和排版偏好",'Writing and design preferences'],
      learning:["参考记录",'Learning sources and history'], noLearning:["还没有参考记录，你可以直接修改上方的写作习惯，或从已有项目中提炼。",'No source records yet. Edit the shared style above or extract it from a project.'],
      delete:['删除记录','Delete record'], correct:['保存纠正','Save correction'], record:["参考内容",'Record content'],
        python:['Python 路径','Python path'], health:['导出环境','Dependency health'], check:['检查环境','Check environment'], issues:["运行问题",'Issues'],
      noIssues:["没有已记录的问题",'No reported issues'], error:['操作失败','Operation failed'], retry:["重试",'Retry refresh'], status:['操作状态','Operation status'],
      kind:['项目类型','Project type'], notice:['这里设置本机导出环境。写作和生成由 DSH 会话中的 AI 完成。','These settings configure local export tools. Writing and generation use the AI in a DSH conversation.'],
      style:["排版、字体和配色",'Layout / palette and typography'], diff:["原文和修改稿对照",'Source and revision comparison'], workType:['作品参考','Work reference'],
      approveType:['参考类型','Learning type'], htmlSource:['HTML 源码','HTML source'], applyHtml:['保存 HTML','Save HTML'], output:['输出文件','Output files'],
      correction:['纠正后的记录','Corrected record'], unnamed:['未命名','Untitled'], newTitle:['新项目','New project'], formatError:['返回内容格式异常','Unexpected response format'],
      selectedPage:['当前页','Selected page'], selectedObject:['当前对象','Selected object'], noPages:["还没有页面内容，生成演示文稿后可以逐页修改。",'No slide objects yet. Generate a presentation first.'],
      articlePreview:["文章预览",'Article reading preview'],capture:["保存为参考",'Record this material'],manualRules:["手动填写的写作习惯",'Personal manual rules'],analyze:['原文统计','Source statistics'],extract:["提炼写作习惯",'Extract and update shared style'],analysis:['分析结果','Analysis'],candidateSaved:["参考记录已保存",'Material saved'],partialConstraint:['仅修改下面指定原文选区，保留其余全部文字与原有事实，并回写完整文稿：','Change only the exact selection below, preserve all other text and facts, and write back the complete document:'],pageConstraint:['仅修改指定页面和对象，其余页面与对象保持原样。页码：','Change only the specified slide and object. Preserve every other slide and object. Slide:'],count:['共 {count} 项','{count} items'], safePreview:["内容预览（脚本和网络访问已关闭）",'Isolated document preview · scripts and network disabled'], deckPreviewHint:['演示预览（隔离运行内嵌脚本，外部网络已关闭）','Presentation preview · isolated inline scripts, external network disabled'],
      unavailable:['该会话暂未出现在列表，请重新选择。','This session is no longer listed. Select another session.'], pending:["等待模型完成",'Waiting for model output'],
      importHelp:["原文可以直接粘贴并保存，也可以填写本地文件的绝对路径后导入。",'Save pasted source or import a file by its absolute local path.'],
      captureTemplate:["保存为模板",'Save current project as template'],templateCaptured:["模板已保存。",'Private template saved and ready to reuse.'],templates:["模板素材库",'Template library'],templateBundled:['内置','Bundled'],templateLocal:['本机','Local'],templateCategory:['模板分类','Template category'],allCategories:['全部分类','All categories'],uncategorized:['未分类','Uncategorized'],noCategoryTemplates:['这个分类还没有模板。','No templates in this category.'],viewProcess:['查看流程','View process'],useTemplate:["从模板新建",'Create from template'],applyTemplate:['应用到当前项目','Apply to current project'],extractionWaiting:["等待模型提炼，完成后会自动保存。",'Waiting for the model result, which applies directly.'],noTemplates:["还没有模板。你可以把演示稿保存为本机模板，之后在这里预览和复用。",'No templates yet. Save a presentation as a local template to preview and reuse it here.'],extractionQueued:["提炼任务已提交，完成后会更新写作习惯。",'Extraction queued; the model result updates shared style directly.'],refreshCandidates:["刷新资料库",'Refresh shared data'],
      writingAudit:['表达检查','Writing audit'],auditRun:['检查当前草稿','Audit current draft'],auditGenre:['文体','Review genre'],auditTechnical:['技术正文','Technical writing'],auditSpoken:['口播稿','Spoken script'],auditHint:['检查当前修改稿与原文，不自动保存。机器提示用于逐项复核；未命中也不代表已通过。','Checks the current revision and source without saving. Review each hint; no hits does not mean approval.'],auditStale:['草稿、标题或检查范围已改动，请重新检查。','Report is stale: draft, title or review scope changed. Run the audit again.'],auditMachine:['表达线索','Writing hints'],auditFacts:['事实与原文对照','Facts and comparison'],auditRules:['个人表达规则','Personal writing rules'],auditReview:['模型待查项','Model review checklist'],auditNotReviewed:['尚未完成模型审读','Not reviewed by a model'],auditSend:['保存并交给会话审读','Save and send to session for review'],auditRefresh:['刷新审读记录','Refresh review record'],auditReviewed:['模型审读记录（仍需核对）','Model review record (self-reported; verify independently)'],auditReviewStale:['已有模型审读已过期，请重新审读。','The model review is stale. Request a new review.'],auditReviewHint:['先选择工作会话。点击后会保存草稿并发送审读任务；发送成功后仍需等待完成。','Select a working session. This saves the draft and queues a review; queued does not mean completed.'],auditNoHits:['暂未发现规则所列的问题，仍需人工与模型审读。','No machine-rule hits; human and model review are still needed.'],auditQuote:['引用','Quote'],auditReason:['原因','Reason'],auditLocation:['位置（字符偏移）','Location (source character offsets)'],auditNone:['暂无提示','No hints'],
      auditArticle:['一般文章/随笔','General article / essay'],auditPolicy:['改写尺度','Rewrite policy'],auditAuto:['自动按文体','Auto by genre'],auditFaithful:['严守原意','Preserve meaning'],auditFlexible:['自由润色','Flexible polish'],auditProtected:['关键原句','Protected sentences'],auditProtectedHint:['从当前修改稿的非代码正文逐句复制，一行一句；最多 30 条、共 10000 个 UTF-16 字符。留空仍默认保护技术信息、代码、公式、数值证据、条件与真实引语和经历。','Copy exact sentences from the current non-code revision, one per line; up to 30 lines and 10,000 UTF-16 units. Technical information, code, formulas, numeric evidence, conditions, real quotations and experiences remain protected when empty.'],auditPolicyHint:['自由润色可调整表达侧重、意象、结构和排版；严守原意保留原有意思。','Flexible polish may adjust emphasis, imagery, structure and layout; preserve meaning keeps the original meaning.'],auditEffective:['本次改写方式','Effective rewrite policy'],auditSuggestion:['建议新句（尚未应用）','Suggested sentence (not applied)'],
      compareOpen:['全屏对照阅读','Open full-screen comparison'],compareClose:['关闭对照','Close comparison'],compareDelete:['红色删除：原文删去的内容','Red deletion: removed from source'],compareInsert:['绿色新增：修改稿新增的内容','Green insertion: added to revision'],compareSame:['两份文字相同','Both texts are identical'],compareEmpty:['此侧暂无文字','No text on this side'],compareDraft:['两侧独立滚动，行位置不表示句子对应。对照包含未保存草稿，关闭后可继续编辑和保存。','Each side scrolls independently; rows do not imply aligned sentences. Comparison includes unsaved drafts. Close to continue editing and saving.'],compareBounded:['长文中的部分大段改动已合并显示。','Large changes are grouped to keep comparison responsive.'],
      emptyProfile:["还没有个人资料，请先新建一份。",'Create a profile to keep learning records isolated.'],
    };
    const zh = {}, en = {};
    Object.entries(copy).forEach(([key, value]) => { zh[key] = value[0]; en[key] = value[1]; });
    const css = `
.yw{height:100%;min-height:0;overflow:auto;box-sizing:border-box;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);font-family:inherit;font-size:14px;line-height:1.6;padding:28px clamp(16px,3vw,40px);--yw-border:var(--dsw-alias-border-l2);--yw-card:var(--dsw-alias-bg-layer-1);--yw-muted:var(--dsw-alias-label-secondary)}
.yw *{box-sizing:border-box}.yw h1,.yw h2,.yw h3,.yw p{margin:0}.yw h1{font-size:25px;letter-spacing:-.6px;font-weight:650}.yw h2{font-size:17px;font-weight:600}.yw h3{font-size:14px;font-weight:600}.yw small,.yw .muted{color:var(--yw-muted)}.yw .top,.yw .row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.yw .top{justify-content:space-between;margin-bottom:20px}.yw .tabs{display:flex;gap:6px;border-bottom:1px solid var(--yw-border);margin-bottom:24px;padding-bottom:12px}.yw button,.yw input,.yw select,.yw textarea{font:inherit;color:inherit;border:1px solid var(--yw-border);border-radius:8px;background:var(--dsw-alias-bg-base);padding:9px 12px;max-width:100%}.yw button{cursor:pointer;min-height:38px;transition:background .14s,border-color .14s}.yw button:hover{background:var(--dsw-alias-interactive-bg-hover)}.yw button:disabled{opacity:.5;cursor:default}.yw button[aria-pressed=true],.yw .primary{background:var(--dsw-alias-interactive-bg-active);border-color:var(--dsw-alias-border-selected);font-weight:600}.yw :focus-visible{outline:2px solid var(--dsw-alias-border-selected);outline-offset:3px}.yw textarea{display:block;width:100%;resize:vertical;min-height:150px;line-height:1.75}.yw input,.yw select{min-width:0}.yw .field{display:grid;gap:6px;margin:12px 0}.yw .field>span{font-size:12px;color:var(--yw-muted)}.yw .grid{display:grid;grid-template-columns:minmax(210px,260px) minmax(0,1fr);gap:24px;align-items:start}.yw .duo{display:grid;grid-template-columns:1fr 1fr;gap:18px}.yw .stack{display:grid;gap:18px}.yw .template-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:18px}.yw .template-grid .record{display:grid;grid-template-rows:auto 1fr auto auto;gap:10px;min-width:0;overflow-wrap:anywhere}.yw .card{background:var(--yw-card);border:1px solid var(--yw-border);border-radius:12px;padding:20px;min-width:0}.yw .cardhead{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px}.yw .project{display:flex;flex-direction:column;align-items:flex-start;text-align:left;width:100%;margin-top:8px;overflow-wrap:anywhere}.yw .empty{padding:36px 20px;text-align:center;color:var(--yw-muted);border:1px dashed var(--yw-border);border-radius:10px}.yw .status{padding:10px 14px;border:1px solid var(--yw-border);border-radius:8px;margin-bottom:18px;overflow-wrap:anywhere}.yw .error{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary)}.yw pre{white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.6 ui-monospace,monospace;max-height:320px;overflow:auto}.yw iframe{display:block;width:100%;height:540px;background:var(--dsw-alias-bg-base);border:1px solid var(--yw-border);border-radius:8px}.yw .reading{white-space:pre-wrap;overflow-wrap:anywhere;max-height:480px;overflow:auto;min-height:150px;padding:12px;border:1px solid var(--yw-border);border-radius:8px}.yw .steps{display:flex;gap:12px;flex-wrap:wrap;color:var(--yw-muted);font-size:12px;margin:10px 0 24px}.yw .steps span{display:inline-flex;align-items:center;gap:6px}.yw .steps b{font-size:11px;border:1px solid var(--yw-border);border-radius:50%;width:20px;height:20px;text-align:center}.yw .wide{width:100%}.yw .grow{flex:1;min-width:170px}.yw .record{border-top:1px solid var(--yw-border);padding-top:16px;margin-top:16px}.yw details summary{cursor:pointer}.yw .path{user-select:all;word-break:break-all}.yw .source{min-height:270px}.yw .badge{font-size:12px;border:1px solid var(--yw-border);border-radius:99px;padding:2px 8px}.yw .actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.yw .task{min-height:95px}.yw .local{font-size:12px}.yw .edittext{min-height:110px}@media(max-width:1050px){.yw .duo{grid-template-columns:1fr}.yw{padding:20px 16px}}@media(max-width:720px){.yw .grid{grid-template-columns:1fr}.yw .top{align-items:flex-start}.yw .card{padding:16px}.yw iframe{height:360px}.yw .tabs{gap:4px}}@media(prefers-reduced-motion:reduce){.yw *{transition:none!important;animation:none!important}}
`;
    const sharedStyleCss = `.yw .global-rules{min-height:260px;line-height:1.7}.yw .learning-rules{white-space:pre-wrap;line-height:1.7;overflow-wrap:anywhere}.yw :is(button,input,textarea,select,summary):focus-visible{outline:2px solid var(--yw-accent,Highlight);outline-offset:3px}`;
    const dataImage = value => /^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(String(value || ''));
    function isolatedHtml(input) {
      // A template is inert: parsing never attaches untrusted resource nodes to a document.
      const template = document.createElement('template');
      template.innerHTML = String(input || '');
      const root = template.content;
      root.querySelectorAll('script,iframe,frame,frameset,object,embed,link,base,meta,form,template,animate,set,animateTransform').forEach(n => n.remove());
      const cleanCss = css => css.replace(/@import\s+[^;]+;?/gi, '').replace(/url\s*\([^)]*\)/gi, 'none');
      root.querySelectorAll('*').forEach(n => {
        Array.from(n.attributes).forEach(a => {
          if (/^on/i.test(a.name) || /^(srcset|href|action|formaction|poster|background|ping|xlink:href)$/i.test(a.name)) n.removeAttribute(a.name);
          if (/^src$/i.test(a.name) && !(n.tagName === 'IMG' && dataImage(a.value))) n.removeAttribute(a.name);
          if (/^style$/i.test(a.name)) n.setAttribute('style', cleanCss(a.value));
        });
      });
      root.querySelectorAll('style').forEach(n => { n.textContent = cleanCss(n.textContent); });
      const policy = "default-src 'none'; script-src 'none'; connect-src 'none'; img-src data:; media-src 'none'; style-src 'unsafe-inline'; font-src 'none'; form-action 'none'; base-uri 'none'";
      return '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' + policy + '"></head><body>' + template.innerHTML + '</body></html>';
    }
    const templateStyleCss=`
.yw .entry-hint{color:var(--yw-muted);margin:-6px 0 18px;max-width:76ch}.yw .template-card{display:flex;flex-direction:column;gap:12px;margin:0}.yw .template-meta{justify-content:space-between;gap:8px}.yw .template-card>p{flex:1}.yw .template-card .badge{flex-shrink:0}.yw .template-card .actions{margin-top:auto;display:flex;flex-wrap:wrap;gap:8px}.yw button.template-title{padding:0;border:0;background:none;font:inherit;font-weight:600;text-align:left;white-space:normal}.yw button:focus-visible{outline:2px solid currentColor;outline-offset:3px}.yw .template-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr));gap:14px}
.yw dialog.template-dialog{position:fixed;inset:0;margin:auto;padding:0;width:min(1320px,calc(100vw - 40px));height:min(880px,calc(100dvh - 40px));max-width:none;max-height:none;color:inherit;background:var(--yw-card);border:1px solid var(--yw-border);border-radius:12px;overflow:hidden;box-shadow:0 24px 80px #0005}.yw dialog.template-dialog[open]{display:flex;flex-direction:column}.yw dialog.template-dialog::backdrop{background:#0009;backdrop-filter:blur(3px)}.yw .template-toolbar{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px 18px;border-bottom:1px solid var(--yw-border)}.yw .template-toolbar h2{font-size:17px;overflow-wrap:anywhere;min-width:0}.yw .template-toolbar .row{flex-shrink:0}.yw .template-preview-body{display:flex;flex:1;min-height:0;background:var(--dsw-alias-bg-base)}.yw .template-preview-body>p,.yw .template-preview-error{padding:24px}.yw iframe.template-preview-frame{display:block;width:100%;height:100%;min-height:0;flex:1;border:0;border-radius:0;background:transparent}.yw .template-notes{padding:8px 18px;color:var(--yw-muted);max-height:120px;overflow:auto}.yw .template-notes ul{padding-left:20px}
@media(max-width:640px){.yw dialog.template-dialog{width:calc(100vw - 16px);height:calc(100dvh - 16px);border-radius:8px}.yw .template-toolbar{align-items:flex-start;flex-wrap:wrap;padding:12px}.yw .template-toolbar .row{margin-left:auto;gap:8px}.yw .top>.row{width:100%}}@media(prefers-reduced-motion:no-preference){.yw dialog.template-dialog[open]{animation:yw-dialog-in .14s ease-out}@keyframes yw-dialog-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}}
`;
    function templatePreviewHtml(value) {
      const policy="default-src 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline' data:; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'";
      // An opaque srcdoc frame can render slides without granting access to DSH.
      const compatibility="<script>(()=>{for(const name of ['pushState','replaceState']){const original=history[name].bind(history);history[name]=(...args)=>{try{return original(...args)}catch(e){if(e.name!=='SecurityError')throw e;}}}})();</script>";
      const head='<meta http-equiv="Content-Security-Policy" content="'+policy+'">'+compatibility;
      const html=String(value||'');
      const prepared=/<head\b[^>]*>/i.test(html)?html.replace(/<head\b[^>]*>/i,match=>match+head):'<!doctype html><html><head>'+head+'</head><body>'+html+'</body></html>';
      if(typeof DOMParser!=='function')return prepared;
      const document=new DOMParser().parseFromString(prepared,'text/html');
      document.querySelectorAll('base,meta[http-equiv]').forEach(node=>{if(node.localName==='base'||node.httpEquiv.toLowerCase()==='refresh')node.remove();});
      return '<!doctype html>'+document.documentElement.outerHTML;
    }
    function TemplatePreview({preview,onClose,onOpenPptx,onRetry,busy,t}) {
      const dialog=useRef(null);
      useEffect(()=>{
        const node=dialog.current;
        if(!node || typeof node.showModal!=='function')return;
        const previous=document.activeElement;
        if(!node.open)node.showModal();
        return()=>{if(node.open)node.close();if(previous?.isConnected)previous.focus();};
      },[]);
      return h('dialog',{ref:dialog,className:'template-dialog','aria-labelledby':'yw-template-preview-title',onCancel:e=>{e.preventDefault();onClose();},onClose,onClick:e=>{if(e.target===e.currentTarget)onClose();}},
        h('header',{className:'template-toolbar'},h('h2',{id:'yw-template-preview-title'},String(preview.title||'')),h('div',{className:'row'},preview.hasPptx&&h('button',{type:'button',disabled:busy,onClick:onOpenPptx},t('openPptx')),h('button',{type:'button',onClick:onClose,'aria-label':t('closePreview')},t('closePreview')))),
        preview.warnings?.length?h('details',{className:'template-notes'},h('summary',null,t('previewNotes')),h('ul',null,preview.warnings.map((message,i)=>h('li',{key:i},String(message))))):null,
        h('div',{className:'template-preview-body'},preview.loading?h('p',{role:'status'},t('previewLoading')):preview.error?h('div',{role:'alert',className:'template-preview-error'},h('p',null,preview.error),h('button',{type:'button',disabled:busy,onClick:onRetry},t('previewRetry'))):h('iframe',{className:'template-preview-frame',title:String(preview.title||t('previewTemplate')),sandbox:'allow-scripts',referrerPolicy:'no-referrer',srcDoc:templatePreviewHtml(preview.html)})));
    }
    // Hierarchical, bounded diff: paragraphs first, then Chinese characters / words.
    // One shared work budget limits both DP cells and fallback anchor searches.
    function comparisonDiff(original, revision) {
      const budget={left:180000,coarse:false};
      const compact=items=>{const out=[];for(const item of items){if(!item.text)continue;const prev=out[out.length-1];if(prev?.type===item.type)prev.text+=item.text;else out.push({...item});}return out;};
      function sequence(a,b) {
        let head=0,tail=0;
        while(head<a.length&&head<b.length&&a[head]===b[head])head++;
        while(tail<a.length-head&&tail<b.length-head&&a[a.length-1-tail]===b[b.length-1-tail])tail++;
        const out=[];const add=(type,text)=>{if(text)out.push({type,text});};
        add('equal',a.slice(0,head).join(''));
        const x=a.slice(head,a.length-tail),y=b.slice(head,b.length-tail);
        if(x.length&&y.length&&x.length*y.length<=budget.left) {
          budget.left-=x.length*y.length;
          const width=y.length+1,table=new Uint32Array((x.length+1)*width);
          for(let i=x.length-1;i>=0;i--)for(let j=y.length-1;j>=0;j--)table[i*width+j]=x[i]===y[j]?1+table[(i+1)*width+j+1]:Math.max(table[(i+1)*width+j],table[i*width+j+1]);
          let i=0,j=0;
          while(i<x.length&&j<y.length){if(x[i]===y[j]){add('equal',x[i++]);j++;}else if(table[(i+1)*width+j]>=table[i*width+j+1])add('delete',x[i++]);else add('insert',y[j++]);}
          add('delete',x.slice(i).join(''));add('insert',y.slice(j).join(''));
        } else {
          let i=0,j=0;
          while(i<x.length&&j<y.length&&budget.left>0){
            if(x[i]===y[j]){add('equal',x[i++]);j++;continue;}
            let da=-1,db=-1;
            for(let d=1;d<=24&&budget.left>0;d++){budget.left--;if(i+d<x.length&&x[i+d]===y[j]){da=d;break;}if(j+d<y.length&&x[i]===y[j+d]){db=d;break;}}
            if(da>0){add('delete',x.slice(i,i+da).join(''));i+=da;}else if(db>0){add('insert',y.slice(j,j+db).join(''));j+=db;}else{add('delete',x[i++]);add('insert',y[j++]);}
          }
          if(i<x.length&&j<y.length)budget.coarse=true;
          add('delete',x.slice(i).join(''));add('insert',y.slice(j).join(''));
        }
        add('equal',tail?a.slice(a.length-tail).join(''):'');return compact(out);
      }
      function words(a,b) {
        // Trim identical edges before segmentation: a one-character change in a
        // very long paragraph still highlights only that character.
        let start=0,end=0;
        while(start<a.length&&start<b.length&&a[start]===b[start])start++;
        if(start&&/[\uD800-\uDBFF]/.test(a[start-1]))start--;
        while(end<a.length-start&&end<b.length-start&&a[a.length-1-end]===b[b.length-1-end])end++;
        if(end&&/[\uDC00-\uDFFF]/.test(a[a.length-end]))end--;
        const left=a.slice(start,a.length-end),right=b.slice(start,b.length-end);
        const tokenize=text=>text.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]|[\p{L}\p{N}_]+|\s+|[^]/gu)||[];
        let middle;
        if(left.length+right.length>48000){budget.coarse=true;middle=[{type:'delete',text:left},{type:'insert',text:right}];}
        else middle=sequence(tokenize(left),tokenize(right));
        return compact([{type:'equal',text:a.slice(0,start)},...middle,{type:'equal',text:end?a.slice(a.length-end):''}]);
      }
      const a=String(original??''),b=String(revision??'');
      if(a===b)return {parts:a?[{type:'equal',text:a}]:[],same:true,coarse:false};
      // Cap paragraph arrays as well as pairwise work for adversarial line counts.
      const paragraphs=text=>text.match(/[^\n]*\n|[^\n]+$/g)||[];
      let parts;
      if(a.length+b.length>2000000) {budget.coarse=true;parts=words(a,b);}
      else {
        const ap=paragraphs(a),bp=paragraphs(b);
        if(ap.length+bp.length>24000){budget.coarse=true;parts=words(a,b);}
        else {
          const coarse=sequence(ap,bp);parts=[];
          for(let i=0;i<coarse.length;){if(coarse[i].type==='equal'){parts.push(coarse[i++]);continue;}
            let removed='',added='';while(i<coarse.length&&coarse[i].type!=='equal'){const item=coarse[i++];if(item.type==='delete')removed+=item.text;else added+=item.text;}
            parts.push(...words(removed,added));
          }
        }
      }
      return {parts:compact(parts),same:false,coarse:budget.coarse};
    }
    const comparisonStyleCss=`
.yw .comparison-heading{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px}.yw .compare-open{font-weight:650;border:2px solid var(--dsw-alias-border-selected);padding:10px 18px}.yw .comparison-legend{display:flex;gap:10px 20px;flex-wrap:wrap;margin-bottom:12px;font-size:13px}.yw .diff-delete{color:#9f1239;background:#ffe4e6;text-decoration:line-through;text-decoration-thickness:1px}.yw .diff-insert{color:#166534;background:#dcfce7;text-decoration:underline;text-underline-offset:3px}.yw .comparison-columns{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px}.yw .comparison-pane{min-width:0}.yw .comparison-pane h3{margin-bottom:8px}.yw .comparison-text{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.9;tab-size:4}.yw .comparison-inline{max-height:380px;overflow:auto;scrollbar-gutter:stable;padding:14px;border:1px solid var(--yw-border);border-radius:8px}.yw dialog.comparison-dialog{position:fixed;inset:0;width:calc(100vw - 32px);height:calc(100dvh - 32px);max-width:none;max-height:none;padding:0;margin:auto;border:1px solid var(--yw-border);border-radius:12px;background:var(--yw-card);color:inherit;overflow:hidden;box-shadow:0 24px 80px #0005}.yw dialog.comparison-dialog[open]{display:flex;flex-direction:column}.yw dialog.comparison-dialog::backdrop{background:#0009;backdrop-filter:blur(3px)}.yw .comparison-dialog .comparison-meta{padding:12px 20px;border-bottom:1px solid var(--yw-border)}.yw .comparison-dialog .comparison-legend{margin-bottom:4px}.yw .comparison-scroll{flex:1;min-height:0;overflow:hidden;padding:20px 24px 24px}.yw .comparison-scroll .comparison-columns{height:100%;min-height:0;grid-template-rows:minmax(0,1fr)}.yw .comparison-scroll .comparison-pane{display:flex;flex-direction:column;min-height:0;overflow:hidden}.yw .comparison-scroll .comparison-pane h3{flex-shrink:0;margin:0;padding:0 0 10px}.yw .comparison-scroll .comparison-text{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-gutter:stable;padding:14px;border:1px solid var(--yw-border);border-radius:8px}.yw .comparison-dialog .template-toolbar,.yw .comparison-dialog .comparison-meta{flex-shrink:0}.yw .comparison-scroll .comparison-text:focus-visible{outline-offset:-3px}
@media(prefers-color-scheme:dark){.yw .diff-delete{color:#fecdd3;background:#691b32}.yw .diff-insert{color:#bbf7d0;background:#14532d}}.dark .yw .diff-delete,[data-theme=dark] .yw .diff-delete{color:#fecdd3;background:#691b32}.dark .yw .diff-insert,[data-theme=dark] .yw .diff-insert{color:#bbf7d0;background:#14532d}.light .yw .diff-delete,[data-theme=light] .yw .diff-delete{color:#9f1239;background:#ffe4e6}.light .yw .diff-insert,[data-theme=light] .yw .diff-insert{color:#166534;background:#dcfce7}
@media(max-width:720px){.yw .comparison-columns{grid-template-columns:1fr}.yw dialog.comparison-dialog{width:calc(100vw - 12px);height:calc(100dvh - 12px);border-radius:8px}.yw .comparison-scroll{padding:14px 16px 16px}.yw .comparison-scroll .comparison-columns{grid-template-rows:repeat(2,minmax(0,1fr))}.yw .comparison-dialog .comparison-meta{padding:10px 14px}}`;
    function ComparisonLegend({t}) {return h('div',{className:'comparison-legend'},h('span',{className:'diff-delete'},t('compareDelete')),h('span',{className:'diff-insert'},t('compareInsert')));}
    function ComparisonColumns({diff,source,content,t,inline=false}) {
      return h('div',{className:'comparison-columns'},[['source',source,'insert','del'],['revised',content,'delete','ins']].map(([label,value,omit,tag])=>h('section',{key:label,className:'comparison-pane','aria-label':t('diff')+' · '+t(label)},h('h3',null,t(label)),h('div',{className:'comparison-text'+(inline?' comparison-inline':''),tabIndex:0,role:'region','aria-label':t('diff')+' · '+t(label)},value?diff.parts.filter(part=>part.type!==omit).map((part,index)=>part.type==='equal'?part.text:h(tag,{key:index,className:tag==='del'?'diff-delete':'diff-insert'},part.text)):h('p',{className:'muted'},t('compareEmpty'))))));
    }
    function ComparisonDialog({diff,source,content,t,onClose}) {
      const dialog=useRef(null);
      useEffect(()=>{const node=dialog.current;if(!node||typeof node.showModal!=='function')return;const previous=document.activeElement;if(!node.open)node.showModal();return()=>{if(node.open)node.close();if(previous?.isConnected)previous.focus();};},[]);
      return h('dialog',{ref:dialog,className:'comparison-dialog','aria-labelledby':'yw-comparison-title','aria-describedby':'yw-comparison-note',onCancel:event=>{event.preventDefault();onClose();},onClose,onClick:event=>{if(event.target!==event.currentTarget)return;const box=event.currentTarget.getBoundingClientRect();if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)onClose();}},h('header',{className:'template-toolbar'},h('h2',{id:'yw-comparison-title'},t('diff')),h('button',{type:'button',autoFocus:true,onClick:onClose},t('compareClose'))),h('div',{className:'comparison-meta'},h(ComparisonLegend,{t}),h('p',{id:'yw-comparison-note',className:'muted'},t('compareDraft')),diff.same&&h('p',{role:'status'},t('compareSame')),diff.coarse&&h('p',{className:'muted'},t('compareBounded'))),h('div',{className:'comparison-scroll'},h(ComparisonColumns,{diff,source,content,t})));
    }
    const finite = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
    const paint = (value, fallback) => /^#(?:[a-f0-9]{3}|[a-f0-9]{6}|[a-f0-9]{8})$/i.test(String(value || '')) ? value : fallback;
    function DeckPreview({ deck, pageIndex, label }) {
      const pages = Array.isArray(deck) ? deck : (deck?.slides || deck?.pages || []);
      const page = pages[pageIndex];
      if (!page) return null;
      const width = Math.max(1, finite(deck.width, 1600)), height = Math.max(1, finite(deck.height, 900));
      const objects = page.objects || page.elements || [];
      return h('svg', {className:'deckpreview',viewBox:`0 0 ${width} ${height}`,role:'img','aria-label':label,preserveAspectRatio:'xMidYMid meet',style:{display:'block',width:'100%',height:'auto',aspectRatio:`${width}/${height}`,border:'1px solid var(--yw-border)',borderRadius:8,background:paint(page.background,'#ffffff')}},
        objects.map((o,i) => {
          const x=finite(o.x),y=finite(o.y),w=Math.max(0,finite(o.w)),ht=Math.max(0,finite(o.h));
          const props={key:o.id||i,transform:o.rotation?`rotate(${finite(o.rotation)} ${x+w/2} ${y+ht/2})`:undefined};
          if (o.type==='line') return h('line',{...props,x1:x,y1:y,x2:x+w,y2:y+ht,stroke:paint(o.color||o.stroke,'#182633'),strokeWidth:finite(o.lineWidth||o.strokeWidth,2)});
          if (o.type==='rect') return h('rect',{...props,x,y,width:w,height:ht,rx:Math.max(0,finite(o.radius)),fill:paint(o.fill||o.color,'none'),stroke:paint(o.stroke,'none'),strokeWidth:finite(o.strokeWidth,1)});
          if (o.type==='image') {
            const src=o.data||o.src||o.dataUrl||o.image||o.path;
            return dataImage(src)?h('image',{...props,x,y,width:w,height:ht,href:src,preserveAspectRatio:'xMidYMid meet'}):h('rect',{...props,x,y,width:w,height:ht,fill:'none',stroke:'#aaaaaa',strokeDasharray:'8 8'});
          }
          if (o.type==='text' || typeof o.text==='string') return h('foreignObject',{...props,x,y,width:w,height:ht},h('div',{xmlns:'http://www.w3.org/1999/xhtml',style:{width:'100%',height:'100%',overflow:'hidden',whiteSpace:'pre-wrap',overflowWrap:'anywhere',fontSize:Math.max(1,finite(o.fontSize,32)),fontFamily:String(o.fontFamily||'sans-serif'),fontWeight:o.bold?700:400,fontStyle:o.italic?'italic':'normal',lineHeight:finite(o.lineHeight,1.2),textAlign:['left','center','right','justify'].includes(o.align)?o.align:'left',color:paint(o.color,'#182633')}},String(o.text||'')));
          return null;
        })
      );
    }    const json = value => JSON.stringify(value == null ? {} : value, null, 2);
    const textOf = value => typeof value === 'string' ? value : json(value);
    return {
      inject: ['slots', 'locale', 'remote', 'remote.commands', 'sessions', 'uiWorkspace'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register('yunwen', { zh, en }));
        const translate = ctx.locale.bind('yunwen');
        const t = key => { const value=translate(key); return typeof value==='string'?value:(zh[key] || String(key)); };
        function Icon() { return h('svg', {viewBox:'0 0 24 24',width:18,height:18,fill:'none',stroke:'currentColor',strokeWidth:1.7,'aria-hidden':true}, h('path',{d:'M5 4h11l3 3v13H5zM15 4v4h4M8 12h8M8 16h6'})); }
        function Studio(props) {
          // main is root-scoped. Read the catalog through its standard selector hook.
          const catalog = props.useSessions(s => s);
          // SessionSummary.parentId/origin are the installed runtime's lineage contract.
          const sessionIds=catalog.ids.filter(id=>catalog.byId[id]&&!catalog.byId[id].parentId&&catalog.byId[id].origin!=='subagent');
          const initialId = ''; // User explicitly chooses the working session.
          const [sessionId, setSessionId] = useState(initialId);
          const [tab, setTab] = useState('work');
          const [boot, setBoot] = useState(null);
          const [project, setProject] = useState(null);
          const [busy, setBusy] = useState(false);
          const [notice, setNotice] = useState('');
          const [error, setError] = useState('');
          const [title, setTitle] = useState('');
          const [kind, setKind] = useState('article');
          const [comparisonOpen,setComparisonOpen]=useState(false);
          const comparisonCache=useRef(null);
          const [source, setSource] = useState('');
          const [content, setContent] = useState('');
          const [importPath, setImportPath] = useState('');
          const [instruction, setInstruction] = useState('');
          const [selection, setSelection] = useState('');
          const [html, setHtml] = useState('');
          const [pageIndex, setPageIndex] = useState(0);
          const [objectIndex, setObjectIndex] = useState(0);
          const [deck, setDeck] = useState(null);
          const [output, setOutput] = useState(null);
           const [templatePreview,setTemplatePreview]=useState(null);
           const [templateCategory,setTemplateCategory]=useState('');
           const previewRequest=useRef(0);
          const [profileName, setProfileName] = useState('');
          const [profileRules, setProfileRules] = useState('');
          const [settings, setSettings] = useState({});
          const [health, setHealth] = useState(null);
          const [approveType, setApproveType] = useState('work');
          const [corrections, setCorrections] = useState({});
          const [analysis, setAnalysis] = useState(null);
          const [writingAudit,setWritingAudit]=useState(null);
          const [auditGenre,setAuditGenre]=useState('article');
           const [rewritePolicy,setRewritePolicy]=useState('auto');
           const [protectedText,setProtectedText]=useState('');
          const auditRequest=useRef(0);
          const [manualRules, setManualRules] = useState('');
          const epoch = useRef(0);
          const mounted = useRef(true);
          const styleDirty = useRef(false);
          const styleBaseVersion = useRef(null);
          const styleProfile = useRef(null);
          const localeSnapshot = React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot(), () => ctx.locale.getSnapshot());
          void localeSnapshot;
          const validSession = !!sessionId && sessionIds.includes(sessionId);
          // A root session is only an RPC transport for global data. It is never
          // silently selected as the model execution target.
          const bridgeSessionId = sessionIds[0] || '';
          const hasConnection = !!bridgeSessionId;
          useEffect(() => { mounted.current = true; return () => { mounted.current = false; epoch.current++; }; }, []);
          useEffect(() => { if (!sessionId && initialId) setSessionId(initialId); }, [initialId]);
          const setCurrent = p => {
            const changed=p?.id!==project?.id;
            if(changed){setProtectedText('');setSelection('');setAnalysis(null);setWritingAudit(null);auditRequest.current++;}
            setProject(p);setTitle(String(p?.title||''));setKind(p?.kind||'article');
            setSource(p?.original ?? p?.history?.find(v=>v.content?.trim())?.content ?? p?.content ?? '');
            setContent(p?.content||'');setHtml(p?.html||p?.artifacts?.html||'');setDeck(p?.deck||null);
            const ps=Array.isArray(p?.deck)?p.deck:(p?.deck?.slides||p?.deck?.pages||[]);
            const nextPage=changed?0:Math.min(pageIndex,Math.max(0,ps.length-1));
            const os=ps[nextPage]?.objects||ps[nextPage]?.elements||ps[nextPage]?.blocks||[];
            const count=os.filter(o=>typeof o.text==='string'||typeof o.content==='string').length;
            setPageIndex(nextPage);setObjectIndex(changed?0:Math.min(objectIndex,Math.max(0,count-1)));
          };
          async function rpc(action, payload = {}) {
            if ((action === 'generate' || action === 'extract_style') && !validSession) throw new Error(t('noSession'));
            const transportId = validSession ? sessionId : bridgeSessionId;
            if (!transportId) throw new Error(t('noConnection'));
            const token=epoch.current;
            const result = await ctx.remote.commands.execute(transportId, '/yunwen-studio ' + JSON.stringify({action, payload}), []);
            if (!mounted.current || token!==epoch.current) throw new Error(t('unavailable'));
            if (!result.ok) throw new Error(result.error?.message || textOf(result.error));
            const body = result.value?.result;
            if (!body || typeof body.text !== 'string') throw new Error(t('formatError') + ': ' + textOf(body));
            let decoded; try { decoded = JSON.parse(body.text); } catch (_) { throw new Error(body.text); }
            if (!decoded.ok) throw new Error(decoded.error?.message || textOf(decoded.error));
            return decoded.data;
          }
          async function run(fn, message) {
            const token = epoch.current;
            setBusy(true); setError(''); setNotice('');
            try { const result = await fn(); if (mounted.current && token === epoch.current && message) setNotice(t(message)); return result; }
            catch (e) { if (mounted.current && token === epoch.current) setError(e.message || String(e)); }
            finally { if (mounted.current && token === epoch.current) setBusy(false); }
          }
          async function refreshCatalog() {
            const token=epoch.current;
            const data=await rpc('bootstrap');
            if(!mounted.current || token!==epoch.current)return;
            setBoot(data);setSettings(data.settings||{});
            if (!styleDirty.current || styleProfile.current !== data.activeProfileId) {
              setManualRules((data.profile?.rules || []).join('\n'));
              styleBaseVersion.current = data.profile?.styleVersion;
              styleProfile.current = data.activeProfileId;
              styleDirty.current = false;
            }
            return data;
          }
          async function refresh(nextId = project?.id) {
            const token=epoch.current;
            const data=await refreshCatalog();
            if(!data || !mounted.current || token!==epoch.current)return;
            setCorrections({});
            if(nextId){const p=await rpc('get',{id:nextId});if(mounted.current&&token===epoch.current)setCurrent(p);}
          }
          useEffect(() => {
            epoch.current++; setError(''); setNotice(''); setBusy(false);
            if (hasConnection) run(() => refreshCatalog()); else setBoot(null);
          }, [bridgeSessionId]);
          async function saveCurrent() {
            const p = await rpc('save', {id:project?.id,expectedVersion:project?.version, title:title.trim() || t('newTitle'), kind, content, original:source, deck:deck || undefined, html});
            setCurrent(p); const data = await rpc('bootstrap'); setBoot(data); return p;
          }
          function closeTemplatePreview(){previewRequest.current++;setTemplatePreview(null);}
           function openTemplatePreview(item){
             const request=++previewRequest.current;
             const hasPptx=(item.assets||[]).some(asset=>/\.pptx$/i.test(String(asset.name||asset.path||'')));
             setTemplatePreview({id:item.id,title:String(item.name||item.title||''),hasPptx,loading:true});
             return run(async()=>{
               try{const data=await rpc('template_preview',{id:item.id});if(request===previewRequest.current)setTemplatePreview({...data,hasPptx,loading:false});}
               catch(e){if(request!==previewRequest.current)return;setTemplatePreview({id:item.id,title:String(item.name||item.title||''),hasPptx,error:e.message||String(e)});throw e;}
             });
           }
           function openTemplatePptx(id){return run(()=>rpc('template_open_pptx',{id}),'openedPptx');}
           const btn = (key, onClick, disabled, primary) => h('button', {type:'button', onClick, disabled:busy || disabled, className:primary ? 'primary' : undefined}, t(key));
          const field = (key, node) => h('label', {className:'field'}, h('span',null,t(key)), node);
          const input = (key, value, change, extra={}) => h('input', {disabled:busy,value:value || '', onChange:e=>change(e.target.value), 'aria-label':t(key), ...extra});
          const area = (key, value, change, extra={}) => h('textarea', {disabled:busy,value:value || '', onChange:e=>change(e.target.value), 'aria-label':t(key), ...extra});
          const card = (key, body) => h('section',{className:'card'},h('div',{className:'cardhead'},h('h2',null,t(key))),body);
          const pages = Array.isArray(deck) ? deck : (deck?.slides || deck?.pages || []);
          const page = pages[pageIndex];
          const objects = page?.objects || page?.elements || page?.blocks || [];
          const editable = objects.filter(o => typeof o.text === 'string' || typeof o.content === 'string');
          const object = editable[objectIndex];
          function editObject(text) {
            const next = JSON.parse(JSON.stringify(deck));
            const nextPages = Array.isArray(next) ? next : (next.slides || next.pages);
            const nextObjects = nextPages[pageIndex].objects || nextPages[pageIndex].elements || nextPages[pageIndex].blocks;
            const index = objects.indexOf(object);
            const prop = typeof nextObjects[index].text === 'string' ? 'text' : 'content';
            nextObjects[index][prop] = text; setDeck(next); setHtml('');
          }
          if(!comparisonCache.current||comparisonCache.current.source!==source||comparisonCache.current.content!==content)comparisonCache.current={source,content,diff:comparisonDiff(source,content)};
          const comparison=comparisonCache.current.diff;
          const auditStale=writingAudit&&(writingAudit.snapshot.content!==content||writingAudit.snapshot.original!==source||writingAudit.snapshot.title!==title||writingAudit.snapshot.genre!==auditGenre||writingAudit.snapshot.rewritePolicy!==rewritePolicy||writingAudit.snapshot.protectedText!==protectedText||(writingAudit.data?.profile&&boot?.profile&&(writingAudit.data.profile.id!==boot.profile.id||writingAudit.data.profile.styleVersion!==boot.profile.styleVersion)));
          const auditFindings=(label,findings)=>h('section',{className:'record'},h('h3',null,t(label)),!findings?.length?h('p',{className:'muted'},t('auditNone')):findings.map((finding,index)=>h('article',{className:'record',key:finding.id||index},h('strong',null,String(finding.message||finding.ruleId||'')),finding.quote&&h('blockquote',{className:'comparison-text'},t('auditQuote')+'：'+String(finding.quote)),finding.location&&h('p',{className:'muted'},t('auditLocation')+'：'+(finding.location.field?t(finding.location.field==='title'?'projectName':finding.location.field==='original'?'source':'revised')+' · ':'')+String(finding.location.start??'')+'–'+String(finding.location.end??'')+(finding.location.line!=null?' · '+String(finding.location.line)+':'+String(finding.location.column??''):'')),h('p',null,t('auditReason')+'：'+String(finding.explanation||finding.reason||'')),finding.suggestion&&h('p',{className:'comparison-text'},h('strong',null,t('auditSuggestion')+'：'),String(finding.suggestion)))));
          const auditData=writingAudit?.data;
          async function runDraftAudit(){
            const request=++auditRequest.current;const snapshot={content,original:source,title,genre:auditGenre,rewritePolicy,protectedText};
            const result=await rpc('analyze',{...(project?.id?{id:project.id}:{}),...snapshot,source:project?.id&&project.content===content&&project.original===source&&project.title===title?'current':'draft'});
            if(request===auditRequest.current)setWritingAudit({snapshot,data:result.writingAudit});
          }
          const auditBody=auditData?h(React.Fragment,null,
            auditData.rewritePolicy&&h('p',{className:'status'},t('auditEffective')+'：'+t(auditData.rewritePolicy.effective==='faithful'?'auditFaithful':'auditFlexible')+' · '+t(auditData.rewritePolicy.requested==='auto'?'auditAuto':auditData.rewritePolicy.requested==='faithful'?'auditFaithful':'auditFlexible')),
             auditData.notice&&h('p',{className:'muted'},String(auditData.notice)),
            auditData.machine?.status==='no-hits'&&h('p',null,t('auditNoHits')),
            auditFindings('auditMachine',auditData.machine?.findings),
            auditFindings('auditFacts',auditData.comparison?.findings),
            h('section',{className:'record'},h('h3',null,t('auditRules')),
              h('ul',null,(auditData.profile?.rules||[]).map((rule,i)=>h('li',{key:i},String(rule))))),
            h('section',{className:'record'},h('h3',null,t('auditReview')),
              h('p',{className:'muted'},t(auditStale?'auditReviewStale':auditData.modelReview?.status==='reviewed'?'auditReviewed':auditData.modelReview?.status==='stale'?'auditReviewStale':'auditNotReviewed')),
              auditData.modelReview?.instruction&&h('p',null,String(auditData.modelReview.instruction)),
              auditData.modelReview?.record?.checks?.length>0&&auditFindings('auditReviewed',auditData.modelReview.record.checks.map(check=>({...check,message:check.conclusion,explanation:check.reason}))),
              h('ul',null,(auditData.modelReview?.checklist||[]).map((item,i)=>h('li',{key:i},typeof item==='string'?item:h(React.Fragment,null,item.text||item.label||item.message||item.title||textOf(item),item.suggestion&&h('p',{className:'comparison-text'},t('auditSuggestion')+'：'+String(item.suggestion)))))))
          ):h('p',{className:'muted'},t('formatError'));
          const auditCard=card('writingAudit',h(React.Fragment,null,
            h('p',{className:'muted'},t('auditHint')),
            h('p',{className:'muted'},t('auditReviewHint')),
            h('div',{className:'row'},field('auditGenre',h('select',{value:auditGenre,disabled:busy,'aria-label':t('auditGenre'),onChange:event=>setAuditGenre(event.target.value)},[['article','auditArticle'],['technical','auditTechnical'],['spoken','auditSpoken']].map(([value,label])=>h('option',{key:value,value},t(label))))),field('auditPolicy',h('select',{value:rewritePolicy,disabled:busy,'aria-label':t('auditPolicy'),onChange:event=>setRewritePolicy(event.target.value)},[['auto','auditAuto'],['faithful','auditFaithful'],['flexible','auditFlexible']].map(([value,label])=>h('option',{key:value,value},t(label)))))),
             h('p',{className:'muted'},t('auditPolicyHint')),
             h('details',{className:'record'},h('summary',null,t('auditProtected')),h('p',{id:'yw-protected-hint',className:'muted'},t('auditProtectedHint')),field('auditProtected',area('auditProtected',protectedText,setProtectedText,{className:'edittext','aria-describedby':'yw-protected-hint'}))),
            h('div',{className:'actions'},btn('auditRun',()=>run(runDraftAudit),!hasConnection),btn('auditRefresh',()=>run(runDraftAudit),!hasConnection),btn('auditSend',()=>run(async()=>{const saved=await saveCurrent();await rpc('generate',{id:saved.id,expectedVersion:saved.version,sessionId,mode:'audit',source:'current',genre:auditGenre,rewritePolicy,protectedText});},'queued'),!validSession||!project?.id)),
            writingAudit&&h(React.Fragment,null,auditStale&&h('p',{role:'status',className:'status'},t('auditStale')),auditBody)
          ));
          const workspace = h('div',{className:'grid'},
            h('aside',{className:'stack'}, card('projects',h(React.Fragment,null,
              field('projectName',input('projectName',title,setTitle)),
              field('kind',h('select',{value:kind,onChange:e=>setKind(e.target.value),'aria-label':t('kind')},['article','deck'].map(k=>h('option',{key:k,value:k},t(k))))),
              btn('newProject',()=>run(async()=>{const p=await rpc('save',{title:title.trim()||t('newTitle'),kind,content:''});setCurrent(p);await refresh(p.id);},'saved'),!hasConnection,true),
              !boot?.projects?.length ? h('p',{className:'empty'},t('emptyProjects')) : boot.projects.map(p=>h('button',{className:'project',key:p.id,type:'button',disabled:busy,'aria-pressed':project?.id===p.id,onClick:()=>run(async()=>{setCurrent(await rpc('get',{id:p.id}));setKind(p.kind||'article');setOutput(null);})},h('strong',null,String(p.title || t('unnamed'))),h('small',null,t(p.kind==='deck'?'deck':'article'))))
            )),h('small',null,t('notice'))),
            h('div',{className:'stack'},
              card('import',h(React.Fragment,null,h('p',{className:'muted'},t('importHelp')),
                field('path',input('path',importPath,setImportPath)),btn('import',()=>run(async()=>{const p=await rpc('import',{path:importPath,title:title||undefined,id:project?.id,expectedVersion:project?.version});setCurrent(p);await refresh(p.id);},'saved'),!hasConnection||!importPath.trim()),
                field('paste',area('paste',source,setSource,{className:'source'})),btn('save',()=>run(async()=>{if(project?.id){const initializeContent = !project.content?.trim() && !content.trim() && !deck && !html; const p=await rpc('update',{id:project.id,expectedVersion:project.version,original:source,...(initializeContent?{content:source}:{})});setProject(p);setSource(p.original ?? source);if(initializeContent)setContent(p.content || source);}else{const p=await rpc('save',{title:title||t('newTitle'),kind,content:source,original:source});setCurrent(p);}setBoot(await rpc('bootstrap'));},'saved'),!hasConnection||(!project?.id&&!source.trim()))
              )),
              card('task',h(React.Fragment,null,h('div',{className:'row'},btn('analyze',()=>run(async()=>{const saved=await saveCurrent();setAnalysis(await rpc('analyze',{id:saved.id}));}),!project?.id),btn('extract',()=>run(async()=>{const saved=await saveCurrent();setAnalysis(await rpc('extract_style',{id:saved.id,expectedVersion:saved.version}));setBoot(await rpc('bootstrap'));},'extractionQueued'),!validSession||!project?.id)),analysis&&h('details',{open:true},h('summary',null,t('analysis')),h('pre',null,textOf(analysis))),area('task',instruction,setInstruction,{placeholder:t('instruction'),className:'task'}),h('div',{className:'actions'},btn('generate',()=>run(async()=>{const saved=await saveCurrent(); await rpc('generate',{id:saved.id,expectedVersion:saved.version,instruction,mode:'full',genre:auditGenre,rewritePolicy,protectedText});},'queued'),!validSession||!project?.id||!instruction.trim(),true),btn('undo',()=>run(async()=>setCurrent(await rpc('undo',{id:project.id})),'saved'),!project?.id),btn('refresh',()=>run(refresh,'loaded'),!hasConnection)))),
              auditCard,
              card('diff',h(React.Fragment,null,h('div',{className:'comparison-heading'},h('p',{className:'muted'},t('compareDraft')),h('button',{type:'button',className:'primary compare-open',onClick:()=>setComparisonOpen(true)},t('compareOpen'))),h(ComparisonLegend,{t}),comparison.same&&h('p',{role:'status'},t('compareSame')),comparison.coarse&&h('p',{className:'muted'},t('compareBounded')),h(ComparisonColumns,{diff:comparison,source,content,t,inline:true}),field('revised',area('revised',content,value=>{setContent(value);setHtml('');},{className:'source',onSelect:e=>{const el=e.target;if(el.selectionEnd>el.selectionStart)setSelection(el.value.slice(el.selectionStart,el.selectionEnd));}})),
                h('div',{className:'actions'},btn('save',()=>run(saveCurrent,'saved'),!project?.id)),
                field('find',area('find',selection,setSelection,{className:'edittext'})),btn('rewrite',()=>run(async()=>{const saved=await saveCurrent();await rpc('generate',{id:saved.id,expectedVersion:saved.version,instruction:instruction+'\n'+t('partialConstraint')+'\n'+selection,mode:'partial',selection,genre:auditGenre,rewritePolicy,protectedText});},'queued'),!validSession||!project?.id||!selection.trim()||!instruction.trim())
              )),
              project?.kind==='deck' && card('pages',pages.length ? h(React.Fragment,null,
                field('selectedPage',h('select',{value:pageIndex,onChange:e=>{setPageIndex(Number(e.target.value));setObjectIndex(0);},'aria-label':t('selectedPage')},pages.map((p,i)=>h('option',{value:i,key:p.id||i},(i+1)+'. '+String(p.title||t('page')))))),
                editable.length ? h(React.Fragment,null,field('selectedObject',h('select',{value:objectIndex,onChange:e=>setObjectIndex(Number(e.target.value)),'aria-label':t('selectedObject')},editable.map((o,i)=>h('option',{key:o.id||i,value:i},String(o.name||o.id||(i+1)+'. '+(o.text||o.content).slice(0,40)))))),field('objects',area('objects',object?.text ?? object?.content ?? '',editObject)),h('div',{className:'actions'},btn('save',()=>run(async()=>{await saveCurrent();},'saved')),btn('rewrite',()=>run(async()=>{const saved=await saveCurrent();await rpc('generate',{id:saved.id,expectedVersion:saved.version,instruction:instruction+'\n'+t('pageConstraint')+' '+(pageIndex+1)+'; '+t('selectedObject')+': '+(object?.id||objectIndex),mode:'slide',pageIndex,objectId:object?.id});},'queued'),!validSession||!instruction.trim()))) : h('p',{className:'empty'},t('noPages'))
              ) : h('p',{className:'empty'},t('noPages'))),
              card('preview',h(React.Fragment,null,pages.length ? h(DeckPreview,{deck,pageIndex,label:t('preview')+' '+(pageIndex+1)+' / '+pages.length}) : (content && (!html || (kind!=='deck' && /<canvas\b/i.test(html)))) ? h('article',{className:'reading','aria-label':t('articlePreview')},h('h3',null,title),h('p',null,content)) : html ? h('iframe',{className:'html-preview-frame',title:t('preview'),sandbox:kind==='deck'?'allow-scripts':'',referrerPolicy:'no-referrer',srcDoc:kind==='deck'?templatePreviewHtml(html):isolatedHtml(html)}) : h('p',{className:'empty'},t('emptyPreview')),h('small',null,t(kind==='deck'?'deckPreviewHint':'safePreview')),h('details',null,h('summary',null,t('htmlSource')),area('htmlSource',html,setHtml),btn('applyHtml',()=>run(saveCurrent,'saved'),!project?.id)))),
              card('export',h(React.Fragment,null,h('div',{className:'row'},btn('html',()=>run(async()=>{const saved=await saveCurrent();const out=await rpc('export_html',{id:saved.id});setOutput(out);}),!project?.id),btn('pptx',()=>run(async()=>{const saved=await saveCurrent();setOutput(await rpc('export_pptx',{id:saved.id}));}),!project?.id),h('select',{value:approveType,onChange:e=>setApproveType(e.target.value),'aria-label':t('approveType')},[['work','workType'],['layout','style'],['revision','diff']].map(([v,k])=>h('option',{value:v,key:v},t(k)))),btn('capture',()=>run(async()=>{const saved=await saveCurrent();await rpc('capture_learning',{projectId:saved.id,category:approveType});await refreshCatalog();},'candidateSaved'),!project?.id)),output&&h('div',{className:'record'},h('h3',null,t('output')),h('pre',{className:'path'},textOf({path:output.path,bytes:output.bytes})),h('h3',null,t('report')),h('pre',null,textOf(output.report||output.checks||{})))))
            )
          );
          const learning=(boot?.learning||[]).filter(record=>record.profileId===boot?.activeProfileId);
                     const templates=boot?.templates||[];
           const categoryOf=item=>typeof item.category==='string'&&item.category.trim()?'category:'+item.category.trim():'uncategorized';
           const categoryLabel=category=>category==='uncategorized'?t('uncategorized'):category.slice(9);
           const templateCategories=[...new Set(templates.map(categoryOf))].sort((a,b)=>a.localeCompare(b));
           const activeTemplateCategory=templateCategories.includes(templateCategory)?templateCategory:'';
           const filteredTemplates=templates.filter(item=>!activeTemplateCategory||categoryOf(item)===activeTemplateCategory);
           const templateCards=filteredTemplates.map(item=>h('article',{className:'record template-card',key:item.id},
             h('div',{className:'row template-meta'},h('small',{className:'muted'},categoryLabel(categoryOf(item))),h('span',{className:'badge'},t(item.builtIn?'templateBundled':'templateLocal'))),
              h('h3',null,h('button',{type:'button',className:'template-title',disabled:busy,onClick:()=>openTemplatePreview(item),'aria-label':t('previewTemplate')+' '+String(item.name||item.id)},String(item.name||item.id))),h('p',{className:'muted'},String(item.description||'')),
               h('small',null,t('templateFileLocation')+'：',h('code',{className:'path'},item.id)),
              typeof item.designProcess==='string'&&item.designProcess.trim()&&h('details',null,h('summary',null,t('viewProcess')),h('div',{className:'learning-rules',style:{userSelect:'text',whiteSpace:'pre-wrap'}},item.designProcess)),
             h('div',{className:'actions'},btn('previewTemplate',()=>openTemplatePreview(item),false,true),
               btn('openPptx',()=>openTemplatePptx(item.id),!(item.assets||[]).some(asset=>/\.pptx$/i.test(String(asset.name||asset.path||'')))),
               btn('useTemplate',()=>run(async()=>{const p=await rpc('template_instantiate',{id:item.id,expectedVersion:item.version,profileId:boot.activeProfileId});setCurrent(p);setTab('work');await refresh(p.id);},'saved')),
               btn('applyTemplate',()=>run(async()=>{const saved=await saveCurrent();const p=await rpc('apply_template',{id:saved.id,templateId:item.id,expectedVersion:saved.version});setCurrent(p);setTab('work');await refresh(p.id);},'saved'),!project?.id))));
const globalStyle = card('globalStyle', h(React.Fragment,null,
            h('p',{className:'muted'},t('globalHint')),
            h('p',{role:'status'},t('styleMeta').replace('{count}',String(boot?.profile?.rules?.length||0)).replace('{version}',String(boot?.profile?.styleVersion??0))),
            field('globalRules',area('globalRules',manualRules,v=>{styleDirty.current=true;setManualRules(v);},{className:'global-rules'})),
            h('div',{className:'actions'},
              btn('saveStyle',()=>run(async()=>{await rpc('save_style',{expectedVersion:styleBaseVersion.current,rules:manualRules.split(/\r?\n/).map(v=>v.trim()).filter(Boolean),note:'用户直接修改全局表达资料'});styleDirty.current=false;await refreshCatalog();},'saved'),!boot?.profile||!styleDirty.current,true),
              btn('reloadStyle',()=>run(async()=>{styleDirty.current=false;await refreshCatalog();},'loaded'),!hasConnection)),
            !!boot?.profile?.styleHistory?.length&&h('details',null,h('summary',null,t('styleHistory')),
              boot.profile.styleHistory.slice().reverse().map(snapshot=>h('article',{className:'record',key:snapshot.styleVersion??snapshot.version},h('h3',null,String(snapshot.styleVersion??snapshot.version??'')),h('div',{className:'learning-rules'},(snapshot.rules||[]).join('\n')))))
          ));
          const profileControls = card('profile',h(React.Fragment,null,
            field('profile',h('select',{disabled:busy,value:boot?.activeProfileId||'',onChange:e=>run(async()=>{await rpc('select_profile',{id:e.target.value});styleDirty.current=false;await refreshCatalog();}),'aria-label':t('profile')},h('option',{value:''},t('chooseProfile')),(boot?.profiles||[]).map(p=>h('option',{value:p.id,key:p.id},String(p.name||p.id))))),
            !boot?.profiles?.length&&h('p',{className:'muted'},t('emptyProfile')),
            h('details',null,h('summary',null,t('newProfile')),
              field('profileName',input('profileName',profileName,setProfileName)),field('rules',area('rules',profileRules,setProfileRules)),
              btn('newProfile',()=>run(async()=>{await rpc('save_profile',{name:profileName,rules:profileRules.split(/\r?\n/).map(v=>v.trim()).filter(Boolean)});setProfileName('');setProfileRules('');await refreshCatalog();},'saved'),!profileName.trim()))
          ));
          const learningHistory = card('learning',h(React.Fragment,null,
            h('p',{className:'muted'},t('learningHint')),btn('refreshCandidates',()=>run(refreshCatalog,'loaded'),!hasConnection),
            !learning.length?h('p',{className:'empty'},t('noLearning')):learning.map((record,i)=>h('article',{className:'record',key:record.id||i},
              h('h3',null,String(record.category||record.title||record.type||t('record'))),
              h('p',{className:'muted',role:'status'},t(record.extractionStatus==='queued'?'extractionWaiting':record.extractionStatus==='failed'?'extractionFailed':record.status==='applied'?'styleSaved':'sourceRecorded')),
              record.note&&h('p',null,String(record.note)),
              h('div',{className:'learning-rules'},(record.rules||[]).join('\n')),
              h('details',null,h('summary',null,t('record')),h('pre',null,textOf(record))),
              btn('delete',()=>run(async()=>{await rpc('delete_learning',{id:record.id});await refreshCatalog();},'saved'))))));
          const library = h('div',{className:'stack'},globalStyle,
            card('templates',h(React.Fragment,null,
              boot?.templateDirectory&&h('p',{className:'path'},boot.templateDirectory),
              btn('openTemplateDirectory',()=>run(async()=>{await rpc('template_directory',{});},'templateDirectoryOpened'),!hasConnection),
              btn('captureTemplate',()=>run(async()=>{const saved=await saveCurrent();await rpc('template_capture',{projectId:saved.id,name:saved.title,expectedVersion:saved.version});await refreshCatalog();},'templateCaptured'),!project?.id||(!deck&&!html.trim())),
              field('templateCategory',h('select',{value:activeTemplateCategory,'aria-label':t('templateCategory'),onChange:event=>setTemplateCategory(event.target.value)},h('option',{value:''},t('allCategories')),templateCategories.map(category=>h('option',{key:category,value:category},categoryLabel(category))))),
               templateCards.length?h('div',{className:'template-grid'},templateCards):h('p',{className:'empty'},t(templates.length?'noCategoryTemplates':'noTemplates')))),
            h('div',{className:'grid'},profileControls,learningHistory));
          const settingsPage = h('div',{className:'duo'},card('settings',h(React.Fragment,null,
            h('p',{className:'muted'},t('notice')),
            field('python',input('python',settings.pythonPath,v=>setSettings({...settings,pythonPath:v}))),
            btn('save',()=>run(async()=>{setSettings(await rpc('save_settings',{pythonPath:settings.pythonPath||''}));},'saved'),!hasConnection)
          )),h('div',{className:'stack'},card('health',h(React.Fragment,null,btn('check',()=>run(async()=>setHealth(await rpc('health'))),!hasConnection),h('pre',null,textOf(health||settings.health||{})))),card('issues',error?h('p',{role:'alert'},error):h('p',{className:'muted'},t('noIssues')))));
          return h('main',{className:'yw','aria-label':t('title')},h('style',null,css+sharedStyleCss+templateStyleCss+comparisonStyleCss+' .yw iframe.html-preview-frame{display:block;width:100%;height:auto;aspect-ratio:16/9;max-height:75dvh;min-width:0;min-height:0;border:0;border-radius:8px}'),
            h('header',{className:'top'},h('h1',null,t('title')),h('div',{className:'row'},field('session',h('select',{disabled:busy,value:sessionId,onChange:e=>setSessionId(e.target.value),'aria-label':t('session')},h('option',{value:''},t('choose')),sessionIds.map(id=>h('option',{value:id,key:id,title:id},String(catalog.byId[id].displayTitle||catalog.byId[id].title||catalog.byId[id].name||id)+' · '+id.slice(-8))))),h('small',{role:'status'},sessionIds.length?t('sessionCount').replace('{count}',sessionIds.length):t(catalog.phase==='pending'?'sessionPending':'sessionListEmpty')),btn('refresh',()=>run(refresh,'loaded'),!hasConnection),btn('openSession',()=>ctx.uiWorkspace.openSession(sessionId),!validSession),btn('newSession',()=>run(async()=>{const id=await ctx.sessions.create();setSessionId(id);ctx.uiWorkspace.openSession(id);}),false))),
             h('p',{className:'entry-hint'},t('chatHint')),
            h('nav',{className:'tabs','aria-label':t('title')},['work','library','settings'].map(k=>h('button',{type:'button',key:k,'aria-pressed':tab===k,onClick:()=>{setTab(k);if(k==='library'&&hasConnection)return run(refreshCatalog);}},t(k)))),
            h('div',{className:'steps'},['import','task','generate','preview','export'].map((k,i)=>h('span',{key:k},h('b',null,i+1),t(k)))),
            (busy||notice)&&h('div',{className:'status',role:'status','aria-live':'polite'},busy?t('loading'):notice),
            error&&h('div',{className:'status error',role:'alert'},h('strong',null,t('error')+': '),error,h('div',{className:'actions'},btn('retry',()=>run(refresh,'loaded'),!hasConnection))),
            !hasConnection ? h('div',{className:'empty'},t('noConnection')) : tab==='work'?h(React.Fragment,null,!validSession&&h('p',{className:'muted',role:'status'},t('noSession')),workspace):tab==='library'?library:settingsPage,
             comparisonOpen&&h(ComparisonDialog,{diff:comparison,source,content,t,onClose:()=>setComparisonOpen(false)}),
             templatePreview&&h(TemplatePreview,{preview:templatePreview,onClose:closeTemplatePreview,onOpenPptx:()=>openTemplatePptx(templatePreview.id),onRetry:()=>openTemplatePreview({id:templatePreview.id,name:templatePreview.title,assets:templatePreview.hasPptx?[{name:'template.pptx'}]:[]}),busy,t})
          );
        }
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({name:'sidebar.panellist',id:'yunwen-studio',order:45,label:() => t('title')}, Icon));
        ctx.slots.inject('main', () => ctx.slots.register({name:'main',key:'yunwen-studio'}, Studio));
      }
    };
  }
});
