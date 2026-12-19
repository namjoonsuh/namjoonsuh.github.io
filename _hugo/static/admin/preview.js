(() => {
  // The Hugo renderer also uses native MathML. Tokenize before Markdown
  // interprets subscripts, emphasis, escapes or alignment characters.
  const parser = window.marked && new marked.Marked();
  function formula(level, start, pattern) {
    const displayMode = level === 'block';
    const name = displayMode ? 'noteDisplayMath' : 'noteInlineMath';
    return {
      level, name,
      start(src) { const i = src.search(start); return i < 0 ? undefined : i; },
      tokenizer(src) {
        const match = pattern.exec(src);
        if (match) return {type: name, raw: match[0], text: (match[1] || match[2]).trim()};
      },
      renderer(token) {
        const body = katex.renderToString(token.text, {
          displayMode, output: 'mathml', trust: false, throwOnError: false, maxExpand: 500, maxSize: 10,
        });
        return displayMode ? '<div class="math-block">' + body + '</div>\n' : body;
      },
    };
  }
  if (parser && window.katex) parser.use({extensions: [
    formula('block', /\$\$|\\\[/, /^(?:\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\])[ \t]*(?:\n|$)/),
    formula('inline', /\$|\\\(/, /^(?:\$(?![\s$])((?:\\.|[^$\\\n])+?)\$(?!\d)|\\\((.+?)\\\))/),
  ]});
  function render(raw, getAsset) {
    const box = document.createElement('div');
    if (!parser || !window.DOMPurify) {
      box.textContent = raw;
      return box.innerHTML;
    }
    const fragment = DOMPurify.sanitize(parser.parse(raw), {
      RETURN_DOM_FRAGMENT: true, USE_PROFILES: {html: true, mathMl: true},
      FORBID_TAGS: ['style','input','form','iframe','button','textarea','select','audio','video','source'],
      FORBID_ATTR: ['style','srcset','id','name','target','ping'],
    });
    for (const link of fragment.querySelectorAll('a')) link.rel = 'noopener noreferrer';
    for (const image of fragment.querySelectorAll('img')) {
      const path = image.getAttribute('src') || '';
      if (getAsset && path.startsWith('/uploads/notes/')) {
        const url = getAsset(path)?.toString();
        if (url?.startsWith('blob:')) image.src = url;
      }
      image.style.maxWidth = '100%';
      image.referrerPolicy = 'no-referrer';
    }
    box.append(fragment);
    return box.innerHTML;
  }
  window.renderNoteBody = render;
  if (!window.CMS) return;
  CMS.registerPreviewStyle('/admin/editor.css');
  CMS.registerPreviewTemplate('notes', function NotePreview({entry, getAsset}) {
    const field = name => String(entry.getIn(['data',name]) || '');
    return h('article', {className:'note-preview'},
      h('h1', null, field('title') || 'Untitled note'),
      h('p', {className:'lead'}, field('description')),
      h('time', null, field('date').slice(0,10)),
      h('div', {className:'article', dangerouslySetInnerHTML:{__html:render(field('body'),getAsset)}}));
  });
})();
