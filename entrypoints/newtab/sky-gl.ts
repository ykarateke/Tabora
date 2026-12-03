import { Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer } from 'three';
import { hexToRgb, type Palette } from '../../src/palettes';

// Tek tam ekran shader: gökyüzü, güneş/ay, yıldızlar, 3 katman dağ ve sis. Renkler doğrudan ekran değeri.
const FRAG = /* glsl */ `
uniform vec2 R; uniform float H; uniform float T;
uniform vec3 uDayTop, uDayBot, uNightTop, uNightBot, uGlow, uLandDay, uLandNight, uHazeDay, uHazeNight, uSun, uMoon;
float hash(float n){ return fract(sin(n*127.1)*43758.5453); }
float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float noise(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(hash(i),hash(i+1.),f); }
float ridge(float x, float seed, float freq){
  float v=0., a=.5;
  for(int i=0;i<4;i++){ v+=a*(1.-abs(2.*noise(x*freq+seed)-1.)); freq*=2.; a*=.5; }
  return v;
}
void main(){
  vec2 uv = gl_FragCoord.xy / R;
  float asp = R.x / R.y;
  float elev = sin(3.14159*(H-6.)/12.);
  float day = smoothstep(-.12,.3,elev);
  bool night = (H < 6. || H >= 18.);
  float t = night ? mod(H+6.,24.)/12. : (H-6.)/12.;
  vec2 body = vec2(.12+.76*t, .26+.26*sin(3.14159*t));

  vec3 top = mix(uNightTop, uDayTop, day);
  vec3 bot = mix(uNightBot, uDayBot, day);
  vec3 col = mix(bot, top, smoothstep(.2,1.,uv.y));

  float tw = exp(-abs(elev)*5.) * exp(-pow(abs(uv.x-body.x)*1.3,2.)*2.) * exp(-uv.y*2.2);
  col += uGlow * tw * .55;

  vec2 g = floor(uv*vec2(asp,1.)*90.);
  float h = hash2(g);
  vec2 f = fract(uv*vec2(asp,1.)*90.) - .5;
  float star = step(.985,h) * smoothstep(.3,0.,length(f)) * (.6+.4*sin(T*2.+h*40.));
  col += vec3(.95,.93,.85) * star * (1.-day) * smoothstep(.35,.8,uv.y);

  float d = length((uv-body)*vec2(asp,1.));
  vec3 bodyCol = night ? uMoon : uSun;
  col += bodyCol * exp(-d*6.) * (night ? .3 : .38);
  col = mix(col, bodyCol, smoothstep(.055,.05,d));

  vec3 land = mix(uLandNight, uLandDay, day);
  vec3 haze = mix(uHazeNight, uHazeDay, day);
  float x = uv.x*asp;
  for(int i=0;i<3;i++){
    float fi = float(i);
    float base = i==0 ? .46 : (i==1 ? .34 : .2);
    float amp  = i==0 ? .22 : (i==1 ? .2 : .16);
    float fr   = i==0 ? 2.2 : (i==1 ? 3.1 : 4.2);
    float op   = i==0 ? .14 : (i==1 ? .26 : .5);
    float hh = base + amp*(ridge(x, 3.+fi*17., fr) - .55);
    float m = smoothstep(hh+.004, hh-.004, uv.y);
    if(i==2) op += .4*smoothstep(.2,0.,uv.y);
    col = mix(col, land, m*op);
    if(i<2){
      float mist = exp(-pow((uv.y-(base-.03))*9.,2.)) * (.6+.4*noise(x*3.+T*.03));
      col = mix(col, haze, mist*.5);
    }
  }
  col += (hash2(gl_FragCoord.xy)-.5)*.03;
  gl_FragColor = vec4(col,1.);
}`;

const FRAME_MS = 50; // 20 fps

export interface SkyHandle { stop: () => void; setPalette: (p: Palette) => void; redraw: () => void }

export function startSky(canvas: HTMLCanvasElement, getHour: () => number, palette: Palette): SkyHandle {
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(0.5); // yarı çözünürlük: az bellek/GPU, mürekkep gibi yumuşak kenar
  const cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mat = new ShaderMaterial({
    uniforms: {
      R: { value: new Vector2() }, H: { value: 12 }, T: { value: 0 },
      uDayTop: { value: new Vector3() }, uDayBot: { value: new Vector3() },
      uNightTop: { value: new Vector3() }, uNightBot: { value: new Vector3() }, uGlow: { value: new Vector3() },
      uLandDay: { value: new Vector3() }, uLandNight: { value: new Vector3() },
      uHazeDay: { value: new Vector3() }, uHazeNight: { value: new Vector3() },
      uSun: { value: new Vector3() }, uMoon: { value: new Vector3() },
    },
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
  });
  const geo = new PlaneGeometry(2, 2);
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  const scene = new Scene();
  scene.add(mesh);

  const draw = (t: number) => {
    mat.uniforms.H!.value = getHour();
    mat.uniforms.T!.value = t;
    renderer.render(scene, cam);
  };
  // Renkler doğrudan ekran değeri: THREE.Color kullanılmaz (renk yönetimi dönüştürürdü).
  const setPalette = (p: Palette) => {
    const set = (k: string, hex: string) => (mat.uniforms[k]!.value as Vector3).set(...hexToRgb(hex));
    set('uDayTop', p.sky.dayTop); set('uDayBot', p.sky.dayBot);
    set('uNightTop', p.sky.nightTop); set('uNightBot', p.sky.nightBot); set('uGlow', p.sky.glow);
    set('uLandDay', p.light.land); set('uLandNight', p.dark.land);
    set('uHazeDay', p.light.haze); set('uHazeNight', p.dark.haze);
    set('uSun', p.light.sun); set('uMoon', p.dark.moon);
    draw(performance.now() / 1000);
  };
  setPalette(palette);

  const resize = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    renderer.getDrawingBufferSize(mat.uniforms.R!.value);
    draw(performance.now() / 1000);
  };
  resize();

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0;
  let last = 0;
  const frame = (ms: number) => {
    if (document.hidden) return; // sekme arkadayken dur; görünür olunca devam
    if (ms - last >= FRAME_MS) {
      last = ms;
      draw(ms / 1000);
    }
    raf = requestAnimationFrame(frame);
  };
  const onVis = () => {
    if (!document.hidden && !still) {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    }
  };
  const slow = still ? setInterval(() => draw(performance.now() / 1000), 60_000) : 0;
  if (!still) raf = requestAnimationFrame(frame);
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', onVis);

  const stop = () => {
    cancelAnimationFrame(raf);
    clearInterval(slow);
    removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', onVis);
    geo.dispose();
    mat.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
  return { stop, setPalette, redraw: () => draw(performance.now() / 1000) };
}
