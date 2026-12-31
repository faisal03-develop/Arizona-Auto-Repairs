// The repair scene: one car, and the work on it as a function of how far the page has scrolled.
import { BOARD, clamp, picture, smooth, start, zoneMask } from "./gl";
import { PATHS } from "./zone-paths";
import { GLASS, SPOT, type ZoneKey } from "./zones";

/** Where each of the five services begins, 0 to 1. */
export const CHAPTERS = [0, 0.17, 0.4, 0.765, 0.91];

const FRAGMENT = `precision highp float; varying vec2 v;
uniform sampler2D clean, hurt, metal, primer, paper, bay, slopes, zones, shine;
uniform vec2 screen, anchor, focus; uniform float zoom, polish;
uniform vec4 box; uniform float rows, dents, sand, prime, colour, wrap, unwrap, lid, outline;
uniform vec2 at, size; uniform float power; uniform vec4 mist; uniform vec3 mistColour;
float rand(vec2 p){ return fract(sin(dot(floor(p),vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 f=fract(p); f=f*f*(3.-2.*f); return mix(mix(rand(p),rand(p+vec2(1.,0.)),f.x),mix(rand(p+vec2(0.,1.)),rand(p+vec2(1.,1.)),f.x),f.y); }
${BOARD}
// The tool works row by row, back and forth. 1 where it has been.
float worked(vec2 u, float t, float soft, float rough){
  if(t<=0.) return 0.; if(t>=1.) return 1.;
  vec2 q=(u-box.xy)/box.zw; float r=q.y*rows+(noise(u*.16)-.5)*rough; float done=0.;
  for(int i=0;i<2;i++){ float k=floor(r-.22+.44*float(i)); float l=mod(k,2.)<.5?q.x:1.-q.x; done+=.5*smoothstep(0.,soft,t*(rows+soft)-(clamp(k,0.,rows-1.)+clamp(l,0.,1.))); }
  return smoothstep(.1,.9,done+(noise(u*1.9)-.5)*.35*step(.01,done)*step(done,.99));
}
vec4 car(sampler2D s, vec2 t){ return texture2D(s,t); }
void main(){
  vec2 px=v*screen, u=focus+(px-anchor)/zoom, t=u/vec2(360.,720.);
  vec4 o=vec4(0.); float inside=step(0.,t.x)*step(t.x,1.)*step(0.,t.y)*step(t.y,1.);
  vec4 z=texture2D(zones,t); float mine=z.r, paint=z.g;
  float sanded=worked(u,sand,.34,.7)*mine, primed=worked(u,prime,.8,.3)*paint, coloured=worked(u,colour,.9,.3)*paint;
  vec4 good=texture2D(clean,t), c=mix(good,texture2D(hurt,t),mine);
  c=mix(c,texture2D(metal,t),sanded);
  // new glass goes in while the metal is sanded, and painted panels end as they began
  c=mix(c,texture2D(primer,t),primed);
  vec4 fresh=texture2D(shine,t);
  c=mix(c,fresh,coloured);
  // at the end the whole car is polished, from nose to tail, just behind the light
  float shone=smoothstep(26.,-26.,u.y-polish);
  c=mix(c,fresh,shone);
  float gloss=mix(mix(1.,.1,max(sanded*paint,0.)),.08,primed); gloss=mix(gloss,1.,coloured);
  // the bonnet swings up on its hinges and shows the engine
  if(lid>0.){
    float hood=z.b; vec2 bt=(u-vec2(85.,80.))/vec2(190.,155.);
    float th=lid*1.36, cs=cos(th); vec4 eng=texture2D(bay,clamp(bt,0.,1.)); eng.rgb*=mix(.25,1.,smoothstep(.1,.8,lid));
    c=mix(c,eng,hood); gloss*=1.-hood;
    vec2 pu=vec2(180.+(u.x-180.)/(1.+.13*sin(th)*clamp((222.-u.y)/(142.*cs+1.),0.,1.)),222.-(222.-u.y)/cs), pt=pu/vec2(360.,720.);
    float panel=texture2D(zones,pt).b*step(u.y,224.);
    vec4 pc=mix(texture2D(clean,pt),texture2D(shine,pt),texture2D(zones,pt).g); pc.rgb*=mix(1.,.52,sin(th)); 
    float shade=texture2D(zones,(pu-vec2(0.,16./max(cs,.2)))/vec2(360.,720.)).b*step(u.y,224.)*(1.-panel);
    c.rgb*=1.-.45*shade*lid; c=mix(c,pc,panel); gloss=mix(gloss,1.-lid,panel);
  }
  // paper over everything that must stay clean
  float edge=mix(40.,690.,wrap)+(noise(u*.07)-.5)*10., gone=mix(40.,690.,unwrap)+(noise(u*.07+9.)-.5)*10.;
  float solid=smoothstep(.93,1.,good.a);
  float cover=solid*(1.-paint)*step(u.y,edge)*step(gone,u.y)*step(.001,wrap)*step(unwrap,.999);
  vec4 pp=texture2D(paper,t);
  float curl=smoothstep(16.,0.,edge-u.y)*step(wrap,.999)+smoothstep(16.,0.,u.y-gone)*step(.001,unwrap);
  pp.rgb*=1.+.28*curl; c=mix(c,pp,cover); gloss*=1.-cover;
  c.rgb*=1.-.4*(1.-cover)*(smoothstep(14.,0.,u.y-edge)*step(edge,u.y)*step(.001,wrap)*step(wrap,.999)+smoothstep(14.,0.,gone-u.y)*step(u.y,gone)*step(.001,unwrap)*step(unwrap,.999))*(1.-paint)*solid;
  o=c*inside;
  // an amber line round what is damaged
  if(outline>0.){ float e=1.4/360.; float d=abs(texture2D(zones,t+vec2(e,0.)).r-texture2D(zones,t-vec2(e,0.)).r)+abs(texture2D(zones,t+vec2(0.,e*.5)).r-texture2D(zones,t-vec2(0.,e*.5)).r); o=mix(o,vec4(.949,.663,0.,1.),clamp(d,0.,1.)*outline*inside); }
  // light lines
  if(power>0.) o.rgb+=vec3(.8,.94,1.)*board(u,slope(leans(slopes,t,mine*dents)),at,size,14.)*smoothstep(.2,.95,tile(slopes,t,2.,0.))*gloss*power*.66*inside;
  // spray in the air
  if(mist.w>0.){ vec2 d=(u-mist.xy)/mist.z; float m=exp(-dot(d,d)*1.6)*(.45+.55*noise(u*.35+mist.xy*.2))+.5*exp(-dot(d,d)*5.); m=clamp(m*mist.w,0.,.92); o=o*(1.-m)+vec4(mistColour*m,m); }
  gl_FragColor=vec4(min(o.rgb,vec3(o.a)),o.a);
}`;

