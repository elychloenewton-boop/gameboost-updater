// The app's own rocket and snow, drawn live. No library: the shapes are the ones from the app, see
// GameBoost\Stage\RocketModel.cs, SnowCrystal.cs and SnowLedge.cs.
// "calmly" says if the page should stand still, see page.js.

// How well this device keeps up. Fewer flakes and a coarser rocket when it does not; it never goes back up, so nothing flickers.
const pace = {
  quality: 1,
  slow: 0,
  seen: 0,
  onChange: [],
  // gone: milliseconds since the last picture. Long pauses are a hidden tab, not a slow device.
  note(gone) {
    if (gone > 250 || this.quality < 0.5 || calmly.isLess || calmly.wish === "full") return;
    this.seen++;
    if (gone > 26) this.slow++;
    if (this.seen < 90) return;
    if (this.slow > 45) {
      this.set(this.quality * 0.7);
      if (this.quality < 0.5) calmly.tooMuch();
    }
    this.seen = this.slow = 0;
  },
  set(quality) {
    if (quality === this.quality) return;
    this.quality = quality;
    this.onChange.forEach((tell) => tell());
  },
};
// What somebody chose under Look comes first.
const setPace = () => pace.set(calmly.isLess ? 0.5 : 1);
setPace();
calmly.addEventListener("change", setPace);

const RocketShape = (() => {
  const SIDES = 48,
    TIP = 1.74,
    FIN_END = -0.3,
    NOZZLE = -0.13,
    SHOULDER = 1.16;
  const rgb = (r, g, b) => [r / 255, g / 255, b / 255];
  const WHITE = rgb(246, 245, 242),
    RED = rgb(255, 77, 46),
    DARK = rgb(58, 61, 70),
    RING = rgb(200, 203, 209),
    GLASS = rgb(74, 160, 214),
    SHINE = rgb(208, 238, 255),
    CORE = rgb(255, 224, 160);
  const data = [];

  // Without normals of its own a face is flat.
  function triangle(points, normals, color, fire) {
    const [a, b, c] = points;
    const u = b.map((v, i) => v - a[i]),
      w = c.map((v, i) => v - a[i]);
    const flat = [
      u[1] * w[2] - u[2] * w[1],
      u[2] * w[0] - u[0] * w[2],
      u[0] * w[1] - u[1] * w[0],
    ];
    const long = Math.hypot(...flat);
    if (long < 1e-9) return; // At a tip two corners are the same.
    points.forEach((p, i) =>
      data.push(...p, ...(normals ? normals[i] : flat.map((v) => v / long)), ...color, fire),
    );
  }
  function side(p, color, fire = 0, n) {
    for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]])
      triangle([p[i], p[j], p[k]], n && [n[i], n[j], n[k]], color, fire);
  }
  // A smooth line through the given [radius, height] points.
  function smooth(points, steps = 6) {
    const out = [];
    for (let i = 0; i + 1 < points.length; i++) {
      const [a, b, c, d] = [points[i - 1] || points[i], points[i], points[i + 1], points[i + 2] || points[i + 1]];
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        out.push(
          [0, 1].map(
            (k) =>
              0.5 *
              (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t),
          ),
        );
      }
    }
    out.push(points.at(-1));
    return out.map(([r, y]) => [Math.max(0, r), y]);
  }
  // Takes an outline once around the upright axis, shaded round.
  function turned(outline, color, place = (p) => p, fire = 0, turn = (n) => n) {
    const middle = outline.reduce((sum, p) => sum + p[1], 0) / outline.length;
    const lean = outline.map((p, i) => {
      const a = outline[Math.max(0, i - 1)],
        b = outline[Math.min(outline.length - 1, i + 1)];
      let out = b[1] - a[1],
        up = a[0] - b[0];
      // Away from the axis, or away from the middle where the outline runs flat.
      if (out < -1e-9 || (Math.abs(out) <= 1e-9 && up * (p[1] - middle) < 0)) [out, up] = [-out, -up];
      const long = Math.hypot(out, up) || 1;
      return [out / long, up / long];
    });
    const at = (i, s) => {
      const angle = (s * 2 * Math.PI) / SIDES,
        [r, y] = outline[i],
        [out, up] = lean[i];
      return [
        place([r * Math.sin(angle), y, r * Math.cos(angle)]),
        turn([out * Math.sin(angle), up, out * Math.cos(angle)]),
      ];
    };
    for (let i = 0; i + 1 < outline.length; i++)
      for (let s = 0; s < SIDES; s++) {
        const four = [at(i, s), at(i, s + 1), at(i + 1, s + 1), at(i + 1, s)];
        side(four.map((v) => v[0]), color, fire, four.map((v) => v[1]));
      }
  }
  const curve = (from, over, to, t) =>
    from.map((v, i) => (1 - t) ** 2 * v + 2 * (1 - t) * t * over[i] + t * t * to[i]);
  function fin(angle, startsLower) {
    const STEPS = 20,
      INSIDE = 0.24,
      start = startsLower ? -0.18 : 0;
    const steps = [...Array(STEPS + 1).keys()].map((i) => i / STEPS);
    const upper = steps.map((t) => curve([0.4, 0.66 + start], [0.86, 0.5 + start], [0.9, -0.02], t));
    const lower = steps.map((t) => curve([INSIDE, 0.04], [0.6, 0.12], [0.72, FIN_END], t));
    const at = ([x, y], s) => {
      const half = ((s * 0.11) / 2) * (1 - (0.5 * (x - INSIDE)) / (0.9 - INSIDE));
      return [
        x * Math.sin(angle) + half * Math.cos(angle),
        y,
        x * Math.cos(angle) - half * Math.sin(angle),
      ];
    };
    for (let i = 0; i < STEPS; i++) {
      const [a, b, c, d] = [upper[i], upper[i + 1], lower[i + 1], lower[i]];
      side([at(a, 1), at(d, 1), at(c, 1), at(b, 1)], RED);
      side([at(a, -1), at(b, -1), at(c, -1), at(d, -1)], RED);
      side([at(a, 1), at(b, 1), at(b, -1), at(a, -1)], RED);
      side([at(d, 1), at(d, -1), at(c, -1), at(c, 1)], RED);
    }
    // The blunt end of the fin.
    side([at(upper[STEPS], 1), at(lower[STEPS], 1), at(lower[STEPS], -1), at(upper[STEPS], -1)], RED);
  }

  const hull = smooth([[0.29, 0], [0.41, 0.24], [0.47, 0.6], [0.455, 0.92], [0.385, SHOULDER]], 8);
  turned(hull, WHITE);
  turned(smooth([[0.385, SHOULDER], [0.3, 1.38], [0.17, 1.6], [0.07, 1.71], [0, TIP]], 6), RED);
  // Two trims, a hair above the hull.
  turned([[0.392, SHOULDER - 0.035], [0.394, SHOULDER], [0.386, SHOULDER + 0.015]], RING);
  turned([[0.335, 0.075], [0.375, 0.15]], RED);
  turned([[0, -0.01], [0.27, -0.01], [0.29, 0.01]], DARK);
  turned([[0.25, 0], [0.3, NOZZLE]], DARK);
  turned([[0.3, NOZZLE], [0, NOZZLE]], DARK);
  fin(0, true); // Stays clear of the window.
  fin((2 * Math.PI) / 3, false);
  fin((-2 * Math.PI) / 3, false);
  // The round window, set on the front.
  const lean = (84 * Math.PI) / 180;
  const roll = ([x, y, z]) => [
    x,
    y * Math.cos(lean) - z * Math.sin(lean),
    y * Math.sin(lean) + z * Math.cos(lean),
  ];
  const onHull = (p) => roll(p).map((v, i) => v + [0, 0.83, 0.43][i]);
  turned(smooth([[0.235, -0.04], [0.245, 0.04], [0.215, 0.085], [0.18, 0.075], [0.17, 0.03]], 4), RING, onHull, 0, roll);
  turned(smooth([[0.172, 0.04], [0.13, 0.085], [0.07, 0.105], [0, 0.11]], 5), GLASS, onHull, 0, roll);
  const glint = (p) => onHull([p[0] - 0.062, p[1], p[2] - 0.062]);
  turned([[0.038, 0.112], [0, 0.118]], SHINE, glint, 0, roll);
  const body = data.length / 10;
  const below = ([x, y, z]) => [x, y + NOZZLE, z];
  turned(smooth([[0.22, 0], [0.265, -0.13], [0.19, -0.34], [0.08, -0.52], [0, -0.68]], 5), RED, below, 1);
  turned(smooth([[0.13, 0], [0.155, -0.1], [0.085, -0.27], [0, -0.44]], 5), CORE, below, 1);
  return { data: new Float32Array(data), body, all: data.length / 10, NOZZLE, MIDDLE: 0.72, FIN_END };
})();

