// Генератор карт: node build.mjs (из tools/maps). Читает ../../data.json → maps, пишет ../../img/map-*.svg.
// Границы: us-atlas (US Census — public domain). Стили задаются в style.css (.map-*).
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { geoAlbers, geoPath } from 'd3-geo';
import { feature, mesh } from 'topojson-client';
import { presimplify, simplify, quantile } from 'topojson-simplify';
const require = createRequire(import.meta.url);
const ROOT = new URL('../../', import.meta.url);
const D = JSON.parse(fs.readFileSync(new URL('data.json', ROOT)));
const r1 = n => Math.round(n * 10) / 10;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const slim = d => d.replace(/-?\d+\.\d+/g, m => String(r1(+m)));
const OFF = { br: [8, 30, 'start'], r: [24, 9, 'start'], l: [-24, 9, 'end'], t: [0, -28, 'middle'], b: [0, 44, 'middle'] };
const label = (x, y, text, pos, cls) => { const [dx, dy, a] = OFF[pos || 'r']; return `<text class="${cls}" x="${r1(x + dx)}" y="${r1(y + dy)}" text-anchor="${a}">${esc(text)}</text>`; };
const pin = (x, y, n) => `<g class="map-pin" data-n="${n}"><circle cx="${r1(x)}" cy="${r1(y)}" r="18"/><text x="${r1(x)}" y="${r1(y + 7)}" text-anchor="middle" font-size="20">${n}</text></g>`;

const M = D.maps.find(m => m.id === 'ok'); const W = 900, H = 520;
let us = require('us-atlas/states-10m.json');
us = simplify(presimplify(us), quantile(presimplify(us), 0.1));
const states = feature(us, us.objects.states);
const OK = states.features.find(f => f.id === '40');
// рамка: Оклахома в центре, видно Техас до залива
const frame = { type: 'Feature', geometry: { type: 'MultiPoint', coordinates: [[-103.1, 37.3], [-94.3, 37.3], [-103.1, 33.5], [-94.3, 33.5]] } };
const proj = geoAlbers().rotate([98, 0]).fitExtent([[10, 10], [W - 10, H - 10]], frame); proj.clipExtent([[0, 0], [W, H]]);
const path = geoPath(proj); const P = ll => proj(ll);
let b = `<rect class="map-sea" width="${W}" height="${H}"/>`;
b += `<path class="map-land" d="${slim(path(states))}"/>`;
b += `<path class="map-land map-hl" d="${slim(path(OK))}" style="fill:var(--surface);stroke:var(--ink);stroke-width:1.6"/>`;
b += `<path class="map-border" d="${slim(path(mesh(us, us.objects.states, (a, c) => a !== c)))}"/>`;
[['ОКЛАХОМА', -97.4, 36.6], ['ТЕХАС', -100.6, 34.1], ['КАНЗАС', -99.5, 37.2], ['АРКАНЗАС', -94.45, 34.0]].forEach(([t, lo, la]) => {
  const [x, y] = P([lo, la]); b += `<text class="map-range" x="${r1(x)}" y="${r1(y)}" text-anchor="middle">${t}</text>`; });
const [gx, gy] = P([-96.6, 33.65]); b += `<text class="map-water" x="${r1(gx)}" y="${r1(gy)}" text-anchor="middle">↑ тучи из Техаса и с залива (гл. 1)</text>`;
M.points.forEach(p => { const [x, y] = P(p.ll); b += pin(x, y, p.n) + label(x, y, p.name, p.lab, 'map-name'); });
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(M.title)}">${b}</svg>\n`;
fs.writeFileSync(new URL('img/map-ok.svg', ROOT), svg); console.log('map-ok.svg', (svg.length / 1024).toFixed(1) + ' KB');
