/**
 * UI rendering: results display, errors, copy-to-clipboard.
 */

function escapeHtml(s) {
  if (s == null) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderAccounts(accounts) {
  const el = document.getElementById('results');
  if (!accounts.length) {
    el.innerHTML = '<hr><p class="err">No accounts found.</p>';
    return;
  }

  el.innerHTML = '<hr>';
  accounts.forEach((acc, i) => {
    const secret = acc.secret || '(no secret)';
    const div = document.createElement('div');
    div.className = 'acc';
    div.innerHTML = `
      <div class="acc-name">${escapeHtml(acc.name) || '(unnamed)'}</div>
      <div class="acc-issuer">${escapeHtml(acc.issuer) || ''}</div>
      <div class="secret-row">
        <span class="secret-val" id="s${i}">${escapeHtml(secret)}</span>
        <button class="copy-btn" data-secret="${escapeHtml(secret)}">Copy</button>
      </div>
    `;
    el.appendChild(div);
  });

  // Attach copy handlers (avoids inline onclick + escaping issues)
  el.querySelectorAll('.copy-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.secret;
      navigator.clipboard.writeText(val).then(() => {
        btn.textContent = 'Copied!';
        setTimeout(() => { btn.textContent = 'Copy'; }, 2000);
      });
    });
  });
}

function showError(msg) {
  document.getElementById('results').innerHTML =
    `<hr><p class="err">${escapeHtml(msg)}</p>`;
}

window.UI = { renderAccounts, showError };