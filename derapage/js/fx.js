// ===== Dérapage — rendu : HDR, halo lumineux, rayons de soleil, occlusion ambiante, étalonnage =====
'use strict';
function makeFX(renderer) {
  const gl2 = renderer.capabilities.isWebGL2;
  const FX = { bloom: true, rays: true, letter: 0, exposure: 1, rayStr: 1, sunUV: new THREE.Vector2(.5, .5), sunVis: 0, sunCol: new THREE.Color(1, .9, .7) };
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  const qs = new THREE.Scene(); qs.add(quad); quad.frustumCulled = false;
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const RT = (w, h, s) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: s || 0, depthBuffer: !!s });
  let W = 1, H = 1;
  FX.scene = RT(1, 1, gl2 ? 4 : 0); FX.scene.depthBuffer = true;
  FX.ao = false; FX.aoOk = gl2;
  if (gl2) { FX.scene.depthTexture = new THREE.DepthTexture(1, 1); FX.scene.depthTexture.type = THREE.UnsignedIntType }
  const aoA = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), aoB = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const b1 = RT(1, 1), b1t = RT(1, 1), b2 = RT(1, 1), b2t = RT(1, 1), b3 = RT(1, 1), b3t = RT(1, 1), rays = RT(1, 1);
  const mk = (fs, uni) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: uni, depthTest: false, depthWrite: false });
  const bright = mk(`uniform sampler2D t; uniform vec2 px; uniform float th; varying vec2 vUv;
    void main(){ vec3 c = texture2D(t, vUv + px*vec2(-1,-1)).rgb + texture2D(t, vUv + px*vec2(1,-1)).rgb + texture2D(t, vUv + px*vec2(-1,1)).rgb + texture2D(t, vUv + px*vec2(1,1)).rgb;
      c *= .25; if (!(c.r < 1e5 && c.g < 1e5 && c.b < 1e5 && c.r >= 0.0 && c.g >= 0.0 && c.b >= 0.0)) c = vec3(0.0); c = min(c, vec3(40.0)); float l = dot(c, vec3(.2126,.7152,.0722)); gl_FragColor = vec4(c * smoothstep(th, th * 1.8, l), 1.0); }`,
    { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 1.2 } });
  const down = mk(`uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
    void main(){ vec3 c = texture2D(t, vUv + px*vec2(-1,-1)).rgb + texture2D(t, vUv + px*vec2(1,-1)).rgb + texture2D(t, vUv + px*vec2(-1,1)).rgb + texture2D(t, vUv + px*vec2(1,1)).rgb; gl_FragColor = vec4(c*.25, 1.0); }`,
    { t: { value: null }, px: { value: new THREE.Vector2() } });
  const blur = mk(`uniform sampler2D t; uniform vec2 dir; varying vec2 vUv;
    void main(){ vec3 c = texture2D(t, vUv).rgb * .227027;
      c += (texture2D(t, vUv + dir*1.3846).rgb + texture2D(t, vUv - dir*1.3846).rgb) * .3162162;
      c += (texture2D(t, vUv + dir*3.2307).rgb + texture2D(t, vUv - dir*3.2307).rgb) * .0702702;
      gl_FragColor = vec4(c, 1.0); }`, { t: { value: null }, dir: { value: new THREE.Vector2() } });
  const ray = mk(`uniform sampler2D t; uniform vec2 sun; uniform float asp; varying vec2 vUv;
    void main(){ vec2 d = (vUv - sun) * (1.0 / 40.0) * .92; vec2 uv = vUv; float ill = 1.0; vec3 acc = vec3(0);
      for (int i = 0; i < 40; i++) { uv -= d; vec3 s = texture2D(t, clamp(uv, 0.001, .999)).rgb; acc += s * ill; ill *= .962; }
      vec2 dd = (vUv - sun) * vec2(asp, 1.0);
      gl_FragColor = vec4(acc / 40.0 * exp(-length(dd) * 1.4), 1.0); }`,
    { t: { value: null }, sun: { value: new THREE.Vector2() }, asp: { value: 1 } });
  // occlusion ambiante (SSAO « Alchemy » à demi-résolution)
  const ssao = mk(`uniform sampler2D tD; uniform vec2 res; uniform float near, far, rad, tanX, tanY, time; varying vec2 vUv;
    float lz(vec2 uv){ float d = texture2D(tD, uv).x; return near * far / (far - d * (far - near)); }
    vec3 vp(vec2 uv, float z){ return vec3((uv * 2.0 - 1.0) * vec2(tanX, tanY) * z, -z); }
    void main(){
      float d0 = texture2D(tD, vUv).x; if (d0 > .99999) { gl_FragColor = vec4(1.0); return; }
      float z = lz(vUv); vec3 P = vp(vUv, z);
      vec2 px = 1.0 / res;
      vec3 Px = vp(vUv + vec2(px.x, 0.0), lz(vUv + vec2(px.x, 0.0))) - P, Py = vp(vUv + vec2(0.0, px.y), lz(vUv + vec2(0.0, px.y))) - P;
      vec3 Px2 = P - vp(vUv - vec2(px.x, 0.0), lz(vUv - vec2(px.x, 0.0))), Py2 = P - vp(vUv - vec2(0.0, px.y), lz(vUv - vec2(0.0, px.y)));
      if (dot(Px2, Px2) < dot(Px, Px)) Px = Px2; if (dot(Py2, Py2) < dot(Py, Py)) Py = Py2;
      vec3 N = normalize(cross(Px, Py));
      float sr = rad / (z * tanY * 2.0); sr = clamp(sr, 3.0 / res.y, .12);
      float ang = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831;
      float occ = 0.0;
      for (int i = 0; i < 12; i++) {
        float fi = float(i) + .5; float r = sqrt(fi / 12.0) * sr; float a = ang + fi * 2.39996;
        vec2 suv = vUv + vec2(cos(a), sin(a)) * r * vec2(res.y / res.x, 1.0);
        vec3 S = vp(suv, lz(suv)) - P;
        float vv = dot(S, S);
        occ += max(0.0, dot(S, N) - .02 * z) / (vv + .01) * smoothstep(rad * rad * 4.0, rad * rad, vv);
      }
      float ao = max(0.0, 1.0 - 2.0 * .9 * occ / 12.0);
      ao = mix(1.0, ao, 1.0 - smoothstep(60.0, 160.0, z));
      gl_FragColor = vec4(vec3(pow(ao, 1.3)), 1.0);
    }`, { tD: { value: null }, res: { value: new THREE.Vector2() }, near: { value: .15 }, far: { value: 7000 }, rad: { value: 1.1 }, tanX: { value: 1 }, tanY: { value: 1 }, time: { value: 0 } });
  const aoBlur = mk(`uniform sampler2D t; uniform sampler2D tD; uniform vec2 dir; uniform float near, far; varying vec2 vUv;
    float lz(vec2 uv){ float d = texture2D(tD, uv).x; return near * far / (far - d * (far - near)); }
    void main(){ float z0 = lz(vUv); float s = 0.0, w = 0.0;
      for (int i = -3; i <= 3; i++) { vec2 uv = vUv + dir * float(i); float ww = exp(-abs(lz(uv) - z0) / (z0 * .03 + .05)) * (1.0 - abs(float(i)) / 4.5); s += texture2D(t, uv).r * ww; w += ww; }
      gl_FragColor = vec4(vec3(s / max(w, 1e-4)), 1.0); }`, { t: { value: null }, tD: { value: null }, dir: { value: new THREE.Vector2() }, near: { value: .15 }, far: { value: 7000 } });
  const fin = mk(`
    uniform sampler2D tS, tB1, tB2, tB3, tR, tAO; uniform float aoS; uniform vec2 res; uniform float expo, bS, rS, letter, time, vig, sat, con, hurt, cold, fade, night; uniform vec3 sunC;
    varying vec2 vUv;
    vec3 aces(vec3 x){ const float a=2.51, b=.03, c=2.43, d=.59, e=.14; return clamp((x*(a*x+b))/(x*(c*x+d)+e), 0.0, 1.0); }
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + time) * 43758.5453); }
    void main(){
      vec2 uv = vUv; vec2 cc = uv - .5; float r2 = dot(cc, cc);
      // aberration chromatique douce sur les bords
      float ab = r2 * .006;
      vec3 c; c.r = texture2D(tS, uv - cc * ab).r; c.g = texture2D(tS, uv).g; c.b = texture2D(tS, uv + cc * ab).b;
      if (!(c.r < 1e5 && c.g < 1e5 && c.b < 1e5 && c.r >= 0.0 && c.g >= 0.0 && c.b >= 0.0)) c = vec3(0.0);
      vec3 bl = texture2D(tB1, uv).rgb * .5 + texture2D(tB2, uv).rgb * .8 + texture2D(tB3, uv).rgb * 1.1;
      c *= mix(1.0, texture2D(tAO, uv).r, aoS);
      c += bl * bS;
      c += texture2D(tR, uv).rgb * sunC * rS;
      c *= expo;
      c = aces(c);
      // étalonnage : ombres froides, hautes lumières chaudes
      float l = dot(c, vec3(.2126,.7152,.0722));
      c = mix(vec3(l), c, sat);
      vec3 sh = vec3(-.012, .004, .022) * (1.0 - night * .5), hi = vec3(.03, .012, -.02);
      c += sh * (1.0 - smoothstep(0.0, .45, l)) + hi * smoothstep(.45, 1.0, l);
      c = pow(max(c, 0.0), vec3(1.0 / 2.2));
      c = clamp((c - .5) * con + .5, 0.0, 1.0);
      // vignette, grain argentique
      c *= 1.0 - vig * smoothstep(.15, .75, r2 * 1.6);
      c += (h(uv * res) - .5) * .035;
      // effets d'état : blessure (rouge), froid (bleu givré)
      c = mix(c, c * vec3(1.2,.55,.5), hurt * smoothstep(.05, .6, r2 * 2.0));
      c = mix(c, vec3(dot(c, vec3(.33))) * vec3(.8,.92,1.15), cold * smoothstep(.1, .7, r2 * 2.0) * .8);
      c *= fade;
      // bandes cinéma
      float lb = letter * .12;
      if (uv.y < lb || uv.y > 1.0 - lb) c = vec3(0);
      gl_FragColor = vec4(c, 1.0);
    }`, {
    tAO: { value: null }, aoS: { value: 0 }, tS: { value: null }, tB1: { value: null }, tB2: { value: null }, tB3: { value: null }, tR: { value: null }, res: { value: new THREE.Vector2() },
    expo: { value: 1 }, bS: { value: .5 }, rS: { value: 1 }, letter: { value: 0 }, time: { value: 0 }, vig: { value: .45 }, sat: { value: 1.08 }, con: { value: 1.06 },
    hurt: { value: 0 }, cold: { value: 0 }, fade: { value: 1 }, night: { value: 0 }, sunC: { value: new THREE.Color(1, .85, .6) }
  });
  const pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(qs, ortho) };
  FX.setSize = (w, h) => {
    W = Math.max(1, Math.floor(w)); H = Math.max(1, Math.floor(h));
    FX.scene.setSize(W, H);
    const q = (d) => [Math.max(1, Math.floor(W / d)), Math.max(1, Math.floor(H / d))];
    b1.setSize(...q(4)); b1t.setSize(...q(4)); b2.setSize(...q(8)); b2t.setSize(...q(8)); b3.setSize(...q(16)); b3t.setSize(...q(16)); rays.setSize(...q(4)); aoA.setSize(...q(2)); aoB.setSize(...q(2)); ssao.uniforms.res.value.set(...q(2));
    fin.uniforms.res.value.set(W, H); ray.uniforms.asp.value = W / H;
  };
  FX.render = (scene, camera, dt) => {
    renderer.setRenderTarget(FX.scene); renderer.render(scene, camera);
    const u = fin.uniforms;
    const useAO = FX.ao && FX.aoOk;
    if (useAO) {
      const s = ssao.uniforms; s.tD.value = FX.scene.depthTexture; s.near.value = camera.near; s.far.value = camera.far;
      s.tanY.value = Math.tan(camera.fov * Math.PI / 360); s.tanX.value = s.tanY.value * camera.aspect;
      pass(ssao, aoA);
      const bb = aoBlur.uniforms; bb.tD.value = FX.scene.depthTexture; bb.near.value = camera.near; bb.far.value = camera.far;
      bb.t.value = aoA.texture; bb.dir.value.set(1.5 / aoA.width, 0); pass(aoBlur, aoB);
      bb.t.value = aoB.texture; bb.dir.value.set(0, 1.5 / aoA.height); pass(aoBlur, aoA);
    }
    u.tAO.value = aoA.texture; u.aoS.value = useAO ? FX.aoStr || .72 : 0;
    u.time.value = (u.time.value + dt) % 100;
    if (FX.bloom) {
      bright.uniforms.t.value = FX.scene.texture; bright.uniforms.px.value.set(1 / W, 1 / H); pass(bright, b1);
      down.uniforms.t.value = b1.texture; down.uniforms.px.value.set(4 / W, 4 / H); pass(down, b2);
      down.uniforms.t.value = b2.texture; down.uniforms.px.value.set(8 / W, 8 / H); pass(down, b3);
      const bl = (a, t, d) => { blur.uniforms.t.value = a.texture; blur.uniforms.dir.value.set(d / a.width, 0); pass(blur, t); blur.uniforms.t.value = t.texture; blur.uniforms.dir.value.set(0, d / a.height); pass(blur, a) };
      bl(b1, b1t, 1); bl(b2, b2t, 1.2); bl(b3, b3t, 1.5);
      if (FX.rays && FX.sunVis > .01) { ray.uniforms.t.value = b1.texture; ray.uniforms.sun.value.copy(FX.sunUV); pass(ray, rays) }
    }
    u.tS.value = FX.scene.texture; u.tB1.value = b1.texture; u.tB2.value = b2.texture; u.tB3.value = b3.texture; u.tR.value = rays.texture;
    u.bS.value = FX.bloom ? .22 : 0; u.rS.value = FX.bloom && FX.rays ? FX.sunVis * FX.rayStr * 1.6 : 0;
    u.expo.value = FX.exposure; u.letter.value = FX.letter; u.sunC.value.copy(FX.sunCol);
    pass(fin, null);
  };
  FX.u = fin.uniforms; FX.bright = bright;
  return FX;
}
