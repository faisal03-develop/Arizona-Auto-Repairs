// Small helpers for the two WebGL pictures: the inspection light and the repair.
import { PATHS } from "./zone-paths";
import { ZONES, type ZoneKey } from "./zones";

export const VERTEX = `attribute vec2 p; varying vec2 v; void main(){ v=p*.5+.5; v.y=1.-v.y; gl_Position=vec4(p,0.,1.); }`;

/** The reflection of a board of light strips, held over the car. Straight on a good panel, bent over a dent. */
export const BOARD = `
// the slope map is a grey picture of six tiles: straight car above, dented below; across, down, gloss
float tile(sampler2D s, vec2 t, float c, float r){ t=clamp(t,.002,.998); return texture2D(s,vec2((t.x+c)/3.,(t.y+r)/2.)).r; }
vec2 lean(sampler2D s, vec2 t, float r){ vec2 q=(vec2(tile(s,t,0.,r),tile(s,t,1.,r))-.5)*2.; return q*abs(q); }
vec2 leans(sampler2D s, vec2 t, float hurt){
  vec2 e=vec2(1.3,-1.3)/360., k=vec2(1.,.5), a=(lean(s,t+e.xx*k,0.)+lean(s,t+e.xy*k,0.)+lean(s,t+e.yx*k,0.)+lean(s,t+e.yy*k,0.))*.25;
  if(hurt<.004) return a;
  return mix(a,(lean(s,t+e.xx*k,1.)+lean(s,t+e.xy*k,1.)+lean(s,t+e.yx*k,1.)+lean(s,t+e.yy*k,1.))*.25,hurt);
}
vec3 slope(vec2 n){ return normalize(vec3(n,sqrt(max(.03,1.-dot(n,n))))); }
float board(vec2 u, vec3 n, vec2 at, vec2 size, float gap){
  vec2 hit=u+110.*2.*n.xy*n.z/max(.25,2.*n.z*n.z-1.);
  vec2 d=hit-at; float s=abs(fract(d.y/gap+.5)-.5)*gap;
  // where the surface turns so fast that lines would crowd together, they melt away instead
  float f=fwidth(hit.y), calm=smoothstep(4.5,1.8,f);
  float line=smoothstep(2.6+f,1.3-min(f,1.2),s)*calm+.14*smoothstep(gap*.5,0.,s);
  vec2 e=smoothstep(size,size*.86,abs(d));
  return line*e.x*e.y;
}`;

export async function picture(name: string) {
  const load = async (type: string) => {
    const r = await fetch(`/paint/${name}.${type}`);
    if (!r.ok) throw Error(name);
    return createImageBitmap(await r.blob(), { premultiplyAlpha: "premultiply" });
  };
  // the slope map has one format; older browsers that cannot read AVIF get WebP
  return name === "slope" ? load("webp") : load("avif").catch(() => load("webp"));
}

export function start(canvas: HTMLCanvasElement, fragment: string, options?: WebGLContextAttributes) {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, ...options });
  if (!gl || !gl.getExtension("OES_standard_derivatives")) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, `#extension GL_OES_standard_derivatives : enable\n${source}`);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, "p");
  gl.vertexAttribPointer(gl.getAttribLocation(program, "p"), 2, gl.FLOAT, false, 0, 0);
  const at = new Map<string, WebGLUniformLocation | null>();
  const where = (n: string) => at.get(n) ?? (at.set(n, gl.getUniformLocation(program, n)), at.get(n)!);
  return {
    gl,
    set: (n: string, ...v: number[]) => gl[`uniform${v.length as 1 | 2 | 3 | 4}fv`](where(n), v),
    texture(unit: number, name: string, image?: TexImageSource) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
      if (image) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.uniform1i(where(name), unit);
    },
    update(unit: number, image: TexImageSource) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    },
    draw() {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
export type Stage = NonNullable<ReturnType<typeof start>>;

/** A drawing of the zones on black, for the shaders. colour: red, green and blue for each zone, 0 to 1. */
export function zoneMask(width = 540) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = width * 2;
  const ink = c.getContext("2d")!;
  const shapes = Object.fromEntries(ZONES.map((z) => [z, new Path2D(PATHS[z])])) as Record<ZoneKey, Path2D>;
  return (colour: (z: ZoneKey) => [number, number, number]) => {
    ink.setTransform(1, 0, 0, 1, 0, 0);
    ink.fillStyle = "#000";
    ink.fillRect(0, 0, c.width, c.height);
    ink.setTransform(width / 360, 0, 0, width / 360, 0, 0);
    for (const z of ZONES) {
      const v = colour(z).map((n) => Math.round(255 * n));
      if (!Math.max(...v)) continue;
      ink.fillStyle = ink.strokeStyle = `rgb(${v})`;
      ink.lineWidth = 0.8;
      ink.fill(shapes[z]);
      ink.stroke(shapes[z]);
    }
    return c;
  };
}
/** Lets the browser answer taps between two pieces of heavy work. */
export const pause = () => new Promise((r) => setTimeout(r, 30));
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
