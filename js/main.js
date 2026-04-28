/**
 * Main entry point — wires up DOM events to the decoder, scanner, and UI.
 */

document.addEventListener('DOMContentLoaded', () => {
  // ── Decode pipeline ────────────────────────────────────
  function decodeAndRender(url) {
    try {
      const accounts = MigrationDecoder.decodeMigrationUrl(url);
      UI.renderAccounts(accounts);
    } catch (e) {
      UI.showError(e.message);
    }
  }

  function processQrText(text) {
    if (!text.startsWith('otpauth-migration://')) {
      UI.showError("QR found but it's not a Google Authenticator export QR.");
      return;
    }
    decodeAndRender(text);
  }

  // ── URL paste ──────────────────────────────────────────
  document.getElementById('extractBtn').addEventListener('click', () => {
    const url = document.getElementById('urlInput').value;
    decodeAndRender(url);
  });

  // ── File upload ────────────────────────────────────────
  const fileInput = document.getElementById('fileInput');
  fileInput.addEventListener('change', e => {
    if (e.target.files[0]) handleFile(e.target.files[0]);
  });

  function handleFile(file) {
    Scanner.scanImageFile(file)
      .then(processQrText)
      .catch(err => UI.showError(err.message));
  }

  // ── Dropzone (click + drag & drop) ─────────────────────
  const dz = document.getElementById('dropzone');
  dz.addEventListener('click', () => fileInput.click());
  dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('dragover'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
  dz.addEventListener('drop', e => {
    e.preventDefault();
    dz.classList.remove('dragover');
    if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
  });

  // ── Clipboard paste (Ctrl+V anywhere) ──────────────────
  document.addEventListener('paste', e => {
    const item = [...e.clipboardData.items].find(i => i.type.startsWith('image/'));
    if (item) handleFile(item.getAsFile());
  });

  // ── Camera ─────────────────────────────────────────────
  document.getElementById('startBtn').addEventListener('click', () => {
    Scanner.startCameraScan({
      onResult: processQrText,
      onError: UI.showError,
    });
  });

  document.getElementById('stopBtn').addEventListener('click', () => {
    Scanner.stopCameraScan();
  });
});