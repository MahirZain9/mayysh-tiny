
/**
 * MAYYSH TINY - UI controller.
 * Photo selection + image processing diagnostics.
 */
(function () {
  'use strict';

  var P = window.MayyshTiny && window.MayyshTiny.processor;
  var CONFIG = window.MayyshTiny && window.MayyshTiny.config;

  function $(id) {
    return document.getElementById(id);
  }

  var els = {
    dropzone: $('dropzone'),
    fileInput: $('file-input'),
    browseBtn: $('browse-btn'),
    error: $('error'),
    workspace: $('workspace'),
    origImg: $('orig-img'),
    origMeta: $('orig-meta'),
    outImg: $('out-img'),
    outMeta: $('out-meta'),
    outSaving: $('out-saving'),
    quality: $('quality'),
    qualityValue: $('quality-value'),
    download: $('download-btn'),
    reset: $('reset-btn'),
    status: $('status')
  };

  var state = {
    file: null,
    decoded: null,
    canvas: null,
    origUrl: null,
    outUrl: null,
    outBlob: null,
    outName: '',
    runId: 0
  };

  function showError(msg) {
    els.error.textContent = msg;
    els.error.hidden = false;
  }

  function clearError() {
    els.error.hidden = true;
    els.error.textContent = '';
  }

  function revokeUrls() {
    if (state.origUrl) {
      URL.revokeObjectURL(state.origUrl);
      state.origUrl = null;
    }

    if (state.outUrl) {
      URL.revokeObjectURL(state.outUrl);
      state.outUrl = null;
    }
  }

  function clearState() {
    state.runId++;

    revokeUrls();

    if (state.decoded) {
      state.decoded.release();
    }

    state.file = null;
    state.decoded = null;
    state.canvas = null;
    state.outBlob = null;

    els.origImg.removeAttribute('src');
    els.outImg.removeAttribute('src');
  }

  function setBusy(busy) {
    els.download.disabled = busy || !state.outBlob;
    els.quality.disabled = busy;

    els.workspace.setAttribute(
      'aria-busy',
      busy ? 'true' : 'false'
    );
  }

  function resetUI() {
    clearState();

    els.workspace.hidden = true;
    els.dropzone.hidden = false;
    els.fileInput.value = '';
    els.status.textContent = '';
    els.download.disabled = true;
  }

  function reset() {
    clearError();
    resetUI();
  }

  function handleFile(file) {
    clearError();

    if (!file) {
      showError('No photo was selected. Please try again.');
      return;
    }

    // Confirm that the browser has passed the photo to JavaScript.
    els.status.textContent = 'Photo selected. Checking file…';

    if (!P || !CONFIG) {
      showError(
        'Image processor or configuration failed to load. ' +
        'Please check the JavaScript files on Vercel.'
      );
      return;
    }

    try {
      var v = P.validateFile(file);

      if (!v.ok) {
        showError(v.message);
        return;
      }

      clearState();

      state.file = file;
      state.outName = P.buildOutputName(file.name);

      var run = state.runId;

      els.workspace.hidden = false;
      els.dropzone.hidden = true;

      els.status.textContent = 'Processing image…';
      els.outMeta.textContent = 'Processing…';
      els.outSaving.textContent = '';

      setBusy(true);

      state.origUrl = URL.createObjectURL(file);
      els.origImg.src = state.origUrl;

      P.decodeImage(file)
        .then(function (decoded) {
          if (run !== state.runId) {
            decoded.release();
            return;
          }

          if (
            decoded.width * decoded.height >
            CONFIG.maxSourcePixels
          ) {
            decoded.release();

            throw new Error(
              'This image is too large to process on this device (' +
              decoded.width +
              ' × ' +
              decoded.height +
              ' px).'
            );
          }

          state.decoded = decoded;

          els.origMeta.textContent =
            decoded.width +
            ' × ' +
            decoded.height +
            ' px · ' +
            P.formatBytes(file.size) +
            ' · ' +
            (file.type || P.getExtension(file.name).toUpperCase());

          state.canvas = P.renderToCanvas(decoded);

          els.status.textContent = 'Image resized. Creating JPG…';

          return encode();
        })
        .catch(function (err) {
          if (run !== state.runId) {
            return;
          }

          resetUI();

          showError(
            'Image processing failed: ' +
            (err && err.message ? err.message : String(err))
          );

          console.error('MAYYSH TINY processing error:', err);
        });

    } catch (err) {
      resetUI();

      showError(
        'Could not start processing: ' +
        (err && err.message ? err.message : String(err))
      );

      console.error('MAYYSH TINY startup error:', err);
    }
  }

  function encode() {
    var run = state.runId;
    var q = parseInt(els.quality.value, 10);

    setBusy(true);

    return P.encodeJpeg(state.canvas, q)
      .then(function (blob) {
        if (run !== state.runId) {
          return;
        }

        if (state.outUrl) {
          URL.revokeObjectURL(state.outUrl);
        }

        state.outBlob = blob;
        state.outUrl = URL.createObjectURL(blob);

        els.outImg.src = state.outUrl;

        els.outMeta.textContent =
          CONFIG.canvasSize +
          ' × ' +
          CONFIG.canvasSize +
          ' px · ' +
          P.formatBytes(blob.size) +
          ' · JPG · quality ' +
          q +
          '%';

        var pct = Math.round(
          (1 - blob.size / state.file.size) * 100
        );

        els.outSaving.textContent =
          pct > 0
            ? pct + '% smaller than the original'
            : 'Larger than the original — try a lower quality.';

        els.status.textContent =
          'Done. Your ' +
          CONFIG.canvasSize +
          ' × ' +
          CONFIG.canvasSize +
          ' JPG is ready.';

        setBusy(false);
      })
      .catch(function (err) {
        if (run !== state.runId) {
          return;
        }

        showError(
          'JPG creation failed: ' +
          (err && err.message ? err.message : String(err))
        );

        setBusy(false);

        console.error('MAYYSH TINY JPG error:', err);
      });
  }

  function download() {
    if (!state.outBlob) {
      return;
    }

    var a = document.createElement('a');

    a.href = state.outUrl;
    a.download = state.outName;

    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  /* ---- File picker ---- */

  // Native label-to-input connection opens the picker.
  // This handler runs after a photo is selected.

  els.fileInput.addEventListener('change', function () {
    var file = els.fileInput.files[0];

    if (!file) {
      showError('No photo was selected. Please try again.');
      return;
    }

    handleFile(file);
  });

  // Keyboard support for Select image.
  els.browseBtn.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      els.fileInput.click();
    }
  });

  // Prevent the dropzone click handler from opening the picker twice.
  els.browseBtn.addEventListener('click', function (e) {
    e.stopPropagation();
  });

  els.dropzone.addEventListener('click', function (e) {
    if (e.target === els.dropzone) {
      els.fileInput.click();
    }
  });

  els.dropzone.addEventListener('keydown', function (e) {
    if (
      e.target === els.dropzone &&
      (e.key === 'Enter' || e.key === ' ')
    ) {
      e.preventDefault();
      els.fileInput.click();
    }
  });

  /* ---- Drag and drop ---- */

  ['dragenter', 'dragover'].forEach(function (ev) {
    els.dropzone.addEventListener(ev, function (e) {
      e.preventDefault();
      els.dropzone.classList.add('is-drag');
    });
  });

  ['dragleave', 'drop'].forEach(function (ev) {
    els.dropzone.addEventListener(ev, function (e) {
      e.preventDefault();
      els.dropzone.classList.remove('is-drag');
    });
  });

  els.dropzone.addEventListener('drop', function (e) {
    var f =
      e.dataTransfer &&
      e.dataTransfer.files &&
      e.dataTransfer.files[0];

    if (f) {
      handleFile(f);
    }
  });

  ['dragover', 'drop'].forEach(function (ev) {
    window.addEventListener(ev, function (e) {
      e.preventDefault();
    });
  });

  /* ---- Quality control ---- */

  els.quality.addEventListener('input', function () {
    els.qualityValue.textContent =
      els.quality.value + '%';
  });

  var debounce;

  els.quality.addEventListener('input', function () {
    if (!state.canvas) {
      return;
    }

    clearTimeout(debounce);

    debounce = setTimeout(encode, 120);
  });

  /* ---- Buttons ---- */

  els.download.addEventListener('click', download);
  els.reset.addEventListener('click', reset);

  window.addEventListener('pagehide', clearState);

  /* ---- Initialise controls ---- */

  if (!P || !CONFIG) {
    showError(
      'MAYYSH TINY could not load its image processing files. ' +
      'Please check js/config.js and js/processor.js.'
    );
    return;
  }

  els.quality.min = CONFIG.minQuality;
  els.quality.max = CONFIG.maxQuality;
  els.quality.value = CONFIG.defaultQuality;

  els.qualityValue.textContent =
    CONFIG.defaultQuality + '%';

})();
