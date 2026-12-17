// ===== Maison Infinie — rendu avancé : occlusion ambiante, halo, étalonnage =====
'use strict';
const FX_DEFAULT = { q: 'ultra', exposure: 1.0, contrast: 1.08, saturation: 1.05, warmth: .15, ao: .85, bloom: .35, sharpen: .4, vignette: .28 };
const FinalShader = {
  uniforms: { tDiffuse: { value: null }, tAO: { value: null }, res: { value: new THREE.Vector2(1, 1) }, exposure: { value: 1 }, contrast: { value: 1 }, saturation: { value: 1 }, warmth: { value: 0 }, ao: { value: 1 }, sharpen: { value: 0 }, vignette: { value: 0 }, useAO: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform sampler2D tAO; uniform vec2 res;
    uniform float exposure, contrast, saturation, warmth, ao, sharpen, vignette, useAO;
    varying vec2 vUv;
    const mat3 AIN = mat3(0.59719,0.07600,0.02840, 0.35458,0.90834,0.13383, 0.04823,0.01566,0.83777);
    const mat3 AOUT = mat3(1.60475,-0.10208,-0.00327, -0.53108,1.10813,-0.07276, -0.07367,-0.00605,1.07602);
    vec3 rrt(vec3 v){ vec3 a = v*(v+0.0245786)-0.000090537; vec3 b = v*(0.983729*v+0.4329510)+0.238081; return a/b; }
    vec3 shade(vec2 uv){
      vec3 c = texture2D(tDiffuse, uv).rgb;
      if (useAO > 0.5) { float o = texture2D(tAO, uv).r; c *= mix(1.0, o, ao); }
      c *= vec3(1.0 + 0.07*warmth, 1.0 + 0.01*warmth, 1.0 - 0.08*warmth);
      c *= exposure / 0.6;
      c = clamp(AOUT * rrt(AIN * c), 0.0, 1.0);
      return c;
    }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec2 px = 1.0 / res;
      vec3 c = shade(vUv);
      if (sharpen > 0.001) {
        vec3 n = shade(vUv + vec2(px.x,0.0)) + shade(vUv - vec2(px.x,0.0)) + shade(vUv + vec2(0.0,px.y)) + shade(vUv - vec2(0.0,px.y));
        vec3 d = 4.0*c - n;
        c = clamp(c + sharpen * clamp(d, -0.08, 0.08), 0.0, 1.0); // netteté bornée : pas de halos ni de points
      }
      float l = dot(c, vec3(0.2126,0.7152,0.0722));
      c = max(mix(vec3(l), c, saturation), 0.0);
      c = mix(c*12.92, 1.055*pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c));
      c = clamp((c - 0.5) * contrast + 0.5, 0.0, 1.0);
      float d = distance(vUv, vec2(0.5));
      c *= 1.0 - vignette * smoothstep(0.3, 0.95, d);
      c += (hash(vUv * res) - 0.5) / 255.0;
      gl_FragColor = vec4(c, 1.0);
    }`
};

function makePost(renderer, scene, camera) {
  const P = { on: false };
  const size = new THREE.Vector2();
  const gl2 = renderer.capabilities.isWebGL2;
  const mkRT = (w, h, samples) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: gl2 ? samples : 0 });
  renderer.getDrawingBufferSize(size);
  const composer = new THREE.EffectComposer(renderer, mkRT(size.x, size.y, 0));
  const ssao = new THREE.SSAOPass(scene, camera, size.x, size.y);
  ssao.beautyRenderTarget.dispose();
  ssao.beautyRenderTarget = mkRT(size.x, size.y, 4);
  ssao.ssaoMaterial.uniforms.tDiffuse.value = ssao.beautyRenderTarget.texture;
  ssao.output = THREE.SSAOPass.OUTPUT.Beauty;
  ssao.kernelRadius = .55; ssao.minDistance = .00002; ssao.maxDistance = .0016;
  // les feuillages découpés, vitres et eau n'entrent pas dans l'occlusion (sinon taches carrées)
  const hidden = [];
  const ov = ssao.overrideVisibility.bind(ssao), rv = ssao.restoreVisibility.bind(ssao);
  ssao.overrideVisibility = () => { ov(); scene.traverseVisible(o => { if (o.isMesh && !Array.isArray(o.material) && (o.material.alphaTest > 0 || o.material.transparent)) hidden.push(o); }); hidden.forEach(o => o.visible = false); };
  ssao.restoreVisibility = () => { rv(); hidden.forEach(o => o.visible = true); hidden.length = 0; };
  const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(size.x, size.y), .3, .55, 1.6);
  const fin = new THREE.ShaderPass(FinalShader);
  fin.uniforms.tAO.value = ssao.blurRenderTarget.texture;
  composer.addPass(ssao); composer.addPass(bloom); composer.addPass(fin);
  P.composer = composer; P.ssao = ssao; P.bloom = bloom; P.fin = fin;
  P.setSize = (w, h) => { composer.setSize(w, h); renderer.getDrawingBufferSize(size); fin.uniforms.res.value.set(size.x, size.y); };
  P.apply = (fx, night, timeExp) => {
    const u = fin.uniforms;
    u.exposure.value = fx.exposure * timeExp; u.contrast.value = fx.contrast; u.saturation.value = fx.saturation; u.warmth.value = fx.warmth;
    u.ao.value = fx.ao; u.sharpen.value = fx.sharpen; u.vignette.value = fx.vignette;
    bloom.enabled = fx.bloom > .01;
    bloom.strength = fx.bloom * (night ? 2.2 : .5); bloom.threshold = night ? .85 : 2.2; bloom.radius = night ? .6 : .4;
  };
  P.render = () => composer.render();
  return P;
}
