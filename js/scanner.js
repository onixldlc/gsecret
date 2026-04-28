/**
 * Wrappers around html5-qrcode for image-file scanning and live camera scanning.
 *
 * Depends on the global `Html5Qrcode` from https://unpkg.com/html5-qrcode.
 */

let fileScanner = null;
let cameraScanner = null;

function scanImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('No file provided'));
    if (!fileScanner) {
      fileScanner = new Html5Qrcode('reader-file', { verbose: false });
    }
    fileScanner.scanFile(file, false)
      .then(resolve)
      .catch(() => reject(new Error('No QR code found in image.')));
  });
}

function startCameraScan({ onResult, onError }) {
  document.getElementById('reader').style.display = 'block';
  document.getElementById('startBtn').style.display = 'none';
  document.getElementById('stopBtn').style.display = 'inline-block';

  cameraScanner = new Html5Qrcode('reader');

  Html5Qrcode.getCameras()
    .then(devices => {
      if (!devices || devices.length === 0) {
        onError('No camera found.');
        stopCameraScan();
        return;
      }
      const back = devices.find(d => /back|rear|environment/i.test(d.label));
      const camId = back ? back.id : devices[0].id;

      cameraScanner.start(
        camId,
        { fps: 10, qrbox: { width: 250, height: 250 } },
        decodedText => {
          stopCameraScan();
          onResult(decodedText);
        },
        () => { /* per-frame scan errors are noisy — ignore */ }
      ).catch(err => {
        onError('Camera start failed: ' + err);
        stopCameraScan();
      });
    })
    .catch(() => {
      onError('Camera access denied or unavailable.');
      stopCameraScan();
    });
}

function stopCameraScan() {
  if (cameraScanner) {
    const s = cameraScanner;
    cameraScanner = null;
    s.stop().catch(() => {}).finally(() => {
      try { s.clear(); } catch (e) { /* ignore */ }
    });
  }
  document.getElementById('reader').style.display = 'none';
  document.getElementById('startBtn').style.display = 'inline-block';
  document.getElementById('stopBtn').style.display = 'none';
}

window.Scanner = { scanImageFile, startCameraScan, stopCameraScan };