const ROCKET_VERTEX = `
attribute vec3 p, n, c; attribute float f;
uniform mat3 turn; uniform vec2 size; uniform vec3 place; uniform float flame, time;
varying vec3 vn, vc; varying float vf, vd;
void main() {
  vec3 q = p;
  float d = ${RocketShape.NOZZLE} - q.y;
  if (f > .5) {
    q.y = ${RocketShape.NOZZLE} - d * flame * (1. + .09 * sin(time * 37.) + .06 * sin(time * 61.));
    q.x += d * .16 * sin(time * 29. + d * 7.);
    q.z += d * .16 * cos(time * 25. + d * 6.);
  }
  q.y -= ${RocketShape.MIDDLE};
  vec3 v = turn * q;
  vec2 at = place.xy + vec2(v.x, -v.y) * place.z / (1. - v.z / 8.);
  gl_Position = vec4(at.x / size.x * 2. - 1., 1. - at.y / size.y * 2., -v.z * .2, 1.);
  vn = turn * n; vc = c; vf = f; vd = d;
}`;
const ROCKET_FRAGMENT = `
precision mediump float;
uniform float burn;
varying vec3 vn, vc; varying float vf, vd;
void main() {
  if (vf > .5) {
    float a = 1. - smoothstep(.2, .68, vd);
    gl_FragColor = vec4(vc * a, a);
    return;
  }
  vec3 n = normalize(vn);
  if (n.z < -.25) n = -n;
  float key = max(dot(n, normalize(vec3(-.5, .75, .62))), 0.);
  float back = max(dot(n, normalize(vec3(.9, .1, .25))), 0.);
  float fire = max(dot(n, normalize(vec3(-.25, -1., .2))), 0.) * min(burn, 1.6);
  float shine = pow(max(dot(n, normalize(vec3(-.28, .42, .86))), 0.), 26.);
  float rim = pow(1. - clamp(n.z, 0., 1.), 3.);
  vec3 color = vc * (.34 + key * .7 + back * .16) + rim * .1 + vec3(1., .3, .12) * fire * .36 * (.35 + vc) + shine * .16;
  gl_FragColor = vec4(color, 1.);
}`;
// Round lights: the shine around the fire, and sparks.
const LIGHT_VERTEX = `
attribute vec4 a; attribute vec4 c; uniform vec2 size; uniform float ratio;
varying vec4 vc;
void main() { gl_Position = vec4(a.x / size.x * 2. - 1., 1. - a.y / size.y * 2., a.w, 1.); gl_PointSize = a.z * ratio; vc = c; }`;
const LIGHT_FRAGMENT = `
precision mediump float; varying vec4 vc;
void main() { float d = max(0., 1. - length(gl_PointCoord - .5) * 2.); gl_FragColor = vec4(vc.rgb * d * d * vc.a, 0.); }`;