type Box = [number, number, number, number];
const boxes = new Map<ZoneKey, Box>();
function boxOf(z: ZoneKey): Box {
  if (!boxes.has(z)) {
    const n = PATHS[z].match(/[\d.]+/g)!.map(Number), xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2);
    // the door mirror does not count, or the sides would look far too wide
    const x0 = Math.max(66, Math.min(...xs)), x1 = Math.min(294, Math.max(...xs)), y0 = Math.min(...ys), y1 = Math.max(...ys);
    boxes.set(z, [x0, y0, x1 - x0, y1 - y0]);
  }
  return boxes.get(z)!;
}
const around = (zones: ZoneKey[]): Box => {
  const b = zones.map(boxOf), x = Math.min(...b.map((q) => q[0])), y = Math.min(...b.map((q) => q[1]));
  return [x, y, Math.max(...b.map((q) => q[0] + q[2])) - x, Math.max(...b.map((q) => q[1] + q[3])) - y];
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));

export type Room = { width: number; height: number; x: number; y: number; w: number; h: number }; // canvas size, and the free area for the car
export type ToolAt = { x: number; y: number; scale: number; on: number };

export async function repair(canvas: HTMLCanvasElement) {
  const g = start(canvas, FRAGMENT);
  if (!g) return null;
  const big = innerWidth > 900 ? 1440 : 1200;
  const names = ["clean", "hurt", "metal", "primer", "paper", "bay", "slopes", "shine"];
  const files = [`clean-${big}`, `hurt-${big}`, `metal-${big}`, `primer-${big}`, `masked-${big}`, big === 1440 ? "bay-760" : "bay-476", "slope", `shine-${big}`];
  const images = await Promise.all(files.map(picture));
  images.forEach((image, i) => {
    g.texture(i < 7 ? i : i + 1, names[i], image); // place 7 is for the zones
    image.close();
  });
  const mask = zoneMask(720);
  g.texture(7, "zones", mask(() => [0, 0, 0]));
  let last = "", painted: ZoneKey[] = [];

  return function draw(p: number, chosen: ZoneKey[], room: Room): { sander: ToolAt; gun: ToolAt } {
    // paint needs a painted panel, so glass alone also shows the front bumper
    const zones = chosen.some((z) => !GLASS.includes(z)) ? chosen : [...chosen, "front_bumper" as const];
    if (zones.join() !== last) {
      last = zones.join();
      painted = zones.filter((z) => !GLASS.includes(z));
      g.update(7, mask((z) => [zones.includes(z) ? 1 : 0, painted.includes(z) ? 1 : 0, z === "bonnet" ? 1 : 0]));
    }
    const dpr = canvas.width / room.width;
    const all = around(zones), work = around(painted), rows = clamp(Math.round(work[3] / 42), 2, 8);
    const fit = (b: Box, pad: number, most: number) => ({ x: b[0] + b[2] / 2, y: b[1] + b[3] / 2, z: Math.min(most, room.w / (b[2] + pad), room.h / (b[3] + pad)) });
    const most = big === 1440 ? 3.4 : 2.3;
    const whole = fit([60, 52, 240, 616], 26, 3), near = fit(all, 74, most), engine = fit([92, 84, 176, 150], 40, most);
    const k1 = smooth(0.015, 0.09, p), k2 = smooth(0.735, 0.79, p), k3 = smooth(0.89, 0.95, p);
    const cam = (key: "x" | "y" | "z") => mix(mix(mix(whole[key], near[key], k1), engine[key], k2), whole[key], k3);
    const zoom = cam("z"), fx = cam("x");
    // while the view pulls back at the end, the nose stays clear of the words above it
    const fy = p > 0.8 ? Math.min(cam("y"), 40 + room.h / 2 / zoom) : cam("y");

    const sand = span(p, 0.21, 0.375), prime = span(p, 0.475, 0.565), colour = span(p, 0.59, 0.7);
    const place = (t: number): [number, number] => {
      const q = clamp(t * rows, 0, rows - 0.001), k = Math.floor(q), l = k % 2 ? 1 - (q - k) : q - k;
      return [work[0] + l * work[2], work[1] + ((k + 0.5) / rows) * work[3]];
    };
    const busy = (t: number) => smooth(0, 0.04, t) * smooth(1, 0.96, t);
    const spray = prime < 1 ? prime : colour, [mx, my] = place(spray);

    g.set("screen", canvas.width, canvas.height);
    g.set("anchor", (room.x + room.w / 2) * dpr, (room.y + room.h / 2) * dpr);
    g.set("focus", fx, fy);
    g.set("zoom", zoom * dpr);
    g.set("box", ...work);
    g.set("rows", rows);
    g.set("dents", 1 - smooth(0.175, 0.25, p));
    g.set("sand", sand);
    g.set("prime", prime);
    g.set("colour", colour);
    g.set("wrap", span(p, 0.4, 0.465));
    g.set("unwrap", span(p, 0.705, 0.76));
    g.set("lid", smooth(0.785, 0.835, p) * smooth(0.915, 0.88, p));
    g.set("outline", smooth(0.03, 0.08, p) * smooth(0.21, 0.17, p));
    g.set("mist", mx, my, 34, busy(spray) * 0.85);
    g.set("mistColour", ...((prime < 1 ? [0.75, 0.79, 0.79] : [0.05, 0.31, 0.36]) as [number, number, number]));
    const first = p < 0.4;
    let polish = -99;
    if (first) {
      // the light stops at each damaged place, front to back, and stays at the last while its lines straighten
      const ys = [...new Set(zones.map((z) => SPOT[z][1]))].sort((a, b) => a - b), stops = [ys[0] - 90, ...ys];
      const t = span(p, 0.03, 0.165) * ys.length, k = Math.min(Math.floor(t), ys.length - 1), y = mix(stops[k], stops[k + 1], smooth(0, 0.6, t - k));
      g.set("at", all[0] + all[2] / 2, y);
      g.set("size", Math.max(90, all[2] * 0.62), 74);
      g.set("power", smooth(0.02, 0.05, p) * smooth(0.27, 0.23, p));
    } else {
      // one last pass, then the light leaves the finished car alone
      const y = mix(-20, 830, span(p, 0.905, 0.965));
      g.set("at", 180, y);
      g.set("size", 128, 90);
      g.set("power", smooth(0.9, 0.91, p) * smooth(0.968, 0.96, p));
      polish = p > 0.9 ? y : polish;
    }
    g.set("polish", polish);
    g.draw();

    const [sx, sy] = place(sand);
    const show = (x: number, y: number, on: number): ToolAt => ({ x: room.x + room.w / 2 + (x - fx) * zoom, y: room.y + room.h / 2 + (y - fy) * zoom, scale: zoom, on });
    return { sander: show(sx, sy, busy(sand)), gun: show(mx, my, busy(spray)) };
  };
}
export type Draw = NonNullable<Awaited<ReturnType<typeof repair>>>;
