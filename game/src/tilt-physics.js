// Marble slide animation: the ball accelerates along the slide path the solver
// computed, leaves a fading trail, squashes on the wall it hits, and the whole
// vault board leans a degree toward the tilt while it rolls.

export class MarbleSlideAnimation {
  constructor() {
    this.active = false;
    this.pathPoints = [];
    this.progress = 0;
    this.durationMs = 0;
    this.trail = [];
    this.leanX = 0; this.leanY = 0;
    this.squash = 0;
    this.onDone = null;
  }
  startSlide(pathPoints, direction, onDone) {
    this.pathPoints = pathPoints;
    this.progress = 0;
    this.durationMs = Math.min(620, 150 + pathPoints.length * 62);
    this.leanX = direction.dx; this.leanY = direction.dy;
    this.onDone = onDone;
    this.active = pathPoints.length > 1;
    if (!this.active && onDone) onDone();
  }
  update(dtMs) {
    this.squash = Math.max(0, this.squash - dtMs / 180);
    this.trail = this.trail.filter((p) => (p.age += dtMs) < 900);
    if (!this.active) { this.leanX *= 0.86; this.leanY *= 0.86; return; }
    this.progress += dtMs / this.durationMs;
    if (this.progress >= 1) {
      this.progress = 1; this.active = false; this.squash = 1;
      const done = this.onDone; this.onDone = null;
      if (done) done();
    }
  }
  marblePixelPosition(fallback) {
    if (!this.pathPoints.length) return fallback;
    const eased = 1 - Math.pow(1 - this.progress, 2.2); // gravity: fast start, wall stop
    const span = (this.pathPoints.length - 1) * eased;
    const i = Math.min(this.pathPoints.length - 2, Math.floor(span));
    const frac = span - i;
    const a = this.pathPoints[i], b = this.pathPoints[i + 1] || a;
    const pos = { x: a.x + (b.x - a.x) * frac, y: a.y + (b.y - a.y) * frac };
    if (this.active) this.trail.push({ x: pos.x, y: pos.y, age: 0 });
    if (this.trail.length > 90) this.trail.splice(0, this.trail.length - 90);
    return pos;
  }
  boardLeanRadians() {
    return { x: this.leanX * 0.016, y: this.leanY * 0.016 };
  }
}

export function spawnCoreSparkles(particles, x, y, colour = '#f2c14e') {
  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * Math.PI * 2;
    particles.push({ x, y, vx: Math.cos(angle) * (40 + (i % 5) * 22), vy: Math.sin(angle) * (40 + (i % 5) * 22) - 30, age: 0, colour });
  }
}

export function updateParticles(particles, dtMs) {
  for (const p of particles) {
    p.age += dtMs;
    p.x += p.vx * dtMs / 1000;
    p.y += p.vy * dtMs / 1000;
    p.vy += 260 * dtMs / 1000;
  }
  return particles.filter((p) => p.age < 750);
}
