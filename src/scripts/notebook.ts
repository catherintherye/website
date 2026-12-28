// The notebook on the landing page. A click on the right page turns it forward, on the left page back;
// a click on the picture glued into the left page opens that title's projects.
//
// Everything follows from one number, `p`: 0 is the first spread, 1 the second; 0.4 is the first leaf 40% of the way over.
// It runs on a critically damped spring, so a second click while a page is in the air just carries on, and
// a click on the other side takes the page back. The pages that lie flat are the pictures in the HTML, always in the same
// two boxes; only the leaf in the air is drawn, on a WebGL canvas, bent like paper: its free edge goes first, the bottom
// corner a little ahead, and the fold follows. At both ends it lies exactly on the pictures it stands for.
// Under the mouse the page that would turn lifts its corner. Without WebGL, or under reduced motion, the spread just changes.

import gsap from "gsap";

const K = 36;              // spring; damping 2√K
const LIFT = 0.23;         // how far a page peels under the mouse
const LAG = 0.38, CORNER = 0.12; // how much later the fold / the top edge follow
const EYE = 8;             // distance of the eye, in page widths
const NX = 56, NY = 18;    // mesh

const root = document.querySelector<HTMLElement>("[data-notebook]");
if (root) init(root);

function init(root: HTMLElement) {
  const pages = { l: [...root.querySelectorAll<HTMLImageElement>('[data-side="l"]')], r: [...root.querySelectorAll<HTMLImageElement>('[data-side="r"]')] };
  const buttons = [...root.querySelectorAll<HTMLButtonElement>("[data-turn]")];
  const canvas = root.querySelector<HTMLCanvasElement>("[data-leaf]")!;
  const caption = root.querySelector<HTMLElement>("[data-nb-caption]")!, captionBox = caption.closest<HTMLElement>(".caption")!;
  const texts = [...root.querySelectorAll<HTMLElement>("[data-nb-text]")]; // on phones: the page typed out
  const links = [...root.querySelectorAll<HTMLElement>("[data-nb-link]")]; // the glued-in pictures
  const titles: string[] = JSON.parse(caption.dataset.titles!);
  const last = titles.length - 1;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let leaf = reduced.matches ? null : makeLeaf(canvas, pages.l[0]);

  let p = 0, v = 0;        // where the pages are, and how fast they move
  let goal = 0, lift = 0;  // the spread asked for; the corner lifted under the mouse (−1, 0, 1)
  let wanted = 0;          // the same as goal, ahead of it while a picture is still loading
  let back = 0, backTo = 0; // which way the paper bends: 0 turning forward, 1 back
  let awake = false;

  const spread = (i: number) => [pages.l[i], pages.r[i]].filter(Boolean);
  const loaded = (i: number) => spread(i).every((im) => im.complete && im.naturalWidth);
  const load = (i: number) => Promise.all(spread(i).map((im) => { im.loading = "eager"; return im.decode().catch(() => {}); }));

  // ---- what lies flat ----
  let shown = "", linked = 0;
  // Only the open spread's picture is a link, and only while its page lies (almost) flat.
  const link = () => {
    const i = wanted === goal && Math.abs(p - goal) < LIFT + 0.02 ? goal : -1;
    if (i === linked) return;
    linked = i;
    links.forEach((a) => a.classList.toggle("is-up", Number(a.dataset.nbLink) === i));
  };
  const lay = (l: number, r: number) => {
    if (shown === `${l},${r}`) return;
    shown = `${l},${r}`;
    pages.l.forEach((im, i) => im.classList.toggle("is-up", i === l));
    pages.r.forEach((im, i) => im.classList.toggle("is-up", i === r));
  };
  const draw = () => {
    const k = Math.min(last, Math.floor(p)), f = p - k;
    // Draw the leaf before the picture under it changes, so no frame shows the next page early.
    if (f > 0 && leaf) leaf.draw(pages.r[k], pages.l[k + 1], f, back); else leaf?.clear();
    lay(k, f > 0 ? k + 1 : k);
  };

  gsap.ticker.add((_t, ms) => {
    if (!awake) return;
    const target = Math.min(last, Math.max(0, goal + lift * LIFT));
    let t = Math.min(ms, 50) / 1000;
    back = p % 1 ? back + (backTo - back) * (1 - Math.exp(-9 * t)) : backTo; // changing its mind in the air takes a moment
    while (t > 0) { // small steps: the same motion at any frame rate
      const dt = Math.min(t, 1 / 240);
      v += (K * (target - p) - 2 * Math.sqrt(K) * v) * dt;
      p += v * dt;
      t -= dt;
    }
    if (Math.abs(target - p) < 0.0008 && Math.abs(v) < 0.004) { p = target; v = 0; awake = false; }
    p = Math.min(last, Math.max(0, p));
    draw();
    link();
  });

  // ---- turning ----
  let capTimer = 0;
  const say = () => {
    buttons.forEach((b) => b.setAttribute("aria-disabled", String(Number(b.dataset.turn) < 0 ? wanted === 0 : wanted === last)));
    captionBox.classList.remove("is-in");
    texts.forEach((t) => t.classList.remove("is-on"));
    clearTimeout(capTimer);
    capTimer = window.setTimeout(() => {
      caption.innerHTML = `<span data-n>${wanted + 1} / ${titles.length}</span>${titles[wanted]}`;
      captionBox.classList.add("is-in");
      texts[wanted].classList.add("is-on");
    }, reduced.matches ? 0 : 260);
  };
  const turn = async (dir: number) => {
    const to = Math.min(last, Math.max(0, wanted + dir));
    if (to === wanted) return;
    wanted = to;
    lift = 0;
    say();
    link();
    if (!loaded(to)) await load(to);
    if (wanted !== to) return; // clicked on meanwhile: that click carries on
    goal = to;
    backTo = dir < 0 ? 1 : 0;
    if (!leaf || reduced.matches) { p = goal; v = 0; leaf?.clear(); lay(goal, goal); link(); return; }
    awake = true;
  };
  buttons.forEach((b) => {
    const dir = Number(b.dataset.turn);
    b.addEventListener("click", () => turn(dir));
    b.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || !leaf || reduced.matches || lift === dir || awake) return; // let a turning page land first
      const next = goal + dir;
      if (next < 0 || next > last || !loaded(next)) return;
      lift = dir; backTo = dir < 0 ? 1 : 0; awake = true;
    });
    b.addEventListener("pointerleave", () => { if (lift) { lift = 0; awake = true; } });
    b.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); turn(e.key === "ArrowRight" ? 1 : -1); }
    });
  });

  // ---- size ----
  new ResizeObserver(() => { leaf?.resize(); draw(); }).observe(canvas);
  canvas.addEventListener("webglcontextlost", () => { leaf = null; p = goal; v = 0; awake = false; lay(goal, goal); link(); });

  // The pictures for the first turns, once the notebook is near.
  new IntersectionObserver((es, io) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect();
    titles.reduce((chain, _t, i) => chain.then(() => load(i)).then(() => leaf?.warm(spread(i))), Promise.resolve() as Promise<unknown>);
  }, { rootMargin: "100% 0px" }).observe(root);
}

