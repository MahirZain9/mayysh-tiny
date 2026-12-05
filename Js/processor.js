/**
 * MAYYSH TINY - image processing core.
 * Pure helpers (fit math, validation, filename) are testable in Node.
 * Canvas helpers run only in the browser.
 */
(function (root) {
  'use strict';

  var CONFIG = (root.MayyshTiny && root.MayyshTiny.config) ||
    (typeof require !== 'undefined' ? require('./config.js') : null);

  /** Largest size that fits (w x h) inside box x box, keeping aspect ratio. Never upscales distortion; may upscale uniformly. */
  function computeFit(srcW, srcH, box) {
    box = box || CONFIG.canvasSize;
    if (!(srcW > 0) || !(srcH > 0)) throw new Error('Invalid image dimensions.');
    var scale = Math.min(box / srcW, box / srcH);
    var w = Math.max(1, Math.min(box, Math.round(srcW * scale)));
    var h = Math.max(1, Math.min(box, Math.round(srcH * scale)));
    return { width: w, height: h, x: Math.round((box - w) / 2), y: Math.round((box - h) / 2), scale: scale };
  }

  function getExtension(name) {
    var m = /\.([^.]+)$/.exec(name || '');
    return m ? m[1].toLowerCase() : '';
  }

  /** Returns { ok: true } or { ok: false, message }. */
  function validateFile(file) {
    if (!file) return { ok: false, message: 'No file selected.' };
    var typeOk = CONFIG.acceptedTypes.indexOf(file.type) !== -1;
    var extOk = CONFIG.acceptedExtensions.indexOf(getExtension(file.name)) !== -1;
    if (!typeOk && !(file.type === '' && extOk)) {
      return { ok: false, message: 'Unsupported file type. Please upload a JPG, PNG or WebP image.' };
    }
    if (file.size === 0) return { ok: false, message: 'This file is empty.' };
    if (file.size > CONFIG.maxFileSizeBytes) {
      return { ok: false, message: 'File is too large (' + formatBytes(file.size) + '). Maximum size is ' +
        formatBytes(CONFIG.maxFileSizeBytes) + '.' };
    }
    return { ok: true };
  }

  /** "My Photo.PNG" -> "My Photo-500x500.jpg" */
  function buildOutputName(originalName) {
    var base = (originalName || 'image').replace(/\.[^.]*$/, '').replace(/[\\/:*?"<>|]+/g, '_').trim();
    return (base || 'image') + CONFIG.outputSuffix + '.jpg';
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1024 / 1024).toFixed(2) + ' MB';
  }

  /* ---------------- Browser-only helpers ---------------- */

  /** Decode a File into a drawable bitmap-like source. Returns { source, width, height, release }. */
  function decodeImage(file) {
    if (typeof createImageBitmap === 'function') {
      return createImageBitmap(file).then(function (bmp) {
        return { source: bmp, width: bmp.width, height: bmp.height, release: function () { bmp.close && bmp.close(); } };
      }).catch(function () { return decodeWithImgElement(file); });
    }
    return decodeWithImgElement(file);
  }

  function decodeWithImgElement(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        resolve({ source: img, width: img.naturalWidth, height: img.naturalHeight, release: function () {} });
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('This image could not be read. The file may be corrupted.'));
      };
      img.src = url;
    });
  }

  /** Draw decoded image onto a white 500x500 canvas using "contain" fitting. */
  function renderToCanvas(decoded) {
    var size = CONFIG.canvasSize;
    var canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = CONFIG.background;
    ctx.fillRect(0, 0, size, size);          // white first, so transparency becomes white
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    var fit = computeFit(decoded.width, decoded.height, size);
    ctx.drawImage(decoded.source, 0, 0, decoded.width, decoded.height, fit.x, fit.y, fit.width, fit.height);
    return canvas;
  }

  /** Encode canvas to a JPEG Blob at quality percent. */
  function encodeJpeg(canvas, qualityPercent) {
    var q = Math.min(CONFIG.maxQuality, Math.max(CONFIG.minQuality, qualityPercent)) / 100;
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (!blob || blob.type !== CONFIG.outputMime) reject(new Error('Your browser could not create a JPG image.'));
        else resolve(blob);
      }, CONFIG.outputMime, q);
    });
  }

  var api = {
    computeFit: computeFit, validateFile: validateFile, buildOutputName: buildOutputName,
    formatBytes: formatBytes, getExtension: getExtension,
    decodeImage: decodeImage, renderToCanvas: renderToCanvas, encodeJpeg: encodeJpeg
  };

  var ns = (root.MayyshTiny = root.MayyshTiny || {});
  ns.processor = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
