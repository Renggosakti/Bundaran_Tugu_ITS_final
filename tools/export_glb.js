// usage: node export_glb.js <dir proyek> <folder keluaran>  -> aset_semua.glb + satu .glb per aset (skala meter asli)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2], out = process.argv[3]; fs.mkdirSync(out, { recursive: true });
const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end() } else { r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); r.end(d) } }) }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto(`http://localhost:${srv.address().port}/index.html`); await p.waitForTimeout(4000);
  await p.addScriptTag({ content: fs.readFileSync(path.join(__dirname, '../exp_bundle.js'), 'utf8') });
  const names = await p.evaluate(() => Object.keys(ASET));
  const label = { oak: 'pohon_oak', maple: 'autumn_maple', smaple: 'sugar_maple', oakl: 'low_poly_oak', palem: 'date_palm', pwa: 'palem_kipas', pry: 'palem_royal', pco: 'palem_kelapa', hyd: 'hydrangea', fbush: 'bush_bunga', lampu: 'lampu_jalan', tiang: 'tiang_listrik', sains: 'gedung_fkk', pos: 'pos_jaga' };
  const save = async (key, file) => {
    const n = await p.evaluate(async ({ key }) => {
      const T = THREE, root = new T.Group(); let xx = 0;
      const keys = key === '*' ? Object.keys(ASET) : [key];
      for (const k of keys) { const g = ASET[k](); g.name = k; const bb = new T.Box3().setFromObject(g); if (key === '*') { g.position.x = xx - bb.min.x; xx += bb.max.x - bb.min.x + 5 } root.add(g) }
      if (key === '*') { const pl = new T.Mesh(new T.PlaneGeometry(xx + 20, 60), new T.MeshStandardMaterial({ color: 0x7a9a5a, roughness: 1 })); pl.name = 'Tanah_seadanya'; pl.rotation.x = -Math.PI / 2; pl.position.set(xx / 2 - 5, -.02, 8); root.add(pl) }
      const ex = new GLTFExporter(); const buf = await new Promise((res, rej) => ex.parse(root, res, rej, { binary: true, maxTextureSize: 1024 }));
      const u = new Uint8Array(buf), parts = []; for (let i = 0; i < u.length; i += 0x8000) parts.push(String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)));
      window.__g = parts; return parts.length;
    }, { key });
    const fd = fs.openSync(path.join(out, file), 'w');
    for (let i = 0; i < n; i += 40) fs.writeSync(fd, Buffer.from(await p.evaluate(({ a, c }) => window.__g.slice(a, c).join(''), { a: i, c: Math.min(n, i + 40) }), 'binary'));
    fs.closeSync(fd); console.log(file);
  };
  if(!process.env.ONLY)await save('*','aset_semua.glb');
  for (const k of names) if(!process.env.ONLY||process.env.ONLY.split(',').includes(k)) await save(k, (label[k] || k) + '.glb');
  await b.close(); srv.close();
});