class Rocket {
  // pose(time, seconds, width, height) says where the rocket is: x and y in pixels, unit in pixels, tilt, pitch and
  // spin in radians, flame from 0 (out) up.
  constructor(canvas, pose) {
    Object.assign(this, { canvas, pose, sparks: [], time: 0, last: 0, frame: 0, seen: false });
    // Nothing is made ready before it is nearly on the screen.
    new IntersectionObserver(([entry]) => {
      this.seen = entry.isIntersecting;
      if (this.seen && !this.isStarted) this.start();
      this.wake();
    }, { rootMargin: "200px" }).observe(canvas);
  }
  start() {
    this.isStarted = true;
    const { canvas } = this,
      gl = canvas.getContext("webgl", { antialias: true, alpha: true, powerPreference: "low-power" });
    if (!gl) return this.giveUp();
    this.gl = gl;
    try {
      this.body = this.program(ROCKET_VERTEX, ROCKET_FRAGMENT, ["p", "n", "c", "f"]);
      this.light = this.program(LIGHT_VERTEX, LIGHT_FRAGMENT, ["a", "c"]);
    } catch {
      return this.giveUp();
    }
    this.shape = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.shape);
    gl.bufferData(gl.ARRAY_BUFFER, RocketShape.data, gl.STATIC_DRAW);
    this.lights = gl.createBuffer();
    this.biggest = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1];
    canvas.addEventListener("webglcontextlost", () => this.giveUp());
    new ResizeObserver(() => this.resize()).observe(canvas);
    pace.onChange.push(() => this.gl && this.resize());
    calmly.addEventListener("change", () => this.wake());
    this.resize();
  }
  giveUp() {
    this.gl = null;
    this.canvas.parentElement.classList.add("flat");
  }
  program(vertex, fragment, names) {
    const gl = this.gl,
      program = gl.createProgram();
    for (const [type, text] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    const uniforms = {};
    for (let i = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
      const { name } = gl.getActiveUniform(program, i);
      uniforms[name] = gl.getUniformLocation(program, name);
    }
    return { program, uniforms, places: names.map((name) => gl.getAttribLocation(program, name)) };
  }
  resize() {
    this.ratio = Math.min(devicePixelRatio || 1, 1.5) * pace.quality;
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    this.canvas.width = Math.max(1, Math.round(this.width * this.ratio));
    this.canvas.height = Math.max(1, Math.round(this.height * this.ratio));
    this.wake();
  }
  wake() {
    if (this.gl && this.seen && !this.frame) this.frame = requestAnimationFrame((now) => this.draw(now));
  }
  draw(now) {
    this.frame = 0;
    if (!this.gl || !this.seen) return;
    if (calmly.isLess && now - this.last < 30) return this.wake(); // Half as many pictures.
    const seconds = Math.max(0, Math.min(0.05, (now - this.last) / 1000 || 0));
    this.last = now;
    this.time += seconds;
    const pose = this.pose(this.time, seconds, this.width, this.height);
    this.paint(pose, seconds);
    if (!calmly.matches) this.wake();
  }
  paint({ x, y, unit, tilt, pitch, spin, flame }, seconds) {
    const { gl, width, height } = this;
    const [sz, cz, sx, cx, sy, cy] = [tilt, pitch, spin].flatMap((v) => [Math.sin(v), Math.cos(v)]);
    // Around its own axis first, then forwards, then to the side.
    const turn = [
      cz * cy - sz * sx * sy, sz * cy + cz * sx * sy, -cx * sy,
      -sz * cx, cz * cx, sx,
      cz * sy + sz * sx * cy, sz * sy - cz * sx * cy, cx * cy,
    ];
    const ahead = [turn[3], -turn[4]];
    const low = (RocketShape.NOZZLE - RocketShape.MIDDLE - 0.12) * unit;
    const fire = [x + ahead[0] * low, y + ahead[1] * low];

    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const flicker = 1 + 0.07 * Math.sin(this.time * 33) + 0.05 * Math.sin(this.time * 57);
    const wide = (size) => Math.min(size, this.biggest / this.ratio);
    if (flame > 0.02)
      this.shine([
        [...fire, wide(unit * 3.6 * flicker), 0, 1, 0.24, 0.1, 0.42 * Math.min(1, flame)],
        [fire[0] - ahead[0] * unit * 0.3, fire[1] - ahead[1] * unit * 0.3, wide(unit * 1.7 * flicker), 0, 1, 0.5, 0.2, 0.55 * Math.min(1, flame)],
      ]);

    const { program, uniforms, places } = this.body;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.shape);
    let from = 0;
    places.forEach((place, i) => {
      const count = i < 3 ? 3 : 1;
      gl.enableVertexAttribArray(place);
      gl.vertexAttribPointer(place, count, gl.FLOAT, false, 40, from);
      from += count * 4;
    });
    gl.uniformMatrix3fv(uniforms.turn, false, turn);
    gl.uniform2f(uniforms.size, width, height);
    gl.uniform3f(uniforms.place, x, y, unit);
    gl.uniform1f(uniforms.flame, flame);
    gl.uniform1f(uniforms.burn, flame);
    gl.uniform1f(uniforms.time, this.time);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.drawArrays(gl.TRIANGLES, 0, RocketShape.body);
    gl.depthMask(false);
    if (flame > 0.02) gl.drawArrays(gl.TRIANGLES, RocketShape.body, RocketShape.all - RocketShape.body);
    gl.depthMask(true);
    gl.disable(gl.DEPTH_TEST);

    // Sparks fly out behind.
    if (flame > 0.3 && seconds > 0)
      for (let i = Math.random() < flame * seconds * 34 ? 1 + (flame > 1.8) : 0; i > 0; i--) {
        const off = (Math.random() - 0.5) * 0.7,
          speed = unit * (1.6 + Math.random() * 2.2);
        this.sparks.push({
          x: fire[0], y: fire[1], age: 0, life: 0.5 + Math.random() * 0.8, size: 3 + Math.random() * 6,
          vx: (-ahead[0] + ahead[1] * off) * speed, vy: (-ahead[1] - ahead[0] * off) * speed,
        });
      }
    this.sparks = this.sparks.filter((spark) => (spark.age += seconds) < spark.life);
    if (this.sparks.length)
      this.shine(
        this.sparks.map((spark) => {
          spark.x += spark.vx * seconds;
          spark.y += spark.vy * seconds;
          const left = 1 - spark.age / spark.life;
          return [spark.x, spark.y, spark.size * (0.5 + left) * 1.6, 0, 1, 0.28 + 0.5 * left, 0.1 + 0.35 * left, left * 1.5];
        }),
      );
  }
  shine(list) {
    const { gl } = this,
      { program, uniforms, places } = this.light;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lights);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list.flat()), gl.DYNAMIC_DRAW);
    places.forEach((place, i) => {
      gl.enableVertexAttribArray(place);
      gl.vertexAttribPointer(place, 4, gl.FLOAT, false, 32, i * 16);
    });
    gl.uniform2f(uniforms.size, this.width, this.height);
    gl.uniform1f(uniforms.ratio, this.ratio);
    gl.drawArrays(gl.POINTS, 0, list.length);
  }
}