// ---------- the leaf in the air ----------
// Units: one page width; the fold is x = 0, z comes towards the eye.
function makeLeaf(canvas: HTMLCanvasElement, page: HTMLImageElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const A = page.height / page.width || 1793 / 1240; // height of a page

  const VIEW = `uniform vec2 scale, fold; const float EYE = ${EYE.toFixed(1)};
    vec4 view(vec3 q) { float w = (EYE - q.z) / EYE; return vec4(q.xy * scale + fold * w, -q.z * 0.5 * w, w); }`;
  const program = (vs: string, fs: string) => {
    const pr = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, `#version 300 es\nprecision highp float;\n${src}`); gl.compileShader(sh); gl.attachShader(pr, sh);
    }
    gl.linkProgram(pr);
    return gl.getProgramParameter(pr, gl.LINK_STATUS) ? pr : null;
  };
  // pos; at: 0–1 from the fold to the free edge and from the top down; turn: this spot's angle, 0 (right) – π (left)
  const paper = program(
    `in vec3 pos; in vec2 at; in float turn; out vec2 uv; out float ang; ${VIEW}
     void main() { uv = at; ang = turn; gl_Position = view(pos); }`,
    `in vec2 uv; in float ang; uniform sampler2D front, back; out vec4 o;
     void main() {
       bool f = gl_FrontFacing;
       float g = f ? texture(front, uv, -0.6).r : texture(back, vec2(1.0 - uv.x, uv.y), -0.6).r;
       g *= 1.0 - (f ? 0.13 : 0.24) * sin(ang);
       vec2 c = vec2(uv.x, abs(uv.y - 0.5) * ${A.toFixed(5)}) - vec2(1.0 - 0.029, ${(A / 2 - 0.029).toFixed(5)}); // rounded outer corners
       float d = min(max(c.x, c.y), 0.0) + length(max(c, 0.0)) - 0.029, e = fwidth(d);
       float a = 1.0 - smoothstep(-e, 0.0, d);
       if (a < 0.01) discard;
       o = vec4(vec3(g) * a, a);
     }`);
  // the shadow it throws on the two flat pages: reach right / left at the top and at the bottom, and height above them
  const shade = program(
    `in vec3 pos; out vec2 q; ${VIEW} void main() { q = pos.xy; gl_Position = view(pos); }`,
    `in vec2 q; uniform vec4 reach; uniform float high; out vec4 o;
     void main() {
       float v = 0.5 - q.y / ${A.toFixed(5)}, r = q.x > 0.0 ? mix(reach.x, reach.y, v) : mix(reach.z, reach.w, v);
       float soft = 0.02 + 0.3 * high, far = r + 0.22 * high;
       float a = 0.34 * smoothstep(0.0, 0.25, high) * (1.0 - smoothstep(far - soft, far + soft, abs(q.x)));
       o = vec4(0.0, 0.0, 0.0, a);
     }`);
  if (!paper || !shade) return null;

  // ---- mesh ----
  const N = (NX + 1) * (NY + 1), data = new Float32Array(N * 6), index: number[] = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + NX + 1;
    index.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const buffer = (target: number, d: AllowSharedBufferSource | null, size = 0) => {
    const b = gl.createBuffer(); gl.bindBuffer(target, b);
    if (d) gl.bufferData(target, d, gl.STATIC_DRAW); else gl.bufferData(target, size, gl.DYNAMIC_DRAW);
    return b;
  };
  const sheet = gl.createVertexArray(); gl.bindVertexArray(sheet);
  const verts = buffer(gl.ARRAY_BUFFER, null, data.byteLength);
  buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index));
  [["pos", 3, 0], ["at", 2, 12], ["turn", 1, 20]].forEach(([n, size, off]) => {
    const l = gl.getAttribLocation(paper, n as string);
    gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size as number, gl.FLOAT, false, 24, off as number);
  });
  const table = gl.createVertexArray(); gl.bindVertexArray(table);
  const h = A / 2;
  buffer(gl.ARRAY_BUFFER, new Float32Array([-1, h, 0, -1, -h, 0, 1, h, 0, 1, -h, 0]));
  { const l = gl.getAttribLocation(shade, "pos"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0); }
  gl.bindVertexArray(null);

  // How the paper lies when the leaf is `f` of the way over. Returns how far its shadow reaches and how high it stands.
  const smooth = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
  const bend = (f: number, back: number) => {
    const reach = [0, 0, 0, 0], ds = 1 / NX;
    let high = 0, o = 0;
    for (let j = 0; j <= NY; j++) {
      const v = j / NY;
      // 0–1 over the turn; turning back is the same thing seen from the other side, so there too the free edge goes first
      const over = (f: number, s: number) => smooth(f * (1 + LAG + CORNER) - CORNER * (1 - v) - LAG * (1 - s));
      const angle = (s: number) => Math.PI * ((back < 1 ? (1 - back) * over(f, s) : 0) + (back > 0 ? back * (1 - over(1 - f, s)) : 0));
      let x = 0, z = 0, max = 0, min = 0;
      for (let i = 0; i <= NX; i++) {
        const s = i * ds;
        if (i) { const a = angle(s - ds / 2); x += Math.cos(a) * ds; z += Math.sin(a) * ds; }
        max = Math.max(max, x); min = Math.min(min, x); high = Math.max(high, z);
        data[o++] = x; data[o++] = (0.5 - v) * A; data[o++] = z; data[o++] = s; data[o++] = v; data[o++] = angle(s);
      }
      if (j === 0) { reach[0] = max; reach[2] = -min; }
      if (j === NY) { reach[1] = max; reach[3] = -min; }
    }
    return { reach, high };
  };

  // ---- pictures ----
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  const textures = new Map<string, WebGLTexture>();
  const texture = (im: HTMLImageElement) => {
    const key = im.currentSrc || im.src;
    let t = textures.get(key);
    if (t) return t;
    t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, im); // black and white: one channel is enough
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    textures.set(key, t);
    return t;
  };

  // ---- where the pages are on the canvas ----
  let scale = [1, 1], fold = [0, 0], clean = true;
  const resize = () => {
    const c = canvas.getBoundingClientRect(), b = page.getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1);
    if (!c.width) return;
    canvas.width = Math.round(c.width * dpr); canvas.height = Math.round(c.height * dpr);
    scale = [(2 * b.width) / c.width, (2 * b.height) / A / c.height];
    fold = [((b.right - c.left) / c.width) * 2 - 1, 1 - ((b.top + b.height / 2 - c.top) / c.height) * 2];
    clean = true;
  };
  resize();
  const at = (pr: WebGLProgram, n: string) => gl.getUniformLocation(pr, n);
  const u = {
    p: { scale: at(paper, "scale"), fold: at(paper, "fold"), front: at(paper, "front"), back: at(paper, "back") },
    s: { scale: at(shade, "scale"), fold: at(shade, "fold"), reach: at(shade, "reach"), high: at(shade, "high") },
  };

  return {
    resize,
    clear() {
      if (clean) return;
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      clean = true;
    },
    warm(ims: HTMLImageElement[]) { ims.forEach((im) => im.naturalWidth && texture(im)); },
    draw(front: HTMLImageElement, back: HTMLImageElement, f: number, way: number) {
      const { reach, high } = bend(f, way);
      const a = texture(front), b = texture(back);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(shade); gl.bindVertexArray(table);
      gl.uniform2f(u.s.scale, scale[0], scale[1]); gl.uniform2f(u.s.fold, fold[0], fold[1]);
      gl.uniform4f(u.s.reach, reach[0], reach[1], reach[2], reach[3]); gl.uniform1f(u.s.high, high);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(paper); gl.bindVertexArray(sheet);
      gl.bindBuffer(gl.ARRAY_BUFFER, verts); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
      gl.uniform2f(u.p.scale, scale[0], scale[1]); gl.uniform2f(u.p.fold, fold[0], fold[1]);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a); gl.uniform1i(u.p.front, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b); gl.uniform1i(u.p.back, 1);
      gl.activeTexture(gl.TEXTURE0);
      gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
      clean = false;
    },
  };
}
