// Orthographic projection. The longitude offset can be changed without
// rebuilding the projection or re-fetching imagery during a drag.
(() => {
  const earth = document.querySelector("#earth");
  const canvas = document.querySelector("#globe-canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const globe = earth.parentElement;
  const reset = document.querySelector("#reset");
  const sphere = document.querySelector("#sphere");
  const site = [-73.75, 42.65];
  const DEG = Math.PI / 180;
  const LAT = 22,
    HOME = -95,
    small = innerWidth < 901,
    W = small ? 2048 : 4096,
    H = W / 2;
  const c = Math.cos(LAT * DEG),
    s = Math.sin(LAT * DEG);
  const wrap = (angle) => ((((angle + 540) % 360) + 360) % 360) - 180;
  let lon = HOME,
    frame = 0,
    drag = null,
    ready = false;
  let texture, full, quick;

  async function getTexture(url, alpha = false) {
    const img = new Image();
    img.src = canvas.dataset.assets + url;
    await img.decode();
    const temp = document.createElement("canvas");
    temp.width = W;
    temp.height = H;
    const tx = temp.getContext("2d", { willReadFrequently: true });
    tx.drawImage(img, 0, 0, W, H);
    const data = tx.getImageData(0, 0, W, H).data;
    temp.width = temp.height = 0;
    if (alpha) {
      const layer = new Uint8Array(W * H);
      for (let i = 0; i < layer.length; i++) layer[i] = data[i * 4];
      return layer;
    }
    return data;
  }

  function projection(n) {
    const view = ctx.createImageData(n, n);
    const pixel = new Int32Array(n * n);
    const light = new Float32Array(n * n);
    const atmosphere = new Float32Array(n * n);
    const meridian = new Float32Array(n * n);
    const parallel = new Float32Array(n * n);
    pixel.fill(-1);
    for (let i = 0; i < n * n; i++) {
      const x = (((i % n) + 0.5) * 2) / n - 1;
      const y = 1 - ((Math.floor(i / n) + 0.5) * 2) / n;
      const rr = x * x + y * y;
      if (rr > 1) continue;
      const z = Math.sqrt(1 - rr);
      const lat = Math.asin(y * c + z * s) / DEG;
      const longitude = Math.atan2(x, z * c - y * s) / DEG;
      const u = Math.round(W * (longitude / 360 + 0.5)) & (W - 1);
      const v = Math.min(H - 1, Math.round(H * (0.5 - lat / 180)));
      pixel[i] = v * W + u;
      const sun = 0.72 * z + 0.44 * y - 0.54 * x;
      light[i] = 0.59 + 0.53 * Math.sqrt(Math.max(0, sun + 0.18));
      atmosphere[i] = 0.48 * Math.pow(1 - z, 4) + 0.18 * Math.pow(1 - z, 2);
      parallel[i] = Math.max(0, 1 - Math.abs(lat - Math.round(lat / 15) * 15) * 3.8 * z);
      meridian[i] = Math.max(0.14, Math.cos(lat * DEG)) * Math.max(0.14, z);
    }
    return { view, pixel, light, atmosphere, parallel, meridian };
  }

  function draw() {
    frame = 0;
    if (!ready) return;
    const { view, pixel, light, atmosphere, parallel, meridian } = drag ? quick : full;
    if (canvas.width !== view.width) canvas.width = canvas.height = view.width;
    const out = view.data;
    const shift = Math.round((W * lon) / 360);
    for (let i = 0; i < pixel.length; i++) {
      const src = pixel[i];
      if (src === -1) continue;
      const u = (src + shift) & (W - 1);
      const j = ((src & ~(W - 1)) + u) * 4;
      const k = i * 4;
      const grid = Math.max(
        parallel[i],
        Math.max(
          0,
          1 - Math.abs(u - (Math.round((u * 24) / W) * W) / 24) * ((0.34 * 4096) / W) * meridian[i],
        ),
      );
      const glow = atmosphere[i] + 0.11 * grid;
      const t = light[i] * (1 - glow);
      out[k] = texture[j] * t + 178 * glow;
      out[k + 1] = texture[j + 1] * t + 220 * glow;
      out[k + 2] = texture[j + 2] * t + 235 * glow;
      out[k + 3] = 255;
    }
    ctx.putImageData(view, 0, 0);
    const delta = (site[0] - lon) * DEG,
      lat = site[1] * DEG;
    const x = 340 + 250 * Math.cos(lat) * Math.sin(delta);
    const y = 315 - 250 * (Math.sin(lat) * c - Math.cos(lat) * Math.cos(delta) * s);
    for (const pin of document.querySelectorAll("#pin, #pin-ring")) {
      pin.setAttribute("cx", x);
      pin.setAttribute("cy", y);
    }
    document.querySelector("#callout").setAttribute("d", "M" + x + " " + y + "L538 89h21");
    const home = Math.abs(lon - HOME) < 1 && !drag;
    earth.classList.toggle("away", !home);
    if (reset === document.activeElement && home) canvas.focus({ preventScroll: true });
    reset.hidden = home;
    canvas.setAttribute("aria-valuenow", Math.round(lon));
    canvas.setAttribute(
      "aria-valuetext",
      Math.abs(Math.round(lon)) + " degrees " + (lon < 0 ? "west" : "east"),
    );
  }
  function update(value) {
    lon = wrap(value);
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function interaction() {
    canvas.addEventListener("pointerdown", (e) => {
      if (drag || e.button !== 0 || !e.isPrimary) return;
      drag = { x: e.clientX, lon, id: e.pointerId };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      update(drag.lon - ((e.clientX - drag.x) * 155) / canvas.clientWidth);
    });
    function release(e) {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      update(lon);
    }
    for (const event of ["lostpointercapture", "pointerup", "pointercancel"])
      canvas.addEventListener(event, release);
    canvas.addEventListener("keydown", (e) => {
      const keys = {
        Home: HOME,
        End: 179.99,
        ArrowLeft: lon - 10,
        ArrowRight: lon + 10,
        ArrowUp: lon + 10,
        ArrowDown: lon - 10,
        Escape: HOME,
      };
      if (!(e.key in keys)) return;
      e.preventDefault();
      update(keys[e.key]);
    });
    reset.addEventListener("click", () => update(HOME));
  }
  async function prepare() {
    const layers = await Promise.all([
      getTexture(small ? "blue-marble-small.webp" : "blue-marble.jpg"),
      getTexture(small ? "clouds-small.webp" : "clouds.webp", true),
    ]);
    texture = layers[0];
    const clouds = layers[1];
    // Grade the sphere in the renderer and mix in the cloud opacity field.
    for (let i = 0; i < clouds.length; i++) {
      const j = i * 4;
      const r = texture[j],
        g = texture[j + 1],
        b = texture[j + 2];
      const opacity = clouds[i] * 0.00305;
      const sea = Math.min(1, Math.max(0, (b - r - 6) / 26));
      const luma = 0.27 * r + 0.6 * g + 0.13 * b;
      texture[j] =
        ((r * 0.91 + luma * 0.19 + 8) * (1 - sea) + (7 + 0.22 * b) * sea) * (1 - opacity) +
        245 * opacity;
      texture[j + 1] =
        ((g * 0.97 + luma * 0.17 + 4) * (1 - sea) + (24 + 0.63 * b + 0.29 * g) * sea) *
          (1 - opacity) +
        248 * opacity;
      texture[j + 2] =
        ((b * 0.86 + luma * 0.22 + 2) * (1 - sea) + (33 + 0.77 * b + 0.14 * g) * sea) *
          (1 - opacity) +
        248 * opacity;
    }
    full = projection(Math.max(640, Math.min(1050, Math.round(sphere.clientWidth * 2))));
    quick = projection(Math.min(480, sphere.clientWidth));
    ready = true;
    draw();
    interaction();
    globe.classList.replace("static", "ready");
  }
  // Keep the static frame on low-data connections until a visitor opts in.
  const start = () => prepare().catch(() => globe.classList.add("static"));
  if (navigator.connection?.saveData) {
    const enable = document.createElement("button");
    enable.textContent = "Enable globe rotation";
    enable.type = "button";
    enable.className = "enable-globe";
    enable.addEventListener(
      "click",
      () => {
        enable.remove();
        start();
      },
      { once: true },
    );
    globe.append(enable);
  } else if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 1700 });
  else setTimeout(start, 50);
})();
