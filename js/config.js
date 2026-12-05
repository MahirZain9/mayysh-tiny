/**
 * MAYYSH TINY - central configuration.
 * Future features (presets, multiple sizes, plans) should read their settings from here
 * instead of hardcoding values elsewhere.
 */
(function (root) {
  'use strict';

  var CONFIG = {
    canvasSize: 500,                 // output is canvasSize x canvasSize px
    background: '#ffffff',           // fill for empty space / transparency
    outputMime: 'image/jpeg',
    outputSuffix: '-500x500',        // original-filename-500x500.jpg
    defaultQuality: 80,              // percent
    minQuality: 10,
    maxQuality: 100,
    maxFileSizeBytes: 25 * 1024 * 1024,   // 25 MB upload limit
    maxSourcePixels: 50 * 1000 * 1000,    // protects mobile browsers from running out of memory
    acceptedTypes: ['image/jpeg', 'image/png', 'image/webp'],
    acceptedExtensions: ['jpg', 'jpeg', 'png', 'webp']
  };

  var ns = (root.MayyshTiny = root.MayyshTiny || {});
  ns.config = CONFIG;
  if (typeof module !== 'undefined' && module.exports) module.exports = CONFIG;
})(typeof window !== 'undefined' ? window : globalThis);
