// Traces light over a height map on the GPU. Paint has two layers, colour and clear lacquer, so it
// reflects the lamps of a spray booth the way a real panel does.
const VS = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1); }`;
const FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uH, uC, uP;            // height; colour + roughness; metal + glow
uniform ivec2 uSize; uniform float uS; uniform int uFrame;
uniform int uLights; uniform vec4 uLp[8]; uniform vec3 uLc[8]; // position + radius, colour
uniform vec3 uSky, uKey; uniform vec2 uBooth; uniform vec4 uKeyDir; uniform vec3 uStripC; uniform vec2 uCrisp; // how soft the lamps' edges are, how dark the gaps between them
out vec4 o;
uint pcg(uint v){ uint s=v*747796405u+2891336453u; uint w=((s>>((s>>28u)+4u))^s)*277803737u; return (w>>22u)^w; }
uint st; float rnd(){ st=st*747796405u+2891336453u; uint w=((st>>((st>>28u)+4u))^st)*277803737u; w=(w>>22u)^w; return float(w)/4294967296.; }
float hAt(ivec2 p){ if(p.x<0||p.y<0||p.x>=uSize.x||p.y>=uSize.y) return -200.; return texelFetch(uH,p,0).r; }
vec3 nAt(ivec2 p){
  float h=hAt(p); float l=hAt(p-ivec2(1,0)), r=hAt(p+ivec2(1,0)), u=hAt(p-ivec2(0,1)), d=hAt(p+ivec2(0,1));
  float a=h-l,b=r-h,c=h-u,e=d-h;
  // at a cliff, use the side that belongs to this surface
  float gx=abs(a)>1.6*abs(b)+.6?b:(abs(b)>1.6*abs(a)+.6?a:.5*(a+b)), gy=abs(c)>1.6*abs(e)+.6?e:(abs(e)>1.6*abs(c)+.6?c:.5*(c+e));
  return normalize(vec3(-clamp(vec2(gx,gy)*uS,-5.,5.),1.));
}
// Walks a ray over the height map. Returns distance, or -1 when it gets away.
float march(vec3 p, vec3 d, float far, out ivec2 hit){
  float t=.35*(.4+rnd()), dt=.55; hit=ivec2(-1);
  for(int i=0;i<52;i++){
    vec3 q=p+d*t; if(q.z>184.||t>far) return -1.;
    ivec2 c=ivec2(q.xy*uS); float h=hAt(c);
    if(h>q.z){ hit=c; return t; }
    float gap=q.z-h; t+=max(dt, d.z<.3? min(gap*.25,6.):gap*.4)*(.75+.5*rnd()); dt*=1.06;
  }
  return -1.;
}
vec3 basis(vec3 n, vec3 l){ vec3 t=normalize(abs(n.z)<.99?cross(n,vec3(0,0,1)):cross(n,vec3(1,0,0))); return t*l.x+cross(n,t)*l.y+n*l.z; }
// The light of a spray booth: two rows of ceiling lamps along the car, a bank on each side, a pale room.
float bar(float x,float a,float b,float e){ return smoothstep(a-e,a+e,x)*(1.-smoothstep(b-e,b+e,x)); }
vec3 env(vec3 d){
  if(d.z<=.02) return uSky*.25;
  vec2 q=d.xy/d.z; float ax=abs(q.x-(uCrisp.x<1.?.012:.04));
  float cells=mix(uCrisp.y,1.,bar(abs(fract(q.y*.8+.5)-.5),-1.,.42,.05));
  float top=bar(ax,uBooth.x,uBooth.y,.075*uCrisp.x)*bar(abs(q.y),-1.,2.2,.1)*cells;
  if(uCrisp.x<1.){ // softboxes: a sharp inner edge that fades outwards, and one thin tube beside it
    float in1=smoothstep(uBooth.x-.012,uBooth.x+.012,ax), fade=exp(-max(ax-uBooth.x,0.)*9.);
    top=(in1*fade*1.15+.2*bar(ax,uBooth.x-.06,uBooth.x-.04,.008))*bar(abs(q.y),-1.,2.6,.25);
  }
  float side=bar(ax,1.5,3.2,.3*uCrisp.x)*bar(abs(q.y),-1.,3.5,.3);
  float ends=bar(q.y,1.6,2.6,.1)*bar(ax,-1.,1.1,.1);
  float k=smoothstep(uKeyDir.w,1.,dot(d,normalize(uKeyDir.xyz)));
  if(uCrisp.x<1.) return uSky*mix(2.1,.55,smoothstep(.55,1.,d.z))+uStripC*(top+side*.4+ends*.3)+uKey*k;
  return uSky*(.45+.55*d.z)+uStripC*(top+side*.55+ends*.35)+uKey*k;
}
vec3 F(vec3 f0,float c){ return f0+(1.-f0)*pow(1.-c,5.); }
vec3 brdf(vec3 n,vec3 v,vec3 l,vec3 al,float ro,float me){
  vec3 h=normalize(v+l); float nl=max(dot(n,l),0.),nv=max(dot(n,v),.05),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.);
  float a=max(ro*ro,.01),a2=a*a, D=a2/(3.14159*pow(nh*nh*(a2-1.)+1.,2.)); float k=(ro+1.)*(ro+1.)/8.;
  float G=nl/(nl*(1.-k)+k)*nv/(nv*(1.-k)+k); vec3 f0=mix(vec3(.04),al,me), f=F(f0,vh);
  return ((1.-f)*(1.-me)*al/3.14159+D*G*f/max(4.*nl*nv,.02))*nl;
}
vec3 direct(vec3 p,vec3 n,vec3 v,vec3 al,float ro,float me,bool shadow){
  if(uLights==0) return vec3(0);
  int i=min(int(rnd()*float(uLights)),uLights-1); vec4 L=uLp[i];
  float a=6.2832*rnd(), z=2.*rnd()-1., q=sqrt(1.-z*z); vec3 t=L.xyz+L.w*vec3(q*cos(a),q*sin(a),z)-p; float d=length(t); t/=d;
  if(dot(n,t)<=0.) return vec3(0); ivec2 h; if(shadow&&march(p+n*.25,t,d,h)>0.) return vec3(0);
  return min(brdf(n,v,t,al,ro,me)*uLc[i]*float(uLights)/(d*d)*1e3,vec3(12));
}
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy); st=pcg(uint(c.x)+pcg(uint(c.y)+pcg(uint(uFrame)+77u)));
  float h=hAt(c); if(h<-150.){ o=vec4(0,0,0,1); return; }
  vec4 C=texelFetch(uC,c,0), P=texelFetch(uP,c,0); vec3 al=C.rgb*C.rgb; float ro=max(C.a,.1), me=P.r, coat=P.g;
  vec3 n=nAt(c), v=vec3(0,0,1), p=vec3((vec2(c)+.5)/uS,h), L=vec3(0), d, w; float al2=dot(al,vec3(.33));
  float nv=max(n.z,.02), Fc=(.045+.955*pow(1.-nv,5.))*coat, pc=coat>0.?.4:0.;
  if(rnd()<pc){ // the clear lacquer on top
    float a=.0012,u=rnd(),f=6.2832*rnd(),ct=sqrt((1.-u)/(1.+(a*a-1.)*u)),sn=sqrt(1.-ct*ct);
    d=reflect(-v,basis(n,vec3(sn*cos(f),sn*sin(f),ct))); w=vec3(Fc/pc);
  } else {
    float k=(1.-Fc)/(1.-pc); vec3 f0=mix(vec3(.04),al,me); float ps=mix(coat>0.?0.:.35,1.,me);
    vec3 m=n; if(coat>.5&&me>.2){ uint fl=pcg(uint(c.x)*1973u+uint(c.y)*9277u); m=normalize(n+(uCrisp.x<1.?.05:.09)*vec3(float(fl&1023u)/512.-1.,float((fl>>10)&1023u)/512.-1.,0.)); }
    if(rnd()<ps){ float a=ro*ro,u=rnd(),f=6.2832*rnd(),ct=sqrt((1.-u)/(1.+(a*a-1.)*u)),sn=sqrt(1.-ct*ct);
      vec3 hh=basis(m,vec3(sn*cos(f),sn*sin(f),ct)); d=reflect(-v,hh); w=k*F(f0,max(dot(v,hh),0.))/ps; }
    else { float u=rnd(),f=6.2832*rnd(),r=sqrt(u); d=basis(n,vec3(r*cos(f),r*sin(f),sqrt(1.-u))); w=k*al*(1.-me)*.96/(1.-ps); }
  }
  if(dot(d,n)<=0.) w=vec3(0);
  if(max(w.r,max(w.g,w.b))>0.){ ivec2 q; float t=march(p+n*.3,d,1e4,q);
    if(t<0.) L+=w*env(d);
    else { vec4 c2=texelFetch(uC,q,0); vec3 a2=c2.rgb*c2.rgb,n2=nAt(q); vec3 r2=reflect(d,n2);
      L+=w*(a2*env(n2)*.5+.05*env(r2)); } }
  o=vec4(min(L,vec3(7)),1);
}`;
const cv = document.createElement("canvas"), gl = cv.getContext("webgl2", { powerPreference: "high-performance" });
gl.getExtension("EXT_color_buffer_float"); gl.getExtension("EXT_float_blend");
const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr));
gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
const U = (n) => gl.getUniformLocation(pr, n);
const tex = (unit, inf, w, h, fmt, type, data) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, inf, w, h, 0, fmt, type, data); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST); return t; };
let size, held = [];
window.gpu = () => { const e = gl.getExtension("WEBGL_debug_renderer_info"); return gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER); };
window.load = async (name, W, H, s) => {
  held.forEach((t) => gl.deleteTexture(t)); size = [W, H];
  const get = async (x) => (await fetch(`/buf/${name}.${x}`)).arrayBuffer();
  const [h, c, p] = await Promise.all(["h", "c", "p"].map(get));
  held = [tex(0, gl.R32F, W, H, gl.RED, gl.FLOAT, new Float32Array(h)), tex(1, gl.RGBA8, W, H, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(c)), tex(2, gl.RG8, W, H, gl.RG, gl.UNSIGNED_BYTE, new Uint8Array(p))];
  cv.width = W; cv.height = H; gl.uniform1i(U("uH"), 0); gl.uniform1i(U("uC"), 1); gl.uniform1i(U("uP"), 2); gl.uniform2i(U("uSize"), W, H); gl.uniform1f(U("uS"), s);
};
window.shoot = async (out, L, spp) => {
  const [W, H] = size, t0 = performance.now();
  const acc = tex(3, gl.RGBA32F, W, H, gl.RGBA, gl.FLOAT, null), fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, acc, 0);
  gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  const l = L.lights ?? []; gl.uniform1i(U("uLights"), l.length);
  if (l.length) { gl.uniform4fv(U("uLp"), l.flatMap((x) => [...x.at, x.r ?? 10])); gl.uniform3fv(U("uLc"), l.flatMap((x) => x.c)); }
  gl.uniform3fv(U("uSky"), L.sky ?? [0, 0, 0]); gl.uniform3fv(U("uKey"), L.key ?? [0, 0, 0]); gl.uniform4fv(U("uKeyDir"), L.keyDir ?? [-0.5, -0.6, 0.6, 0.6]);
  gl.uniform3fv(U("uStripC"), L.stripC ?? [0, 0, 0]); gl.uniform2fv(U("uBooth"), L.booth ?? [0.2, 0.52]); gl.uniform2fv(U("uCrisp"), L.crisp ?? [1, 0.55]);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  for (let i = 0; i < spp; i++) { gl.uniform1i(U("uFrame"), i); gl.drawArrays(gl.TRIANGLES, 0, 3); if (i % 8 === 7) { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); while (gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED) await new Promise((r) => setTimeout(r, 2)); } }
  gl.disable(gl.BLEND);
  const px = new Float32Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.FLOAT, px); gl.deleteFramebuffer(fb); gl.deleteTexture(acc);
  const rgb = new Float32Array(W * H * 3); for (let i = 0, j = 0; i < px.length; i += 4) { rgb[j++] = px[i] / spp; rgb[j++] = px[i + 1] / spp; rgb[j++] = px[i + 2] / spp; }
  await fetch(`/buf/${out}`, { method: "POST", body: rgb }); return Math.round(performance.now() - t0);
};
window.ready = true;