// Ice crystals the way they grow: one arm with its side branches, six times.
const CRYSTALS = [
  { branches: [[0.34, 0.2], [0.56, 0.32], [0.78, 0.2]], rings: [] },
  { branches: [[0.66, 0.34]], rings: [0.3] },
  { branches: [[0.42, 0.3], [0.72, 0.22]], rings: [0.2] },
  { branches: [[0.26, 0.14], [0.42, 0.26], [0.58, 0.32], [0.74, 0.22], [0.88, 0.12]], rings: [] },
];
// Snow over the whole page. It lands on panels and buttons and builds heaps there, until something knocks it off.
const near = (v) => Math.max(0, Math.min(v, 1));

// What falls in each season: colours on dark and on light, and the shapes instead of ice crystals. Sizes are around a
// middle of 0, up to 44 to each side. Only winter builds heaps.
const DRESSES = {
  winter: { colors: [["#fff"], ["#7d95b3"]], heaps: true },
  newyear: {
    colors: [["#ffd76a", "#fff3cf", "#ff8468", "#ffffff"], ["#a87400", "#8a6a1c", "#d23a1d", "#6b7484"]],
    shapes: [star, star, ribbon, star],
  },
  halloween: { colors: [["#ff8a3c", "#8b6fd6", "#ff8a3c", "#a9acb5"], ["#c45410", "#4b3594", "#c45410", "#4b505b"]], shapes: [leaf, bat, leaf, bat] },
  release: { colors: [["#ff4d2e", "#ffffff", "#ff8468", "#b9bcc4"], ["#d23a1d", "#2c2e35", "#b52c12", "#6b7484"]], shapes: [ribbon, star, ribbon, ribbon] },
};
DRESSES.birthday = DRESSES.release;
function star(pen) {
  pen.beginPath();
  for (let i = 0; i < 8; i++) {
    const far = i % 2 ? 9 : 42;
    pen.lineTo(far * Math.cos((i * Math.PI) / 4), far * Math.sin((i * Math.PI) / 4));
  }
  pen.fill();
}
function ribbon(pen) {
  pen.beginPath();
  pen.roundRect(-13, -30, 26, 60, 5);
  pen.fill();
}
function leaf(pen) {
  pen.beginPath();
  pen.moveTo(0, -42);
  pen.quadraticCurveTo(34, -8, 0, 30);
  pen.quadraticCurveTo(-34, -8, 0, -42);
  pen.fill();
  pen.fillRect(-2, 26, 4, 16);
}
function bat(pen) {
  pen.beginPath();
  pen.moveTo(0, 14);
  for (const way of [1, -1]) {
    pen.moveTo(0, 16);
    pen.quadraticCurveTo(way * 12, 4, way * 22, 14);
    pen.quadraticCurveTo(way * 30, 4, way * 44, 8);
    pen.quadraticCurveTo(way * 34, -18, way * 10, -14);
    pen.lineTo(way * 7, -22);
    pen.lineTo(0, -14);
  }
  pen.fill();
}
class Snowfall {
  constructor(canvas) {
    Object.assign(this, {
      canvas, pen: canvas.getContext("2d"), flakes: [], clumps: [], ledges: [], grounds: [], quiet: [],
      width: 0, height: 0, last: 0, frame: 0, scrolled: scrollY, isOn: true, mouse: null,
    });
    pace.onChange.push(() => this.resize());
    new ResizeObserver(() => this.resize()).observe(canvas);
    calmly.addEventListener("change", () => this.wake());
    addEventListener("scroll", () => this.wake(), { passive: true });
    // Moving the mouse stirs the air.
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const { mouse } = this,
        gone = mouse ? Math.max(8, e.timeStamp - mouse.time) / 1000 : 1;
      this.mouse = {
        x: e.clientX, y: e.clientY, time: e.timeStamp, isNew: true,
        vx: mouse ? (e.clientX - mouse.x) / gone : 0, vy: mouse ? (e.clientY - mouse.y) / gone : 0,
      };
    });
  }
  // One set of stamps for the dark parts of the page and one for the light parts; the dot is always the last of each.
  dress(season) {
    const { colors, shapes, heaps } = DRESSES[season];
    this.heaps = !!heaps;
    this.stamps = colors.map((set) => [
      ...CRYSTALS.map((crystal, i) => (shapes ? this.shape(shapes[i], set[i]) : this.crystal(crystal, set[0]))),
      this.dot(set[0]),
    ]);
  }
  shape(draw, color) {
    const [canvas, pen] = this.sheet();
    pen.fillStyle = color;
    draw(pen);
    return canvas;
  }
  sheet() {
    const canvas = document.createElement("canvas"),
      pen = canvas.getContext("2d");
    canvas.width = canvas.height = 96;
    pen.translate(48, 48);
    return [canvas, pen];
  }
  dot(color) {
    const [canvas, pen] = this.sheet(),
      soft = pen.createRadialGradient(0, 0, 0, 0, 0, 46);
    soft.addColorStop(0, color);
    soft.addColorStop(0.5, color);
    soft.addColorStop(1, color + (color.length > 4 ? "00" : "0"));
    pen.fillStyle = soft;
    pen.fillRect(-48, -48, 96, 96);
    return canvas;
  }
  crystal({ branches, rings }, color) {
    const [canvas, pen] = this.sheet();
    pen.strokeStyle = color;
    pen.lineCap = "round";
    pen.lineWidth = 3.8;
    const polar = (long, degrees) => [long * 44 * Math.cos((degrees * Math.PI) / 180), long * 44 * Math.sin((degrees * Math.PI) / 180)];
    pen.beginPath();
    for (let turn = 0; turn < 360; turn += 60) {
      pen.moveTo(0, 0);
      pen.lineTo(...polar(1, turn));
      for (const [at, long] of branches)
        for (const way of [-60, 60]) {
          const [x, y] = polar(at, turn),
            [dx, dy] = polar(long, turn + way);
          pen.moveTo(x, y);
          pen.lineTo(x + dx, y + dy);
        }
      for (const ring of rings) {
        pen.moveTo(...polar(ring, turn));
        pen.lineTo(...polar(ring, turn + 60));
      }
    }
    pen.stroke();
    return canvas;
  }
  resize() {
    if (!this.isOn) return;
    const { clientWidth: width, clientHeight: height } = this.canvas;
    this.ratio = Math.min(devicePixelRatio || 1, 1.5) * pace.quality;
    this.canvas.width = Math.round(width * this.ratio);
    this.canvas.height = Math.round(height * this.ratio);
    // Flakes that are already falling stay where they are.
    this.flakes.forEach((flake) => (flake.x *= width / (this.width || width)));
    this.width = width;
    this.height = height;
    // Phones get fewer: less to see through, and kinder to the battery.
    const count = Math.round(Math.max(20, Math.min(150, (width * height) / (width < 700 ? 13000 : 9500))) * pace.quality ** 2);
    this.flakes.length = Math.min(this.flakes.length, count);
    while (this.flakes.length < count) this.flakes.push(this.flake(this.flakes.length % 2 === 0, Math.random() * height));
    this.wake();
  }
  // The closer a flake is, the bigger, brighter and faster.
  flake(isCrystal, y) {
    const close = Math.random() ** 1.7;
    return {
      isCrystal, close, y, x: Math.random() * this.width, vx: 0, vy: 0, age: -1, ledge: null,
      stamp: isCrystal ? Math.floor(Math.random() * CRYSTALS.length) : CRYSTALS.length,
      size: isCrystal ? 5 + close * 15 : 1.4 + close * 2.6,
      speed: 30 + close * 62 + Math.random() * 16,
      sway: Math.random() * 7, turn: Math.random() * 6, spin: (Math.random() - 0.5) * 1.3,
      flip: Math.random() * 6, tumble: 0.5 + Math.random() * 1.4,
      light: isCrystal ? 0.42 + close * 0.45 : 0.3 + Math.random() * 0.45,
    };
  }
  set on(value) {
    // Switched on again, it starts to fall from the top.
    if (value && !this.isOn) this.flakes = this.flakes.map((flake) => this.flake(flake.isCrystal, -30 - Math.random() * this.height));
    if (!value)
      this.ledges.forEach((ledge) => {
        ledge.clear(0.12);
        ledge.settle(1);
      });
    this.isOn = value;
    this.canvas.classList.toggle("away", !value);
    if (value) return this.resize();
    // Faded out: its picture no longer takes up memory.
    setTimeout(() => {
      if (!this.isOn) this.canvas.width = this.canvas.height = 0;
    }, 700);
  }
  wake() {
    if (this.isOn && this.stamps && this.width && !this.frame) this.frame = requestAnimationFrame((now) => this.draw(now));
  }
  // Something bumped into these: their snow comes off.
  shake(ledges = this.ledges, push = 0) {
    if (!this.isOn || !this.heaps || calmly.matches) return;
    for (const ledge of ledges) {
      const { left, top } = ledge.panel.getBoundingClientRect();
      if (top < -20 || top > this.height) continue;
      const count = Math.min(90, Math.round((ledge.long / 9) * (0.2 + ledge.fill)));
      for (let i = 0; i < count; i++) {
        const x = ledge.from + Math.random() * ledge.long;
        this.clump(left + x, top - ledge.height(x) * Math.random(), (Math.random() - 0.5) * (60 + push), -push * (0.3 + Math.random()));
      }
      ledge.clear();
    }
    this.wake();
  }
  // The same for a single button or panel.
  knock(panel, push) {
    this.shake(this.ledges.filter((ledge) => ledge.panel === panel), push);
  }
  clump(x, y, vx, vy) {
    if (this.clumps.length < 400)
      this.clumps.push({ x, y, vx, vy, age: 0, life: 0.9 + Math.random() * 0.9, size: 1.8 + Math.random() ** 2 * 7 });
  }
  // The mouse goes through a heap and throws the snow aside.
  plough(edges) {
    const { mouse } = this,
      speed = Math.hypot(mouse.vx, mouse.vy);
    mouse.isNew = false;
    if (speed < 60) return;
    for (const { ledge, top, left, from, to } of edges) {
      const x = mouse.x - left;
      if (mouse.x < from || mouse.x > to || mouse.y > top + 5 || mouse.y < top - ledge.height(x) - 4) continue;
      const off = ledge.carve(x, 13);
      for (let i = Math.min(7, off / 9); i > 0; i--)
        this.clump(mouse.x + (Math.random() - 0.5) * 24, mouse.y, near(speed / 900) * mouse.vx * 0.35 * Math.random() + (Math.random() - 0.5) * 70, -50 - Math.random() * 90);
    }
  }
  coldAt(y) {
    let cold = 0;
    for (const { top, bottom, value } of this.places) cold = Math.max(cold, value * near(0.5 + Math.min(y - top, bottom - y) / 44));
    return cold;
  }
  stampAt(stamp, x, y, size, light, turn = 0, flip = 1) {
    const { pen, ratio } = this,
      cold = this.coldAt(y),
      sin = Math.sin(turn) * ratio,
      cos = Math.cos(turn) * ratio;
    // Fades out and in where a dark and a light part of the page meet.
    pen.globalAlpha = light * Math.abs(cold * 2 - 1);
    pen.setTransform(cos * flip, sin * flip, -sin, cos, x * ratio, y * ratio);
    pen.drawImage(this.stamps[cold > 0.5 ? 1 : 0][stamp], -size, -size, size * 2, size * 2);
  }
  draw(now) {
    this.frame = 0;
    const calm = calmly.matches,
      gone = now - this.last;
    if (!calm && gone >= 0 && gone < (calmly.isLess ? 30 : 12)) return this.wake(); // Fast screens do not need every frame.
    if (!calm) pace.note(gone);
    this.last = now;
    const seconds = calm ? 0 : Math.max(0, Math.min(0.05, gone / 1000)),
      { pen, width, height, mouse } = this,
      room = height + 60,
      moved = scrollY - this.scrolled,
      wind = 9 * Math.sin(now / 5200) + 6 * Math.sin(now / 1900),
      calmDown = Math.exp(-seconds * 1.7);
    this.scrolled = scrollY;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Where things are only changes with scrolling, or slowly.
    if (moved || !this.calmPlaces || now - this.looked > 250) {
      this.looked = now;
      this.places = this.grounds.map(({ node, cold, over = 0 }) => {
        const { top, bottom } = node.getBoundingClientRect();
        return { top: top - over, bottom, value: cold() };
      });
      // Headings, glass panels and small print, where flakes only shimmer through. Above a button they stay bright.
      this.calmPlaces = [];
      for (const { node, keys, light } of this.quiet) {
        const { left, right, top, bottom } = node.getBoundingClientRect();
        if (bottom > 0 && top < height) this.calmPlaces.push({ left, right, top, bottom, light, keys: keys.map((key) => key.getBoundingClientRect()) });
      }
    }
    const quiet = this.calmPlaces;
    const dimAt = (x, y) => {
      for (const area of quiet)
        if (x > area.left && x < area.right && y > area.top && y < area.bottom && !area.keys.some((key) => x > key.left && x < key.right && y > key.top - 64 && y < key.bottom)) return area.light;
      return 1;
    };
    const edges = [];
    for (const ledge of this.heaps ? this.ledges : []) {
      const { left, top, width: wide } = ledge.panel.getBoundingClientRect(),
        before = ledge.top ?? top;
      Object.assign(ledge, { left, top });
      if (!wide) continue;
      if (top > -10 && top < height + 60) {
        ledge.settle(seconds);
        edges.push({ ledge, before, top, left, from: left + ledge.from + 4, to: left + wide - ledge.from - 4 });
      } else if (seconds && Math.random() < seconds * 0.9 && ledge.fill < 0.5) {
        // It also snows where nobody looks.
        ledge.add(ledge.from + Math.random() * ledge.long, 8);
        ledge.settle(1);
      }
    }
    if (mouse && mouse.isNew && seconds) this.plough(edges);

    this.flakes.forEach((flake, i) => {
      if (flake.ledge) {
        // Sinks into the snow it landed on.
        flake.age += seconds;
        const { ledge } = flake,
          left = 1 - flake.age / 0.9;
        if (left <= 0) this.flakes[i] = this.flake(flake.isCrystal, -30);
        else this.stampAt(flake.stamp, ledge.left + flake.x, ledge.top - ledge.height(flake.x) + flake.size * 0.2, flake.size, flake.light * near(left * 1.6), flake.turn, flake.shown);
        return;
      }
      if (mouse && now - mouse.time < 120) {
        const push = 1 - Math.hypot(flake.x - mouse.x, flake.y - mouse.y) / 150;
        if (push > 0) {
          flake.vx = Math.max(-300, Math.min(300, flake.vx + mouse.vx * push * seconds * 5));
          flake.vy = Math.max(-240, Math.min(240, flake.vy + mouse.vy * push * seconds * 4));
        }
      }
      flake.vx *= calmDown;
      flake.vy *= calmDown;
      const before = flake.y;
      flake.x += (flake.vx + wind * (0.4 + flake.close)) * seconds;
      flake.y += (flake.speed + flake.vy) * seconds - moved * (calm ? 1 : 0.7 + flake.close * 0.5);
      flake.turn += flake.spin * seconds;
      flake.flip += flake.tumble * seconds;
      const x = flake.x + Math.sin(flake.y / 70 + flake.sway) * 16;

      if (seconds && Math.abs(moved) < 40)
        for (const { ledge, before: was, top, left, from, to } of edges) {
          if (x < from || x > to) continue;
          const high = ledge.height(x - left);
          if (before < was - high && flake.y >= top - high && Math.random() < (ledge.isKey ? 0.95 : 0.6)) {
            Object.assign(flake, { ledge, age: 0, x: x - left });
            ledge.add(x - left, flake.size);
            break;
          }
        }
      if (flake.ledge) return;

      if (flake.y > height + 30) {
        if (moved < 0 || calm) flake.y = ((flake.y + 30) % room) - 30;
        else flake = this.flakes[i] = this.flake(flake.isCrystal, -30);
      } else if (flake.y < -30 && moved > 0) {
        flake.y = height + 30 - ((-30 - flake.y) % room);
        flake.x = Math.random() * width;
      }
      if (flake.x < -40) flake.x += width + 80;
      else if (flake.x > width + 40) flake.x -= width + 80;
      // Turning over in the air makes it thin for a moment.
      flake.shown = flake.isCrystal ? 0.3 + 0.7 * Math.abs(Math.cos(flake.flip)) : 1;
      const shownX = flake.x + Math.sin(flake.y / 70 + flake.sway) * 16;
      flake.dim = seconds ? (flake.dim ?? 1) + (dimAt(shownX, flake.y) - (flake.dim ?? 1)) * (1 - Math.exp(-seconds * 12)) : dimAt(shownX, flake.y);
      this.stampAt(flake.stamp, shownX, flake.y, flake.size, flake.light * flake.dim, flake.turn, flake.shown);
    });

    this.clumps = this.clumps.filter((clump) => (clump.age += seconds) < clump.life);
    for (const clump of this.clumps) {
      clump.vy += (260 + clump.size * 55) * seconds;
      clump.x += clump.vx * seconds;
      clump.y += clump.vy * seconds - moved;
      this.stampAt(CRYSTALS.length, clump.x, clump.y, clump.size, 0.9 * near((clump.life - clump.age) * 2));
    }
    if (!calm) this.wake();
  }
}

