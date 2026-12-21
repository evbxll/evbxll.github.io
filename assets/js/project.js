// Turns a project page's Markdown into tabs, a sidebar and cross-links.
//
// Each <h1> in .project-content starts a tab; the <h2>s inside a tab are its
// sidebar entries. Any link to "#some-id" on the page opens the tab that holds
// that id, scrolls to it and highlights it, so readers never leave the page.
(function () {
  var content = document.querySelector('.project-content');
  if (!content) return;

  // Group the content into panels, one per <h1>.
  var panels = [];
  var current = null;
  Array.prototype.slice.call(content.childNodes).forEach(function (node) {
    if (node.nodeName === 'H1') {
      current = document.createElement('section');
      current.className = 'tab-panel';
      current.dataset.title = node.textContent.trim();
      current.dataset.id = node.id || 'tab-' + panels.length;
      node.classList.add('tab-heading');
      content.insertBefore(current, node);
      panels.push(current);
    }
    if (current) current.appendChild(node);
  });
  if (panels.length < 2) {
    // One section: a plain page, no tabs. If that section is the live app, show it at once.
    var only = content.querySelector('iframe[data-src]');
    if (only && panels.length === 1 && panels[0].querySelector('.play')) {
      document.body.classList.add('playing', 'play-only');
      only.src = only.dataset.src;
    }
    return;
  }

  document.body.classList.add('has-tabs');
  var tablist = document.querySelector('.tabs');
  var toc = document.querySelector('.toc');
  tablist.hidden = false;
  toc.hidden = false;
  var phone = window.matchMedia('(max-width: 860px)'); // Same width as the phone rules in main.scss.

  // Scroll to the top of the tab's text. The tab bar itself can't be measured: on phones it sticks.
  function scrollToTabs() {
    var top = document.querySelector('.project-body').getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top - tablist.offsetHeight - 8 });
  }

  var buttons = panels.map(function (panel, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.textContent = panel.dataset.title;
    b.addEventListener('click', function () {
      show(i);
      history.replaceState(null, '', '#' + panel.dataset.id);
      scrollToTabs();
    });
    tablist.appendChild(b);
    return b;
  });

  function show(i) {
    panels.forEach(function (p, j) {
      p.hidden = j !== i;
      buttons[j].setAttribute('aria-selected', j === i ? 'true' : 'false');
    });
    buildToc(panels[i]);
    // Bring the open tab into view in the bar, without moving the page.
    var b = buttons[i];
    tablist.scrollLeft = b.offsetLeft - (tablist.clientWidth - b.offsetWidth) / 2;
    // The live app gets the full width: no sidebar next to it.
    document.body.classList.toggle('playing', !!panels[i].querySelector('.play'));
    // A tab with no sections has nothing to list, so it gets no sidebar either.
    document.body.classList.toggle('no-toc', !panels[i].querySelector('h2[id]'));
    var frame = panels[i].querySelector('iframe[data-src]');
    if (frame && !frame.src) frame.src = frame.dataset.src; // Load the live app only when opened.
  }

  function buildToc(panel) {
    toc.innerHTML = '';
    var headings = panel.querySelectorAll('h2[id]');
    toc.classList.toggle('toc-single', headings.length === 1);
    // Folded on phones, where the list would push the text off the screen; always open beside it.
    var list = document.createElement('details');
    list.open = !phone.matches;
    var label = document.createElement('summary');
    label.className = 'section-label';
    label.textContent = panel.dataset.title;
    var count = document.createElement('span');
    count.className = 'toc-count';
    count.textContent = headings.length + (headings.length === 1 ? ' section' : ' sections');
    label.appendChild(count);
    list.appendChild(label);
    headings.forEach(function (h) {
      var a = document.createElement('a');
      a.href = '#' + h.id;
      a.textContent = h.textContent;
      list.appendChild(a);
    });
    toc.appendChild(list);
  }

  function panelIndexOf(el) {
    for (var i = 0; i < panels.length; i++) {
      if (panels[i].contains(el)) return i;
    }
    return -1;
  }

  // Open whatever an id points at: a tab, or a section inside one.
  function go(id, smooth) {
    var target = document.getElementById(id);
    if (!target) return false;
    var i = panelIndexOf(target);
    if (i < 0) return false;
    show(i);
    if (target.classList.contains('tab-heading')) {
      scrollToTabs();
      return true;
    }
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: smooth && !reduce ? 'smooth' : 'auto', block: 'start' });
    target.classList.remove('flash');
    void target.offsetWidth; // Restart the highlight if it is already running.
    target.classList.add('flash');
    return true;
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = decodeURIComponent(a.getAttribute('href').slice(1));
    if (id && go(id, true)) {
      e.preventDefault();
      history.pushState(null, '', '#' + id);
    }
  });

  phone.addEventListener('change', function () {
    toc.querySelector('details').open = !phone.matches;
  });

  window.addEventListener('popstate', function () {
    if (!go(decodeURIComponent(location.hash.slice(1)), false)) show(0);
  });

  if (!(location.hash && go(decodeURIComponent(location.hash.slice(1)), false))) show(0);
})();
