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

// Карта 2: шоссе № 66 (гл. 12). Пунктир по точкам маршрута, подписи сверху/снизу через одну.
{
  const R = D.maps.find(m => m.id === 'r66');
  if (R) {
    const W2 = 900, H2 = 460;
    const fr = { type: 'Feature', geometry: { type: 'MultiPoint', coordinates: [[-120.4, 37.6], [-92.6, 37.6], [-120.4, 32.4], [-92.6, 32.4]] } };
    const pr = geoAlbers().rotate([107, 0]).fitExtent([[10, 10], [W2 - 10, H2 - 10]], fr); pr.clipExtent([[0, 0], [W2, H2]]);
    const pa = geoPath(pr);
    let s = `<rect class="map-sea" width="${W2}" height="${H2}"/>`;
    s += `<path class="map-land" d="${slim(pa(states))}"/>`;
    s += `<path class="map-border" d="${slim(pa(mesh(us, us.objects.states, (a, c) => a !== c)))}"/>`;
    [['АРКАНЗАС', -93.0, 36.2], ['ОКЛАХОМА', -97.0, 36.4], ['ТЕХАС', -100.2, 33.0], ['НЬЮ-МЕКСИКО', -106.0, 33.0], ['АРИЗОНА', -111.7, 33.0], ['КАЛИФОРНИЯ', -116.6, 33.0], ['НЕВАДА', -116.3, 37.4]].forEach(([t, lo, la, a]) => {
      const [x, y] = pr([lo, la]); s += `<text class="map-range" x="${r1(x)}" y="${r1(y)}" text-anchor="${a || 'middle'}">${t}</text>`; });
    const pts = R.points.map(p => pr(p.ll));
    s += `<path class="map-route" d="M${pts.map(([x, y]) => r1(x) + ',' + r1(y)).join('L')}"/>`;
    R.points.forEach((p, i) => { const [x, y] = pts[i]; s += pin(x, y, p.n) + label(x, y, p.name, p.lab, 'map-name'); });
    const svg2 = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W2} ${H2}" role="img" aria-label="${esc(R.title)}">${s}</svg>\n`;
    fs.writeFileSync(new URL('img/map-66.svg', ROOT), svg2); console.log('map-66.svg', (svg2.length / 1024).toFixed(1) + ' KB');
  }
}

// Карта 3: Калифорния (гл. 18–30). Пунктир — путь Джоудов; точки без маршрута (route:false) только пины.
{
  const C = D.maps.find(m => m.id === 'ca');
  if (C) {
    const W3 = 900, H3 = 470;
    const fr = { type: 'Feature', geometry: { type: 'MultiPoint', coordinates: [[-120.1, 36.6], [-114.1, 36.6], [-120.1, 34.45], [-114.1, 34.45]] } };
    const pr = geoAlbers().rotate([117.5, 0]).fitExtent([[10, 10], [W3 - 10, H3 - 10]], fr); pr.clipExtent([[0, 0], [W3, H3]]);
    const pa = geoPath(pr);
    let s = `<rect class="map-sea" width="${W3}" height="${H3}"/>`;
    s += `<path class="map-land" d="${slim(pa(states))}"/>`;
    const CA = states.features.find(f => f.id === '06');
    s += `<path class="map-land map-hl" d="${slim(pa(CA))}" style="fill:var(--surface);stroke:var(--ink);stroke-width:1.6"/>`;
    s += `<path class="map-border" d="${slim(pa(mesh(us, us.objects.states, (a, c) => a !== c)))}"/>`;
    [['КАЛИФОРНИЯ', -117.9, 36.0], ['НЕВАДА', -115.4, 36.3], ['АРИЗОНА', -114.35, 34.65], ['ПУСТЫНЯ МОХАВЕ', -116.2, 35.4], ['ДОЛИНА САН-ХОАКИН', -119.0, 36.5]].forEach(([t, lo, la]) => {
      const [x, y] = pr([lo, la]); s += `<text class="map-range" x="${r1(x)}" y="${r1(y)}" text-anchor="middle">${t}</text>`; });
    const rp = C.points.filter(p => p.route !== false).map(p => pr(p.ll));
    s += `<path class="map-route" d="M${rp.map(([x, y]) => r1(x) + ',' + r1(y)).join('L')}"/>`;
    C.points.forEach(p => { const [x, y] = pr(p.ll); s += pin(x, y, p.n) + label(x, y, p.name, p.lab, 'map-name'); });
    const svg3 = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W3} ${H3}" role="img" aria-label="${esc(C.title)}">${s}</svg>\n`;
    fs.writeFileSync(new URL('img/map-ca.svg', ROOT), svg3); console.log('map-ca.svg', (svg3.length / 1024).toFixed(1) + ' KB');
  }
}
