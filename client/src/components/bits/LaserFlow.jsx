import React, { useEffect, useRef, useState } from 'react';
import './LaserFlow.css';

const VERT_SRC = `#version 300 es
precision highp float;
in vec2 a_position;
out vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;
uniform vec2 u_resolution;
uniform float u_time;
uniform vec3 u_color;
uniform float u_beamX;
uniform float u_surfaceTop;
uniform float u_surfaceLeft;
uniform float u_surfaceRight;
uniform float u_intensity;
uniform float u_flare;
uniform float u_spread;
uniform float u_spill;
uniform float u_fog;
uniform float u_dust;
uniform vec2 u_mouse;
in vec2 v_uv;
out vec4 outColor;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.05;
    a *= 0.5;
  }
  return v;
}

void main() {
  // uv.y = 0 at top, 1 at bottom for intuitive beam math
  vec2 uv = vec2(v_uv.x, 1.0 - v_uv.y);
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);

  // Subtle horizontal drift on beam influenced by mouse hover
  float beamCenter = u_beamX + (u_mouse.x - 0.5) * 0.04;
  float dx = abs(uv.x - beamCenter) * aspect;

  // Vertical envelope: strongest from top (y=0) down to card top edge (u_surfaceTop)
  float aboveSurface = 1.0 - smoothstep(u_surfaceTop - 0.03, u_surfaceTop + 0.14, uv.y);
  float beamWidth = mix(0.012, 0.048 * u_spread, clamp(uv.y / max(u_surfaceTop, 0.15), 0.0, 1.0));

  // Core laser beam + soft volumetric halo
  float core = exp(-pow(dx / max(beamWidth * 0.42, 0.004), 2.0)) * aboveSurface;
  float halo = exp(-dx / max(0.095 * u_spread, 0.02)) * aboveSurface * 0.65;

  // Flicker / volumetric plasma turbulence along beam
  float flow = fbm(vec2(uv.x * 5.0, uv.y * 4.5 - u_time * 0.85));
  float beamEnergy = (core * 1.45 + halo * (0.65 + 0.55 * flow)) * u_intensity;

  // Impact flare right where the beam hits the CTA card top edge
  float dyImpact = (uv.y - u_surfaceTop);
  float dxImpact = (uv.x - beamCenter) * aspect;
  float impactDist = length(vec2(dxImpact * 0.72, dyImpact * 3.8));
  float impactFlare = exp(-impactDist * (4.6 / max(u_flare, 0.3))) * 1.15 * u_flare;

  // Horizontal light spill gliding along the card's top border
  float onCardX = smoothstep(u_surfaceLeft - 0.08, u_surfaceLeft + 0.04, uv.x)
                * (1.0 - smoothstep(u_surfaceRight - 0.04, u_surfaceRight + 0.08, uv.x));
  float edgeGlow = exp(-abs(dyImpact) * 26.0) * onCardX * exp(-abs(uv.x - beamCenter) * 2.4) * u_spill * 1.2;

  // Ambient warm fog around the beam
  float fogNoise = fbm(vec2(uv.x * 2.4 + u_time * 0.06, uv.y * 2.0 - u_time * 0.14));
  float fogMask = exp(-dx * 1.4) * (0.35 + 0.65 * fogNoise) * u_fog;

  // Floating golden dust motes caught in the beam
  vec2 dustCell = floor(uv * vec2(48.0 * aspect, 28.0) + vec2(0.0, u_time * 0.6));
  float dustRand = hash(dustCell);
  float dustSpark = smoothstep(0.985, 0.998, dustRand) * exp(-dx * 2.8) * u_dust * 0.85;

  // Warm marigold -> sunflower hot core color ramp
  vec3 hotCore = vec3(1.0, 0.85, 0.52);
  vec3 col = u_color * (beamEnergy * 0.68 + edgeGlow + fogMask + impactFlare * 0.75)
           + hotCore * (core * 0.75 * u_intensity + impactFlare * 0.45 + dustSpark);

  float alpha = clamp(length(col) * 0.95, 0.0, 1.0);
  outColor = vec4(col, alpha);
}
`;

