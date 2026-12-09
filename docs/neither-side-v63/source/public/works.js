'use strict';
const works = [
  {room:'Neither Side', faces:[['the last free commodity','red'],['Letter to Father Time / Repentance','time']], medium:'One-of-one mixed media on paper'},
  {room:'Neither Side', faces:[['Two Flowers / Mirrored Forms','flowers'],['Possession','possession-signed']], film:'flowers-possession', medium:'Acrylic and modeling paste · Two faces of one original'},
  {room:'Neither Side', faces:[['Don’t Care','dont'],['Faces and Places','faces']], medium:'Two faces of one mixed-media original on paper'},
  {room:'Works on paper', faces:[['Human Condition','human'],['Nothing Is Good','nothing']], film:'human-nothing', medium:'Two faces of one original · mixed media and handwritten text on paper'},
  {room:'Works on paper', faces:[['Morality','morality'],['Yhprum’s Law','yhprum']], film:'morality-yhprum', medium:'Mixed media and handwritten text on paper'},
];
const describeMedium = work => work.medium + ' · Canson Mixed Media paper, medium grain, 98 lb, 22 × 30 in';
const signedArtFrames = Object.freeze({
  flowers:'art/flowers-signed-crop.svg',
  'possession-signed':'art/possession-signed-close.svg',
});
