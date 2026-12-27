// Browser side of render.mjs: progressive accumulation in float textures, tiled so the GPU never stalls
(function(){
  const img = s => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = s; });
  const C = { azul: '#1339C9', marino: '#0A1F6E', am: '#FFC72C', rojo: '#E8112D' };
  async function hoja(){ // the big sheet coming out of the press
    await document.fonts.load('900 40px Archivo'); const logo = await img('../../assets/img/logo.webp');
    const W = 1376, H = 2140, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    // printer's marks and colour bar
    x.strokeStyle = '#111'; x.lineWidth = 3; for (const [a, b] of [[60, 60], [W - 60, 60], [60, H - 60], [W - 60, H - 60]]) { x.beginPath(); x.arc(a, b, 14, 0, 7); x.moveTo(a - 26, b); x.lineTo(a + 26, b); x.moveTo(a, b - 26); x.lineTo(a, b + 26); x.stroke(); }
    ['#00A0E3', '#E0007A', '#FFD400', '#111', C.azul, C.rojo, C.am, '#999'].forEach((k, i) => { x.fillStyle = k; x.fillRect(W / 2 - 256 + i * 64, 38, 60, 40); });
    x.save(); x.beginPath(); x.rect(110, 120, W - 220, H - 240); x.clip();
    x.fillStyle = C.am; x.fillRect(0, 0, W, H);
    const onda = (y, h, k) => { x.fillStyle = k; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(W * .3, y - 260, W * .55, y + 260, W, y - 60); x.lineTo(W, y - 60 + h); x.bezierCurveTo(W * .55, y + 260 + h, W * .3, y - 260 + h, 0, y + h); x.fill(); };
    onda(1420, 170, C.rojo); onda(1580, 170, '#fff'); onda(1740, 900, C.azul);
    x.textAlign = 'center'; x.fillStyle = C.marino; x.font = '900 250px Archivo'; x.fontStretch = 'extra-condensed';
    x.fillText('MÁS DE', W / 2, 790); x.font = '900 470px Archivo'; x.fillText('50 AÑOS', W / 2, 1270, W - 300);
    x.drawImage(logo, W / 2 - 200, 180, 400, 400);
    x.fillStyle = '#fff'; x.font = '800 128px Archivo'; x.fillText('imprimiendo', W / 2, 1850); x.fillText('en Chosica', W / 2, 1968);
    x.restore(); return c;
  }
  async function volante(){
    const logo = await img('../../assets/img/logo.webp'); const c = document.createElement('canvas'); c.width = 1200; c.height = 860; const x = c.getContext('2d');
    x.fillStyle = C.rojo; x.fillRect(0, 0, 1200, 860); x.fillStyle = C.am; x.beginPath(); x.arc(1200, 860, 620, 0, 7); x.fill(); x.fillStyle = C.azul; x.beginPath(); x.arc(1200, 860, 420, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.fontStretch = 'extra-condensed'; x.font = '900 270px Archivo'; x.fillText('TU LOGO', 80, 330, 800); x.fillText('AQUÍ', 80, 590); x.drawImage(logo, 900, 560, 240, 240);
    x.lineWidth = 26; x.strokeStyle = '#fff'; x.strokeRect(13, 13, 1174, 834); return c;
  }
  window.renderPrensa = async a => {
    const cv = document.createElement('canvas'); cv.width = a.w; cv.height = a.h;
    const g = cv.getContext('webgl2', { preserveDrawingBuffer: true, powerPreference: 'high-performance' }); g.getExtension('EXT_color_buffer_float');
    const d = g.getExtension('WEBGL_debug_renderer_info'); if (d && !window._gpu) { window._gpu = 1; console.log('GPU', g.getParameter(d.UNMASKED_RENDERER_WEBGL)); }
    const VS = '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}';
    const FS = `#version 300 es
precision highp float;uniform sampler2D t;uniform float ex;out vec4 o;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec4 c=texelFetch(t,ivec2(gl_FragCoord.xy),0);vec3 v=aces(c.rgb/max(c.a,1.)*ex);o=vec4(pow(v,vec3(1./2.2)),1);}`;
    const prog = f => { const p = g.createProgram(); for (const [k, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(k); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(h)); g.attachShader(p, h); } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); return p; };
    const P = prog(a.src), Q = prog(FS); g.bindVertexArray(g.createVertexArray());
    const tex = (i, s) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, s); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); };
    tex(1, await hoja()); tex(2, await volante());
    const B = [0, 1].map(() => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, a.w, a.h); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST); const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); g.clear(g.COLOR_BUFFER_BIT); return { t, f }; });
    g.useProgram(P); const u = n => g.getUniformLocation(P, n);
    g.uniform2f(u('uRes'), a.w, a.h); g.uniform3fv(u('uCam'), a.cam); g.uniform3fv(u('uTgt'), a.tgt); g.uniform1f(u('uFov'), a.fov); g.uniform1f(u('uFocus'), a.foco); g.uniform1f(u('uAper'), a.apertura); g.uniform2f(u('uShift'), ...(a.shift || [0, 0]));
    g.uniform1f(u('uYaw'), a.yaw ?? Math.atan2(a.cam[0] - a.tgt[0], a.cam[2] - a.tgt[2])); g.uniform4f(u('uStack'), ...(a.pila || [-3.75, 2.75, -.32, 0]));
    g.uniform1i(u('uPrev'), 0); g.uniform1i(u('uSheet'), 1); g.uniform1i(u('uFlyer'), 2);
    g.viewport(0, 0, a.w, a.h); g.enable(g.SCISSOR_TEST); g.activeTexture(g.TEXTURE0);
    const S = 256, px = new Float32Array(4);
    const N = a.cuadros || 1;
    for (let k = 0; k < N; k++) {
    g.useProgram(P); g.enable(g.SCISSOR_TEST); g.uniform2f(u('uTime'), k / N, N > 1 ? .5 / N : 0);
    if (k) { g.bindFramebuffer(g.FRAMEBUFFER, B[0].f); g.scissor(0, 0, a.w, a.h); g.clear(g.COLOR_BUFFER_BIT); }
    for (let i = 0; i < a.spp; i++) {
      g.uniform1i(u('uSeed'), i + 1 + k * 1009); g.bindTexture(g.TEXTURE_2D, B[i & 1].t); g.bindFramebuffer(g.FRAMEBUFFER, B[1 - (i & 1)].f);
      for (let y = 0; y < a.h; y += S) for (let x = 0; x < a.w; x += S * 2) { g.scissor(x, y, S * 2, S); g.drawArrays(g.TRIANGLES, 0, 3); }
      if (i % 2 === 1) { g.readPixels(0, 0, 1, 1, g.RGBA, g.FLOAT, px); await new Promise(r => setTimeout(r)); }
    }
    g.disable(g.SCISSOR_TEST); g.bindFramebuffer(g.FRAMEBUFFER, null); g.useProgram(Q); g.bindTexture(g.TEXTURE_2D, B[a.spp & 1].t); g.uniform1f(g.getUniformLocation(Q, 'ex'), a.exp || 1); g.drawArrays(g.TRIANGLES, 0, 3);
    if (N > 1) await window.guardarCuadro(k, cv.toDataURL('image/jpeg', .96));
    }
    return cv.toDataURL(a.png ? 'image/png' : 'image/webp', .9);
  };
})();