function hexToRgbNormalized(hex = '#FF5C28') {
  const clean = String(hex).replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [1.0, 0.36, 0.16];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export default function LaserFlow({
  surfaceRef = null,
  beamPosition = 0.6,
  color = '#FF5C28',
  intensity = 1.4,
  flare = 1.2,
  spread = 1.2,
  spill = 0.8,
  fog = 0.15,
  dust = 1.0,
  revealImage = null,
  revealRadius = 180,
  revealOpacity = 0.4,
  theme = 'dark',
  paused = false,
  className = '',
}) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const [fallbackMode, setFallbackMode] = useState(false);
  const [mousePx, setMousePx] = useState({ x: -999, y: -999, active: false });

  useEffect(() => {
    const reducedMotion =
      paused ||
      (typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      premultipliedAlpha: false,
      powerPreference: 'low-power',
    });
    if (!gl) {
      setFallbackMode(true);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      setFallbackMode(true);
      return;
    }

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setFallbackMode(true);
      return;
    }

    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    const loc = {
      res: gl.getUniformLocation(program, 'u_resolution'),
      time: gl.getUniformLocation(program, 'u_time'),
      color: gl.getUniformLocation(program, 'u_color'),
      beamX: gl.getUniformLocation(program, 'u_beamX'),
      surfaceTop: gl.getUniformLocation(program, 'u_surfaceTop'),
      surfaceLeft: gl.getUniformLocation(program, 'u_surfaceLeft'),
      surfaceRight: gl.getUniformLocation(program, 'u_surfaceRight'),
      intensity: gl.getUniformLocation(program, 'u_intensity'),
      flare: gl.getUniformLocation(program, 'u_flare'),
      spread: gl.getUniformLocation(program, 'u_spread'),
      spill: gl.getUniformLocation(program, 'u_spill'),
      fog: gl.getUniformLocation(program, 'u_fog'),
      dust: gl.getUniformLocation(program, 'u_dust'),
      mouse: gl.getUniformLocation(program, 'u_mouse'),
    };

    const rgb = hexToRgbNormalized(color);
    const mouseNorm = { x: 0.5, y: 0.5 };
    const surfaceBounds = { top: 0.36, left: 0.18, right: 0.82 };

    const measureSurface = () => {
      const parentRect = root.getBoundingClientRect();
      if (!parentRect.width || !parentRect.height) return;
      if (surfaceRef?.current) {
        const cardRect = surfaceRef.current.getBoundingClientRect();
        surfaceBounds.top = Math.max(0.12, Math.min(0.85, (cardRect.top - parentRect.top) / parentRect.height));
        surfaceBounds.left = Math.max(0.02, (cardRect.left - parentRect.left) / parentRect.width);
        surfaceBounds.right = Math.min(0.98, (cardRect.right - parentRect.left) / parentRect.width);
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.floor(root.clientWidth * dpr));
      const h = Math.max(1, Math.floor(root.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      measureSurface();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(root);

    const listenTarget = root.parentElement || root;
    const onPointerMove = (e) => {
      const rect = root.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      mouseNorm.x = Math.max(0, Math.min(1, x / rect.width));
      mouseNorm.y = Math.max(0, Math.min(1, y / rect.height));
      if (revealImage) {
        setMousePx({ x, y, active: true });
      }
    };
    const onPointerLeave = () => {
      if (revealImage) setMousePx((m) => ({ ...m, active: false }));
    };

    listenTarget.addEventListener('pointermove', onPointerMove, { passive: true });
    listenTarget.addEventListener('pointerleave', onPointerLeave, { passive: true });

    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible) measureSurface();
      },
      { threshold: 0.02 }
    );
    io.observe(root);

    let rafId = 0;
    let time = 0;

    const drawFrame = () => {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);

      gl.uniform2f(loc.res, canvas.width, canvas.height);
      gl.uniform1f(loc.time, time);
      gl.uniform3f(loc.color, rgb[0], rgb[1], rgb[2]);
      gl.uniform1f(loc.beamX, beamPosition);
      gl.uniform1f(loc.surfaceTop, surfaceBounds.top);
      gl.uniform1f(loc.surfaceLeft, surfaceBounds.left);
      gl.uniform1f(loc.surfaceRight, surfaceBounds.right);
      gl.uniform1f(loc.intensity, intensity);
      gl.uniform1f(loc.flare, flare);
      gl.uniform1f(loc.spread, spread);
      gl.uniform1f(loc.spill, spill);
      gl.uniform1f(loc.fog, fog);
      gl.uniform1f(loc.dust, dust);
      gl.uniform2f(loc.mouse, mouseNorm.x, mouseNorm.y);

      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    if (reducedMotion) {
      time = 1.2;
      drawFrame();
    } else {
      const loop = () => {
        rafId = requestAnimationFrame(loop);
        if (!isVisible) return;
        time += 0.016;
        drawFrame();
      };
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      listenTarget.removeEventListener('pointermove', onPointerMove);
      listenTarget.removeEventListener('pointerleave', onPointerLeave);
      gl.deleteBuffer(posBuf);
      gl.deleteProgram(program);
    };
  }, [surfaceRef, beamPosition, color, intensity, flare, spread, spill, fog, dust, revealImage, theme, paused]);

  return (
    <div ref={rootRef} className={`rb-laser-flow ${className}`} aria-hidden="true">
      {fallbackMode ? (
        <div className="rb-laser-flow__fallback" />
      ) : (
        <canvas ref={canvasRef} className="rb-laser-flow__canvas" />
      )}

      {revealImage && (
        <img
          src={revealImage}
          alt=""
          loading="lazy"
          className="rb-laser-flow__reveal"
          style={{
            opacity: mousePx.active ? revealOpacity : 0,
            maskImage: `radial-gradient(circle ${revealRadius}px at ${mousePx.x}px ${mousePx.y}px, black 0%, transparent 72%)`,
            WebkitMaskImage: `radial-gradient(circle ${revealRadius}px at ${mousePx.x}px ${mousePx.y}px, black 0%, transparent 72%)`,
          }}
        />
      )}
    </div>
  );
}
