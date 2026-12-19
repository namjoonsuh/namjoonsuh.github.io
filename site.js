(() => {
  const $ = sel => document.querySelector(sel);
  const theme = document.documentElement;
  $('#theme-toggle').onclick = () => {
    const value = theme.dataset.theme === 'dark' ? 'light' : 'dark';
    theme.dataset.theme = value;
    try { localStorage.setItem('pref-theme',value); } catch {}
  };

  const menu = $('#mobile-menu'), nav = $('#navigation');
  function openMenu(flag) {
    nav.classList.toggle('open', flag);
    menu.setAttribute('aria-expanded',String(flag));
  }
  menu.onclick = () => openMenu(!nav.classList.contains('open'));
  document.addEventListener('click', e => { if (!e.target.closest('.mast')) openMenu(false); });
  // A convenience link for a browser that has opened a note in Decap.
  // All write permissions are enforced by Turbo and GitHub.
  const newNote = $('#new-note');
  if (newNote) {
    newNote.href = "/admin/#/collections/notes/new";
    const showEditorLink = () => {
      try { newNote.hidden = localStorage.getItem('notes:editor-used') !== 'yes'; } catch {}
    };
    showEditorLink();
    window.addEventListener('pageshow',showEditorLink);
    window.addEventListener('storage',showEditorLink);
  }
  const topic = $('#topic');
  if (topic) {
    const filter = () => {
      document.querySelectorAll('.entry[data-tags]').forEach(row => {
        row.hidden = !!topic.value && !row.dataset.tags.split('|').includes(topic.value);
      });
    };
    topic.addEventListener('change',filter);
    window.addEventListener('pageshow',filter);
  }

  const finder = $('#finder'), field = $('#query'), results = $('#matches');
  let index;
  const plain = (type,str) => Object.assign(document.createElement(type),{textContent:str});
  function showMatches() {
    if (!index) return;
    const terms = field.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const byRelevance = [];
    for (const item of index) {
      const title = item.title.toLowerCase(), corpus = (item.kind+' '+item.text).toLowerCase();
      if (!terms.every(q=>title.includes(q)||corpus.includes(q))) continue;
      const weight = terms.filter(q=>title.includes(q)).length;
      byRelevance.push({item,weight});
    }
    byRelevance.sort((a,b)=>b.weight-a.weight);
    results.replaceChildren();
    if (!byRelevance.length) results.append(plain('p','No results. Try another title, topic, or author.'));
    for (const {item} of byRelevance.slice(0,terms.length ? byRelevance.length : 6)) {
      const a = document.createElement('a');
      a.href = item.url;
      a.append(plain('small',item.kind),document.createTextNode(item.title));
      a.onclick = () => finder.close();
      results.append(a);
    }
    results.scrollTop = 0;
  }
  async function search() {
    openMenu(false);
    finder.showModal();
    field.value = '';
    field.focus();
    if (!index) {
      results.replaceChildren(plain('p','Loading…'));
      try {
        const r = await fetch('/index.json');
        if (!r.ok) throw new Error();
        index = await r.json();
      } catch {
        results.replaceChildren(plain('p','The search index could not load. Please reopen search to retry.'));
        return;
      }
    }
    showMatches();
  }
  $('#find').onclick = search;
  finder.addEventListener('click', e => { if (e.target === finder) finder.close(); });
  field.oninput = showMatches;
  field.onkeydown = e => { if (e.key === 'Enter') {e.preventDefault();results.querySelector('a')?.click();} };
  document.addEventListener('keydown',e=>{
    if (e.key === 'Escape') openMenu(false);
    if (finder.open || e.target.matches('input,textarea,select,[contenteditable]')) return;
    if (e.key === '/' || ((e.metaKey||e.ctrlKey) && e.key.toLowerCase()==='k')) {
      e.preventDefault();search();
    }
  });
  for (const code of document.querySelectorAll('pre > code')) {
    const b=plain('button','Copy');b.className='copy';
    b.onclick=async()=>{
      try { await navigator.clipboard.writeText(code.innerText);b.textContent='Copied'; }
      catch { const selection=getSelection();selection.selectAllChildren(code);b.textContent='Selected'; }
      setTimeout(()=>b.textContent='Copy',1800);
    };
    code.parentElement.append(b);
  }
  const slider = $('#route');
  if (slider) {
    slider.oninput = () => {
      const p = Number(slider.value)/100;
      const kl = p*Math.log(2*p)+(1-p)*Math.log(2*(1-p));
      $('#probability').textContent=slider.value+'%';
      $('#penalty').textContent=kl.toFixed(3)+' nats';
      $('#amount').style.width=100*kl/Math.log(2)+'%';
    };
    slider.oninput();
  }
})();
