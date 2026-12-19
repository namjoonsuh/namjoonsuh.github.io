(() => {
  const $ = id => document.getElementById(id);
  const origin = 'https://namjoonsuh.github.io';
  const repo = 'namjoonsuh/namjoonsuh.github.io';
  const params = new URLSearchParams(location.search);
  const key = 'notes:local-draft-v1';
  const fields = ['title','description','body'];
  const data = () => Object.fromEntries(fields.map(name => [name, $(name).value]));
  const hasContent = value => fields.some(name => value[name]?.trim());
  function readDraft() {
    try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
  }
  function saveDraft() {
    try {
      const current = data();
      if (hasContent(current)) localStorage.setItem(key, JSON.stringify(current));
      else localStorage.removeItem(key);
      $('local-status').textContent = hasContent(current) ? 'Saved in this browser' : '';
      return true;
    } catch {
      $('local-status').textContent = 'Storage unavailable. Download a copy.';
      return false;
    }
  }
  function preview() {
    const {title,description,body} = data();
    $('preview-title').textContent = title || 'Untitled note';
    $('preview-summary').textContent = description;
    if (window.renderNoteBody) $('preview-body').innerHTML = renderNoteBody(body);
    else $('preview-body').textContent = body;
    const n = body.trim().split(/\s+/).filter(Boolean).length;
    $('words').textContent = n + (n === 1 ? ' word' : ' words');
  }
  function download() {
    const {title,description,body} = data();
    const d = new Date();
    const date = new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
    const header = ['---','title: '+JSON.stringify(title),'date: '+date,'draft: true',
      'description: '+JSON.stringify(description),'tags: []','art: wave','---','',body,''].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([header], {type:'text/markdown;charset=utf-8'}));
    a.download = (title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'') || 'note')+'.md';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href),10000);
  }
  function insert(type) {
    const box = $('body');
    const start = box.selectionStart;
    const [prefix,placeholder,suffix] = {
      heading:['\n## ','Section title','\n'], bold:['**','bold','**'], italic:['_','emphasis','_'],
      link:['[','link text','](https://)'], equation:['\n\n$$\n','p_\\theta(x)','\n$$\n\n'],
      code:['\n\n~~~python\n','print("Hello")','\n~~~\n\n'],
    }[type];
    const text = box.value.slice(start,box.selectionEnd) || placeholder;
    box.setRangeText(prefix+text+suffix,start,box.selectionEnd,'end');
    box.focus();
    box.setSelectionRange(start+prefix.length,start+prefix.length+text.length);
    box.dispatchEvent(new Event('input'));
  }
  function localDraft(message,settings) {
    $('status').hidden = !message;
    $('status').textContent = message;
    if (settings) {
      const a = document.createElement('a');
      a.href = settings;
      a.textContent = 'Check site settings';
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      $('status').append(' ',a);
    }
    $('draft').hidden = $('actions').hidden = false;
    const draft = readDraft();
    let timer;
    for (const name of fields) {
      $(name).value = draft[name] || '';
      $(name).oninput = () => { saveDraft(); clearTimeout(timer); timer=setTimeout(preview,100); };
    }
    for (const b of document.querySelectorAll('[data-tool]')) b.onclick = () => insert(b.dataset.tool);
    $('clear').onclick = () => {
      if (hasContent(data()) && !confirm('Discard the current local draft and start a new one?')) return;
      for (const name of fields) $(name).value = '';
      saveDraft(); preview(); $('title').focus();
    };
    $('export').onclick = download;
    $('connect').onclick = () => {
      if (!hasContent(data())) { location.assign(origin+'/admin/'); return; }
      if (location.origin !== origin || !saveDraft()) {
        download();
        $('status').hidden = false;
        $('status').textContent = 'A Markdown copy is ready. Open the editor on namjoonsuh.github.io to publish it.';
        return;
      }
      location.assign('/admin/?import=1#/collections/notes/new');
    };
    preview();
  }
  function connectEditor(config) {
    let transfer = params.has('import') && hasContent(readDraft());
    CMS.editor.onEditorChange(entry => {
      if (!entry || entry.collection !== 'notes') return;
      try { localStorage.setItem('notes:editor-used','yes'); } catch {}
      if (!transfer || !entry.newRecord) return;
      transfer = false;
      if (hasContent(entry.data)) return;
      const draft = readDraft();
      queueMicrotask(() => {
        const open = CMS.editor.getCurrentEntry();
        if (!open?.newRecord || open.collection !== 'notes' || hasContent(open.data)) return;
        CMS.editor.applyFieldPatch(fields.map(path => ({path,value:draft[path] || ''})));
        history.replaceState(null,'',location.pathname+location.hash);
      });
    });
    CMS.init({config:{...config,load_config_file:false}});
    $('workspace').remove();
  }
  async function start() {
    if (params.has('draft')) return localDraft('');
    if (location.origin !== origin) {
      const a = document.createElement('a');
      a.href = origin+'/admin/';
      a.textContent = 'Open the publishing editor on namjoonsuh.github.io';
      $('status').replaceChildren(a);
      return;
    }
    let settings;
    try {
      const r = await fetch('/admin/config.yml',{cache:'no-store'});
      if (!r.ok || !window.CMS || !window.jsyaml) throw new Error('Editor assets unavailable');
      const config = jsyaml.load(await r.text());
      if (config.backend.name !== 'turbo-github' || !config.backend.turbo_site_id) throw new Error('Reload configuration');
      settings = 'https://turbo.decapcms.org/sites/'+encodeURIComponent(config.backend.turbo_site_id);
      // Resolve Turbo's public configuration before starting its own sign-in flow.
      const backend = CMS.getBackend('turbo-github').BackendClass;
      const resolved = await backend.preloadConfig(config);
      if (resolved.backend.repo !== repo || resolved.backend.branch !== 'main') {
        return localDraft('Publishing is paused. Select '+repo+' and main in Decap Turbo.',settings);
      }
      connectEditor(resolved);
    } catch (error) {
      const missing = error?.message?.includes('no repository set');
      localDraft(missing ? 'Select '+repo+' in Decap Turbo to enable publishing. You can write locally now.' :
        'The publishing service could not load. Your local draft is available. Retry with Open in Decap.',settings);
    }
  }
  start();
})();