// Snow on top of a panel or a button. Every flake adds to the heap right where it lands.
const STEP = 6;
class Ledge {
  constructor(panel) {
    const isKey = panel.matches(".key, button"),
      draw = (name) => document.createElementNS("http://www.w3.org/2000/svg", name),
      picture = draw("svg");
    Object.assign(this, { panel, isKey, most: 0, goal: [], now: [], cap: [], edge: [], rest: 0, falling: 0 });
    this.shape = draw("path");
    this.shade = draw("path");
    picture.classList.add("ledge");
    picture.setAttribute("aria-hidden", "true");
    this.shape.setAttribute("fill", "url(#snow)");
    this.shade.setAttribute("fill", "url(#snowshade)");
    picture.append(this.shape, this.shade);
    panel.append(picture);
    new ResizeObserver(() => this.measure()).observe(panel);
  }
  measure() {
    const { panel } = this,
      width = panel.offsetWidth,
      most = (this.most = Number(panel.dataset.snow) || (this.isKey ? Math.min(30, 9 + width * 0.12) : Math.min(46, 14 + width * 0.06))),
      radius = Math.min(parseFloat(getComputedStyle(panel).borderTopLeftRadius) || 0, panel.offsetHeight / 2),
      full = this.goal.length ? this.fill : 0.1 + 0.08 * Math.random();
    this.from = radius * 0.3;
    this.long = width - this.from * 2;
    const steps = Math.max(0, Math.round(this.long / STEP));
    this.edge = [];
    this.cap = [];
    for (let i = 0; i <= steps; i++) {
      const x = (this.long * i) / (steps || 1),
        aside = Math.max(0, Math.min(x, this.long - x)), // Rounding can end a hair past the edge.
        inCorner = Math.max(0, radius - this.from - aside),
        end = Math.min(1, aside / Math.min(this.long * 0.42, most * 1.25 + radius));
      this.edge.push(radius - Math.sqrt(radius * radius - inCorner * inCorner));
      // Round at the ends, and never quite level: waves that do not line up look like drifts.
      this.cap.push(
        0.01 + most * Math.sin((end * Math.PI) / 2) ** 0.9 * (0.8 + 0.12 * Math.sin(x / 47 + width) + 0.08 * Math.sin(x / 19 + 2)),
      );
    }
    this.area = this.cap.reduce((sum, v) => sum + v, 0);
    this.goal = this.cap.map((cap, i) => cap * full * (0.8 + 0.3 * Math.sin(i / 4.1 + width) + 0.2 * Math.sin(i / 1.9)));
    this.now = [...this.goal];
    this.outline();
  }
  get fill() {
    return this.goal.reduce((sum, v) => sum + v, 0) / (this.area || 1);
  }
  at(x) {
    return Math.max(0, Math.min(this.now.length - 1, Math.round((x - this.from) / STEP)));
  }
  // How high the snow is at x, seen from the panel's top edge.
  height(x) {
    const i = this.at(x);
    return (this.now[i] || 0) - (this.edge[i] || 0);
  }
  add(x, size) {
    const { goal, cap } = this,
      wide = (9 + size + Math.random() * 6) / STEP,
      landings = Math.max(14, Math.min(130, this.long / 8)),
      more = (this.area * 2) / (landings * wide * 2.5),
      middle = (x - this.from) / STEP;
    for (let i = Math.max(0, Math.floor(middle - wide * 3)); i < Math.min(goal.length, middle + wide * 3); i++)
      goal[i] = Math.min(cap[i], goal[i] + more * Math.exp(-((i - middle) ** 2) / (2 * wide * wide)) * Math.max(0.03, 1 - goal[i] / cap[i]));
    // Too steep to stay: it slides down to both sides.
    for (let i = 1; i < goal.length - 1; i++) goal[i] = Math.min(cap[i], goal[i] + 0.16 * (goal[i - 1] - 2 * goal[i] + goal[i + 1]));
  }
  // Something went through the snow here. Tells how much came off.
  carve(x, wide) {
    const middle = this.at(x),
      reach = Math.ceil((wide * 2.5) / STEP);
    let off = 0;
    for (let i = Math.max(0, middle - reach); i <= Math.min(this.goal.length - 1, middle + reach); i++) {
      const gone = (this.goal[i] - this.cap[i] * 0.06) * Math.exp(-(((i - middle) * STEP) ** 2) / (2 * wide * wide)) * 0.7;
      if (gone > 0) {
        this.goal[i] -= gone;
        off += gone;
      }
    }
    this.falling = 0.25;
    return off;
  }
  clear(left = 0.06) {
    this.goal = this.cap.map((cap) => cap * left);
    this.falling = 0.6;
  }
  settle(seconds) {
    const rate = 1 - Math.exp(-seconds * (this.falling > 0 ? 15 : 3.2));
    let most = 0;
    for (let i = 0; i < this.goal.length; i++) {
      const step = (this.goal[i] - this.now[i]) * rate;
      this.now[i] += step;
      most = Math.max(most, Math.abs(this.goal[i] - this.now[i]));
    }
    this.falling -= seconds;
    this.rest += seconds;
    // A growing heap is slow: twenty pictures a second are plenty.
    if (most > 0.06 && (this.falling > 0 || this.rest > 0.05)) this.outline();
  }
  outline() {
    const { now, edge, cap, from } = this,
      count = now.length;
    this.rest = 0;
    if (count < 6) return this.shape.removeAttribute("d");
    const xs = now.map((_, i) => from + (this.long * i) / (count - 1)),
      top = now.map((v, i) => edge[i] - v),
      hang = now.map((v, i) => edge[i] + 0.8 + Math.min(1, cap[i] / this.most) * (1.6 + Math.min(v, 26) * 0.14) * (1 + 0.6 * Math.sin(xs[i] / 21 + this.long) + 0.35 * Math.sin(xs[i] / 8.3)));
    // Through the middles, so the line is round.
    const line = (ys, back) => {
      const order = back ? [...ys.keys()].reverse() : [...ys.keys()];
      let path = `${xs[order[0]].toFixed(1)} ${ys[order[0]].toFixed(1)}`;
      for (let k = 1; k < count - 1; k++) {
        const [a, b] = [order[k], order[k + 1]];
        path += `Q${xs[a].toFixed(1)} ${ys[a].toFixed(1)} ${((xs[a] + xs[b]) / 2).toFixed(1)} ${((ys[a] + ys[b]) / 2).toFixed(1)}`;
      }
      const last = order[count - 1];
      return path + `L${xs[last].toFixed(1)} ${ys[last].toFixed(1)}`;
    };
    const under = line(hang, true);
    this.shape.setAttribute("d", `M${line(top)}L${under}Z`);
    // The side away from the light.
    this.shade.setAttribute("d", `M${line(now.map((v, i) => edge[i] - v * (0.42 + 0.13 * Math.sin(xs[i] / 33 + 1) + 0.07 * Math.sin(xs[i] / 11))))}L${under}Z`);
  }
}

// The snowy ground of the next section, seen over the bottom edge of this one.
function snowBank(section, near, far) {
  const picture = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  picture.classList.add("bank");
  picture.setAttribute("aria-hidden", "true");
  const layers = [far, near].map((color) => {
    const layer = document.createElementNS("http://www.w3.org/2000/svg", "path");
    layer.setAttribute("fill", color);
    picture.append(layer);
    return layer;
  });
  section.append(picture);
  new ResizeObserver(() => {
    const width = section.offsetWidth;
    layers.forEach((layer, i) => {
      const line = [];
      for (let x = 0; x <= width + 12; x += 12)
        line.push(`${x} ${(20 + i * 16 + 11 * Math.sin(x / 210 + i * 2.4 + 1) + 6 * Math.sin(x / 83 + i * 4) + 1.6 * Math.sin(x / 21)).toFixed(1)}`);
      const floor = 60 + i * 4; // The far one ends earlier, or its colour shows as a line along the bottom.
      layer.setAttribute("d", `M0 ${floor}L${line.join("L")}L${width + 12} ${floor}Z`);
    });
  }).observe(section);
}
