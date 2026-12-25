const root = document.getElementById("aura");
let active = false;
let targetLevel = 0;
let smoothLevel = 0;
let rafId = 0;

function tick() {
  // Fast attack when speaking, graceful smooth release when silent.
  const ease = targetLevel > smoothLevel ? 0.28 : 0.09;
  smoothLevel += (targetLevel - smoothLevel) * ease;
  if (Math.abs(smoothLevel) < 0.002 && targetLevel === 0) smoothLevel = 0;

  const scale = 0.84 + smoothLevel * 0.56;
  const bloom = smoothLevel * 34;
  const edgeScale = 0.8 + smoothLevel * 0.42;
  const edgeOpacity = 0.62 + smoothLevel * 0.38;

  root.style.setProperty("--speak-scale", scale.toFixed(3));
  root.style.setProperty("--bloom", bloom.toFixed(1) + "px");
  root.style.setProperty("--edge-scale", edgeScale.toFixed(3));
  root.style.setProperty("--edge-opacity", edgeOpacity.toFixed(3));

  // Decay target gently so the glow contracts automatically between audio chunks.
  targetLevel *= 0.92;
  if (targetLevel < 0.004) targetLevel = 0;

  if (active || smoothLevel > 0) rafId = requestAnimationFrame(tick);
  else rafId = 0;
}

function kick() {
  if (!rafId) rafId = requestAnimationFrame(tick);
}

window.nuvaAura?.onState((payload) => {
  if (!payload || typeof payload !== "object") return;
  if (typeof payload.active === "boolean") {
    active = payload.active;
    root.classList.toggle("active", active);
    if (!active) targetLevel = 0;
  }
  if (Number.isFinite(payload.level)) {
    targetLevel = Math.max(0, Math.min(1, payload.level));
    if (targetLevel > 0.01 && !active) {
      active = true;
      root.classList.add("active");
    }
  }
  kick();
});
