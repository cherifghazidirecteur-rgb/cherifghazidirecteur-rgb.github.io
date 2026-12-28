// Rendu des tissus : une seule passe graphique pour toutes les bandes.
const Tissu = (() => {
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 R;uniform float S,T,W,V;uniform int N;uniform float Y[13];uniform vec3 C[12];uniform float F[12];uniform vec4 M;uniform vec4 G;uniform vec3 P[3];uniform sampler2D X;
float ride(vec2 p){float r=0.;for(int k=0;k<3;k++){float t=P[k].z;if(t<2.4){float d=distance(p,P[k].xy);r+=sin(d*.07-t*8.5)*exp(-d*.0085)*exp(-t*2.2)*smoothstep(-20.,30.,t*620.-d);}}return r;}
float bord(float y,float i,float x,float r){return y+V*(11.*sin(x*.017+T*.7+i*2.1)+5.*sin(x*.041-T*.9+i))+r*7.;}
vec3 etoffe(vec2 p,float i,float y,float y2,vec3 c,float f,float r){
 float s=mod(i,2.)<.5?1.:-1.,q=p.y-y*.6,x=p.x;
 float a=x*.0165*s+q*.0125+(1.5+W*.33)*sin(q*.0105+T*.38+i*1.7)+.7*sin(x*.013-T*.42+i*2.)+T*.16*s+r*1.5;
 float b=x*.031-q*.009*s+.9*sin(q*.021-T*.31+i)+1.1*sin(x*.009+T*.27)+r;
 float u=cos(a),v=cos(b),n=u*.62+v*.38,h=max(n-.55,0.)*2.2,l=1.+M.y*(n-.35)*1.05-max(-.5-n,0.)*M.y*1.5;
 if(f>-.5){float L=R.x/S,H=L*1.25;vec2 t=vec2(x/L,.5+(p.y-(y+y2)*.5)/H)+vec2(u,v)*.012*min(1.,M.y*6.);t=1.-abs(1.-mod(abs(t),2.));t=clamp(t,.004,.996);
  float o=floor(mod(f,4.)),w=floor(f/4.);c=texture2D(X,vec2((o+t.x)/4.,(w+t.y)/3.)).rgb*.8;c*=mix(.72,1.,smoothstep(.1,.85,x/L));}
 vec3 z=c*l+h*h*M.x*vec3(1.,.87,.93)+c*max(-n-.35,0.)*M.z;
 z+=vec3(.028*v,0.,.032*u)*min(1.,M.y*6.);
 if(G.x>0.){float g=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);z*=1.+(g-.5)*G.x;}
 if(G.y>0.){vec2 g=gl_FragCoord.xy/S;z*=1.+G.y*(sin(g.x*2.1)*.5+sin(g.y*2.1)*.5);}
 return z;}
void main(){vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/S;float r=ride(p),fait=0.;vec3 col=vec3(0.);
 for(int i=0;i<12;i++){if(i>=N||fait>.995)break;float k=float(i),b=1e5;if(i+1<N)b=bord(Y[i+1],k+1.,p.x,r);
  float cv=min(clamp((b-p.y)*S+.5,0.,1.),1.-fait);
  if(cv>0.){vec3 c=etoffe(p,k,Y[i],Y[i+1],C[i],F[i],r);
   if(i>0){float d=max(p.y-bord(Y[i],k,p.x,r),0.);c*=1.-.44*exp(-d/19.);}
   c+=.34*smoothstep(2.6,.5,abs(b-p.y-1.5))*step(p.y,b);
   col+=c*cv;fait+=cv;}}
 gl_FragColor=vec4(col,1.);}`;
  const MAT = { soie: [.29, .15, 0, 0, 0], satin: [.5, .2, 0, 0, 0], velours: [0, .16, .5, .1, 0], lin: [.05, .07, 0, .03, .1], uni: [0, 0, 0, 0, 0] };
  let dc = 0, cv, gl, pr, U = {}, tex, atlas, ax, S = 1, W = 390, H = 844, n = 1, vent = 0, t = 40, der = 0, raf = 0, dort = false, lents = 0, actif = 0, idle = 0;
  let y = new Float32Array(13), vy = new Float32Array(13), but = new Float32Array(13), col = new Float32Array(36), cbut = new Float32Array(36), pho = new Float32Array(12).fill(-1), mat = MAT.soie, vit = 1, calme = false, ov = 1, ovb = 1;
  const P = [[0, 0, 9], [0, 0, 9], [0, 0, 9]]; let pi = 0, surPos = () => {};
  const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  function monte() {
    gl = cv.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: window.__garde || false });
    if (!gl) return false;
    pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const k of ['R', 'S', 'T', 'W', 'V', 'N', 'Y', 'C', 'F', 'M', 'G', 'P', 'X']) U[k] = gl.getUniformLocation(pr, k);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    if (atlas) envoieAtlas(); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([90, 20, 50])); return true;
  }
  const envoieAtlas = () => { if (!gl) return; gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, atlas); };
  function taille() { W = innerWidth; H = innerHeight; const w = Math.round(W * S), h = Math.round(H * S); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } if (gl) gl.viewport(0, 0, w, h); }
  function secours() { // sans carte graphique : aplats de couleur
    const g = cv.getContext('2d'); if (!g) return; g.setTransform(S, 0, 0, S, 0, 0);
    for (let i = 0; i < n; i++) { const c = [0, 1, 2].map(k => Math.round(col[i * 3 + k] * 255)); const gr = g.createLinearGradient(0, y[i], W, y[i + 1]); gr.addColorStop(0, `rgb(${c})`); gr.addColorStop(.5, `rgb(${c.map(v => Math.min(255, v * 1.12 + 10))})`); gr.addColorStop(1, `rgb(${c.map(v => v * .86)})`); g.fillStyle = gr; g.fillRect(0, y[i], W, H - y[i] + 1); }
  }
  function image(now) {
    raf = requestAnimationFrame(image); if (dort) return; const brut = der ? (now - der) / 1000 : .016;
    if (!actif && brut < .030) return; der = now; const dt = Math.min(brut, .034);
    let mv = 0; const pas = 2; for (let k = 0; k < pas; k++) for (let i = 0; i <= n; i++) { const d = dt / pas; vy[i] += ((but[i] - y[i]) * 210 - vy[i] * 25) * d; y[i] += vy[i] * d; mv = Math.max(mv, Math.abs(vy[i]) * .02 + Math.abs(but[i] - y[i])); }
    if (calme) for (let i = 0; i <= n; i++) { y[i] = but[i]; vy[i] = 0; }
    let cm = 0; for (let i = 0; i < n * 3; i++) { const d = cbut[i] - col[i]; col[i] += d * Math.min(1, dt * 7); cm += Math.abs(d); }
    ov += (ovb - ov) * Math.min(1, dt * 6); vent += (Math.min(1.5, mv * .012) - vent) * Math.min(1, dt * 3); if (!calme) t += dt * vit * (1 + vent * .5);
    let on = 0; for (const p of P) if (p[2] < 2.4) { p[2] += dt; on = 1; }
    if (mv > .3 || cm > .01 || on) { if (actif > 12 && brut > .0245) reduit(14); else if (lents) lents--; actif++; idle = 0; } else { if (++idle > 6) actif = 0; if (!actif && idle > 40) { if (brut > .052) reduit(22); else if (lents) lents--; } }
    surPos(y, mv > .05); peins();
  }
  const reduit = n => { if (++lents > n && S > .5) { S *= .82; lents = 0; taille(); try { localStorage.setItem('soie:ech', S.toFixed(2)); } catch (e) {} } };
  function peins() {
    if (!gl) return secours(); if (gl.isContextLost()) return;
    gl.uniform2f(U.R, cv.width, cv.height); gl.uniform1f(U.S, cv.width / W); gl.uniform1f(U.T, t % 6283.185); gl.uniform1f(U.W, vent); gl.uniform1f(U.V, ov); gl.uniform1i(U.N, n); gl.uniform1fv(U.Y, dc ? y.map(v => v - dc) : y); gl.uniform3fv(U.C, col); gl.uniform1fv(U.F, pho); gl.uniform4f(U.M, mat[0], mat[1], mat[2], 0); gl.uniform4f(U.G, mat[3], mat[4], 0, 0); gl.uniform3fv(U.P, P.flat()); gl.uniform1i(U.X, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  return {
    init(c, f) { cv = c; surPos = f; let me = 0; try { me = +localStorage.getItem('soie:ech') || 0; } catch (e) {} S = window.__echelle || me || Math.min(devicePixelRatio || 1, 1.3); calme = matchMedia('(prefers-reduced-motion: reduce)').matches; let ok = false; try { ok = monte(); } catch (e) { console.warn('tissu', e.message); gl = null; const k = cv.cloneNode(); cv.replaceWith(k); cv = k; } taille();
      cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => { try { monte(); taille(); } catch (e) { gl = null; } });
      document.addEventListener('visibilitychange', () => { der = 0; }); raf = requestAnimationFrame(image); return ok; },
    taille() { taille(); }, bandes(cs, direct) { const m = n; n = Math.max(1, Math.min(12, cs.length)); cs.slice(0, 12).forEach((c, i) => { cbut.set(rgb(c), i * 3); if (direct || i >= m) col.set(rgb(c), i * 3); }); actif = 1; },
    cibles(a, direct) { for (let i = 0; i < 13; i++) { but[i] = i < a.length ? a[i] : a[a.length - 1]; if (direct) { y[i] = but[i]; vy[i] = 0; } } actif = 1; },
    photos(list) { // liste d'images (ou null), dans l'ordre des bandes
      if (!list.some(Boolean)) { pho.fill(-1); return; } if (!atlas) { atlas = document.createElement('canvas'); atlas.width = 2048; atlas.height = 1920; ax = atlas.getContext('2d'); }
      pho.fill(-1); list.slice(0, 12).forEach((im, i) => { if (!im) return; const cw = 512, ch = 640, w = im.width, h = im.height, k = Math.max(cw / w, ch / h), sw = cw / k, sh2 = ch / k; ax.drawImage(im, (w - sw) / 2, (h - sh2) / 2, sw, sh2, (i % 4) * cw, Math.floor(i / 4) * ch, cw, ch); pho[i] = i; }); envoieAtlas(); actif = 1; },
    matiere(m) { mat = MAT[m] || MAT.soie; actif = 1; }, vitesse(v) { vit = v; if (v === 0) calme = true; else calme = matchMedia('(prefers-reduced-motion: reduce)').matches; },
    touche(x, yy, suite) { if (calme) return; if (!suite) pi = (pi + 1) % 3; P[pi] = [x, yy, suite ? .12 : 0]; actif = Math.max(actif, 1); }, souffle(v) { vent = Math.max(vent, v); actif = 1; },
    onde(v) { ovb = v; }, decal(v) { if (dc !== v) { dc = v; actif = Math.max(1, actif); } }, dort(v) { dort = v; der = 0; }, get pos() { return y; }, get echelle() { return S; }, get gl() { return !!gl; }, fige(v) { t = v; cancelAnimationFrame(raf); peins(); }, get canvas() { return cv; }
  };
})();
