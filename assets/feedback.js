/**
 * Widget de feedback in-app pour le projet Immo.
 * Place un bouton flottant en bas à droite de toutes les pages.
 * Au clic, ouvre un modal de saisie qui pré-remplit un nouveau ticket
 * sur https://github.com/mefapt/immo-design-preview/issues/new.
 *
 * L'utilisateur valide le ticket sur GitHub (un clic supplémentaire),
 * ce qui évite d'avoir à stocker un token côté client.
 */
(function () {
  'use strict';

  if (window.__immoFeedbackLoaded) return;
  window.__immoFeedbackLoaded = true;

  const REPO = 'mefapt/immo-design-preview';

  const TYPES = {
    bug:      { emoji: '🐛', label: 'Bug',         badge: 'BUG',    color: '#ef4444', ghLabels: 'bug,from-widget' },
    feature:  { emoji: '✨', label: 'Amélioration', badge: 'AMÉLIO', color: '#3b82f6', ghLabels: 'enhancement,from-widget' },
    idea:     { emoji: '💡', label: 'Idée',        badge: 'IDÉE',   color: '#f59e0b', ghLabels: 'idea,from-widget' },
  };

  // ---- CSS injecté ----------------------------------------------------------
  const css = `
    #fb-fab {
      position: fixed; right: 20px; bottom: 20px; z-index: 9998;
      width: 52px; height: 52px; border-radius: 50%; border: 0;
      background: #059669; color: white; font-size: 22px;
      box-shadow: 0 6px 20px -6px rgba(5,150,105,0.5), 0 0 0 1px rgba(5,150,105,0.2);
      cursor: pointer; transition: transform 0.15s, box-shadow 0.15s;
      display: flex; align-items: center; justify-content: center;
      font-family: 'Inter', system-ui, sans-serif;
    }
    #fb-fab:hover { transform: translateY(-2px); box-shadow: 0 10px 28px -6px rgba(5,150,105,0.6); }
    #fb-fab:focus-visible { outline: 3px solid #6ee7b7; outline-offset: 2px; }
    @media (max-width: 480px) {
      #fb-fab { right: 14px; bottom: 14px; width: 48px; height: 48px; font-size: 20px; }
    }

    #fb-overlay {
      position: fixed; inset: 0; z-index: 9999;
      background: rgba(24,24,27,0.55); backdrop-filter: blur(2px);
      display: none; align-items: flex-end; justify-content: center;
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
    }
    #fb-overlay.open { display: flex; }
    @media (min-width: 640px) { #fb-overlay { align-items: center; } }

    #fb-card {
      width: 100%; max-width: 480px; max-height: 90vh; overflow-y: auto;
      background: white; border-radius: 16px 16px 0 0;
      box-shadow: 0 20px 50px -10px rgba(0,0,0,0.4);
      display: flex; flex-direction: column;
      animation: fbSlideUp 0.18s ease-out;
    }
    @media (min-width: 640px) { #fb-card { border-radius: 16px; } }
    @keyframes fbSlideUp { from { transform: translateY(20px); opacity: 0 } to { transform: none; opacity: 1 } }

    #fb-header {
      padding: 16px 20px; border-bottom: 1px solid #e4e4e7;
      display: flex; align-items: center; justify-content: space-between;
    }
    #fb-header h3 { margin: 0; font-size: 16px; font-weight: 600; color: #18181b; }
    #fb-header p { margin: 2px 0 0; font-size: 12px; color: #71717a; }
    #fb-close {
      background: none; border: 0; cursor: pointer; padding: 6px;
      border-radius: 8px; color: #71717a; font-size: 22px; line-height: 1;
    }
    #fb-close:hover { background: #f4f4f5; color: #18181b; }

    #fb-body { padding: 16px 20px; display: flex; flex-direction: column; gap: 12px; }
    #fb-body label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; font-weight: 500; color: #71717a; display: block; margin-bottom: 4px; }

    #fb-types { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
    .fb-type {
      padding: 10px 6px; border: 1px solid #e4e4e7; background: white;
      border-radius: 8px; cursor: pointer; font-size: 12px; font-weight: 500;
      color: #52525b; display: flex; flex-direction: column; align-items: center; gap: 4px;
      transition: all 0.15s; font-family: inherit;
    }
    .fb-type:hover { background: #fafafa; }
    .fb-type[data-active="true"] {
      border-color: #059669; background: #ecfdf5; color: #065f46;
      box-shadow: 0 0 0 1px #059669 inset;
    }
    .fb-type-emoji { font-size: 18px; }

    #fb-title-input, #fb-body-textarea {
      width: 100%; box-sizing: border-box;
      padding: 9px 12px; border: 1px solid #d4d4d8; border-radius: 8px;
      font-size: 14px; font-family: inherit; color: #18181b;
      background: white; transition: border-color 0.15s, box-shadow 0.15s;
    }
    #fb-title-input:focus, #fb-body-textarea:focus {
      outline: 0; border-color: #059669; box-shadow: 0 0 0 3px rgba(5,150,105,0.15);
    }
    #fb-body-textarea { min-height: 90px; resize: vertical; line-height: 1.4; }

    #fb-meta {
      font-size: 11px; color: #71717a; background: #f4f4f5;
      padding: 8px 10px; border-radius: 6px; word-break: break-all;
    }
    #fb-meta strong { color: #52525b; font-weight: 500; }

    #fb-footer {
      padding: 12px 20px 16px; border-top: 1px solid #f4f4f5;
      display: flex; gap: 8px; justify-content: flex-end;
    }
    .fb-btn {
      padding: 9px 14px; border-radius: 8px; font-size: 13px;
      font-weight: 600; cursor: pointer; font-family: inherit; border: 0;
      transition: background 0.15s;
    }
    .fb-btn-primary { background: #059669; color: white; }
    .fb-btn-primary:hover:not([disabled]) { background: #047857; }
    .fb-btn-primary[disabled] { background: #a1a1aa; cursor: not-allowed; }
    .fb-btn-ghost { background: transparent; color: #52525b; }
    .fb-btn-ghost:hover { background: #f4f4f5; color: #18181b; }
  `;

  const styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  // ---- HTML injecté --------------------------------------------------------
  const fab = document.createElement('button');
  fab.id = 'fb-fab';
  fab.setAttribute('aria-label', 'Donner un retour sur cette page');
  fab.title = 'Donner un retour';
  fab.textContent = '💬';
  document.body.appendChild(fab);

  const overlay = document.createElement('div');
  overlay.id = 'fb-overlay';
  overlay.innerHTML = `
    <div id="fb-card" role="dialog" aria-modal="true" aria-labelledby="fb-h">
      <div id="fb-header">
        <div>
          <h3 id="fb-h">Donner un retour</h3>
          <p>Bug, idée, suggestion sur cette page</p>
        </div>
        <button id="fb-close" aria-label="Fermer">×</button>
      </div>

      <div id="fb-body">
        <div>
          <label>Type</label>
          <div id="fb-types" role="radiogroup">
            <button class="fb-type" data-type="bug"     data-active="true"  type="button"><span class="fb-type-emoji">🐛</span>Bug</button>
            <button class="fb-type" data-type="feature" data-active="false" type="button"><span class="fb-type-emoji">✨</span>Amélio</button>
            <button class="fb-type" data-type="idea"    data-active="false" type="button"><span class="fb-type-emoji">💡</span>Idée</button>
          </div>
        </div>

        <div>
          <label for="fb-title-input">Titre <span style="color:#ef4444">*</span></label>
          <input id="fb-title-input" type="text" maxlength="80" placeholder="Bouton de statut illisible sur fond bleu" />
        </div>

        <div>
          <label for="fb-body-textarea">Détail (optionnel)</label>
          <textarea id="fb-body-textarea" placeholder="Ce que tu attendais, ce qui s'est passé, comment reproduire si bug…"></textarea>
        </div>

        <div id="fb-meta"></div>
      </div>

      <div id="fb-footer">
        <button class="fb-btn fb-btn-ghost" id="fb-cancel" type="button">Annuler</button>
        <button class="fb-btn fb-btn-primary" id="fb-submit" type="button" disabled>Créer le ticket →</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  const titleInput = overlay.querySelector('#fb-title-input');
  const bodyArea   = overlay.querySelector('#fb-body-textarea');
  const submitBtn  = overlay.querySelector('#fb-submit');
  const cancelBtn  = overlay.querySelector('#fb-cancel');
  const closeBtn   = overlay.querySelector('#fb-close');
  const typeBtns   = overlay.querySelectorAll('.fb-type');
  const metaEl     = overlay.querySelector('#fb-meta');

  let currentType = 'bug';

  function refreshMeta() {
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    metaEl.innerHTML =
      `<div><strong>Page</strong> : <code>${path}</code></div>` +
      `<div><strong>Écran</strong> : ${window.innerWidth}×${window.innerHeight}</div>`;
  }

  function open() {
    refreshMeta();
    overlay.classList.add('open');
    setTimeout(() => titleInput.focus(), 50);
    document.body.style.overflow = 'hidden';
  }
  function close() {
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  }
  function pickType(t) {
    currentType = t;
    typeBtns.forEach(b => b.setAttribute('data-active', b.dataset.type === t));
  }
  function refreshSubmit() {
    submitBtn.disabled = !titleInput.value.trim();
  }
  function submit() {
    const title = titleInput.value.trim();
    if (!title) return;
    const t = TYPES[currentType];
    const body = bodyArea.value.trim();
    const path = window.location.pathname || '/';
    const url  = window.location.href;
    const screen = `${window.innerWidth}×${window.innerHeight}`;
    const ua = navigator.userAgent;

    const issueTitle = `[${t.badge}] ${title}`;
    const issueBody = [
      `> ${t.emoji} ${t.label}`,
      ``,
      body || `_(pas de description)_`,
      ``,
      `---`,
      ``,
      `**Page** : \`${path}\``,
      `**URL** : ${url}`,
      `**Écran** : ${screen}`,
      `**Date** : ${new Date().toISOString()}`,
      ``,
      `<details><summary>Navigateur</summary>`,
      ``,
      `\`\`\``,
      ua,
      `\`\`\``,
      `</details>`,
    ].join('\n');

    const ghUrl =
      `https://github.com/${REPO}/issues/new?` +
      `labels=${encodeURIComponent(t.ghLabels)}` +
      `&title=${encodeURIComponent(issueTitle)}` +
      `&body=${encodeURIComponent(issueBody)}`;

    window.open(ghUrl, '_blank', 'noopener');
    close();
    titleInput.value = '';
    bodyArea.value = '';
    pickType('bug');
    refreshSubmit();
  }

  // Events
  fab.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  cancelBtn.addEventListener('click', close);
  overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && overlay.classList.contains('open')) close(); });
  typeBtns.forEach(b => b.addEventListener('click', () => pickType(b.dataset.type)));
  titleInput.addEventListener('input', refreshSubmit);
  submitBtn.addEventListener('click', submit);
  titleInput.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit(); });
  bodyArea.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit(); });
})();
