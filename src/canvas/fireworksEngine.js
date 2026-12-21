/**
 * Motor de fuegos artificiales verdes y dorados + logos de auspiciadores.
 */
import { FIREWORK_COLORS } from '../config/constants.js';
import { state } from '../config/state.js';

export function spawnSingleSponsor(x, y) {
  if (state.auspiciadoresUrls.length === 0) return;

  let urlElegida = state.auspiciadoresUrls[0];
  if (state.auspiciadoresUrls.length > 1) {
    do {
      const index = Math.floor(Math.random() * state.auspiciadoresUrls.length);
      urlElegida = state.auspiciadoresUrls[index];
    } while (urlElegida === state.ultimoLogoMostrado);
  }
  state.ultimoLogoMostrado = urlElegida;

  const img = document.createElement('img');
  img.src = urlElegida;
  img.className = 'sponsor-flotante';
  img.style.left = x + 'px';
  img.style.top = y + 'px';

  document.body.appendChild(img);
  setTimeout(() => {
    img.remove();
  }, 8000);
}

export function iniciarFuegosArtificiales() {
  const canvas = document.getElementById('fuegos-artificiales');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  let particles = [];
  let fireworks = [];

  class Firework {
    constructor() {
      this.x = Math.random() * canvas.width;
      this.y = canvas.height;
      this.targetY = canvas.height * (Math.random() * 0.4 + 0.1);
      this.speed = Math.random() * 3 + 4;
      this.angle = Math.atan2(
        this.targetY - this.y,
        this.x + (Math.random() * 150 - 75) - this.x
      );
      this.vx = Math.cos(this.angle) * this.speed;
      this.vy = Math.sin(this.angle) * this.speed;
      this.color = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
      this.trail = [];
    }

    update() {
      this.trail.push({ x: this.x, y: this.y });
      if (this.trail.length > 5) this.trail.shift();
      this.x += this.vx;
      this.y += this.vy;

      if (this.vy >= 0 || this.y <= this.targetY) {
        const particleCount = Math.floor(Math.random() * 100 + 120);
        for (let i = 0; i < particleCount; i++) {
          particles.push(new Particle(this.x, this.y, this.color));
        }

        const now = Date.now();
        const enBordeIzquierdo = this.x < canvas.width * 0.35;
        const enBordeDerecho = this.x > canvas.width * 0.65;

        if (enBordeIzquierdo && now - state.lastSponsorTimeLeft > 8000) {
          state.lastSponsorTimeLeft = now;
          spawnSingleSponsor(this.x, this.y);
        } else if (enBordeDerecho && now - state.lastSponsorTimeRight > 8000) {
          state.lastSponsorTimeRight = now;
          spawnSingleSponsor(this.x, this.y);
        }

        return false;
      }
      return true;
    }

    draw() {
      ctx.beginPath();
      if (this.trail.length > 0) {
        ctx.moveTo(this.trail[0].x, this.trail[0].y);
        ctx.lineTo(this.x, this.y);
      }
      ctx.strokeStyle = `rgba(${this.color}, 1)`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  class Particle {
    constructor(x, y, color) {
      this.x = x;
      this.y = y;
      this.color = color;
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 12 + 2;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      this.friction = 0.93;
      this.gravity = 0.07;
      this.alpha = 1;
      this.decay = Math.random() * 0.012 + 0.008;
      this.trail = [];
    }

    update() {
      this.trail.push({ x: this.x, y: this.y });
      if (this.trail.length > 8) this.trail.shift();
      this.vx *= this.friction;
      this.vy *= this.friction;
      this.vy += this.gravity;
      this.x += this.vx;
      this.y += this.vy;
      this.alpha -= this.decay;
      return this.alpha > 0;
    }

    draw() {
      ctx.beginPath();
      if (this.trail.length > 0) {
        ctx.moveTo(this.trail[0].x, this.trail[0].y);
        ctx.lineTo(this.x, this.y);
      }
      ctx.strokeStyle = `rgba(${this.color}, ${this.alpha})`;
      ctx.lineWidth = Math.random() * 2 + 0.8;
      ctx.stroke();
    }
  }

  function animate() {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'lighter';

    if (Math.random() < 0.015) fireworks.push(new Firework());
    fireworks = fireworks.filter((fw) => fw.update());
    fireworks.forEach((fw) => fw.draw());
    particles = particles.filter((p) => p.update());
    particles.forEach((p) => p.draw());

    requestAnimationFrame(animate);
  }

  animate();
}
