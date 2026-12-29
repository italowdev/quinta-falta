window.FM = window.FM || {};

(function () {
  const FORMATIONS = {
    "3-1": [
      { x: 0.09, y: 0.5 },  // GK
      { x: 0.27, y: 0.5 },  // Fixo
      { x: 0.45, y: 0.22 }, // Ala Esq
      { x: 0.45, y: 0.78 }, // Ala Dir
      { x: 0.65, y: 0.5 }   // Pivô
    ],
    "2-2": [
      { x: 0.09, y: 0.5 },
      { x: 0.30, y: 0.30 },
      { x: 0.30, y: 0.70 },
      { x: 0.58, y: 0.27 },
      { x: 0.58, y: 0.73 }
    ],
    "4-0": [
      { x: 0.09, y: 0.5 },
      { x: 0.42, y: 0.17 },
      { x: 0.47, y: 0.39 },
      { x: 0.47, y: 0.61 },
      { x: 0.42, y: 0.83 }
    ]
  };

  const TACTICAL_LINKS = {
    "3-1": [[1, 2], [1, 3], [2, 4], [3, 4], [2, 3]],
    "2-2": [[1, 2], [1, 3], [2, 4], [3, 4]],
    "4-0": [[1, 2], [2, 3], [3, 4]]
  };

  function setupHiDPI(canvas, logicalW, logicalH) {
    const dpr = Math.max(2, (typeof window !== "undefined" && window.devicePixelRatio) || 2);
    const targetW = Math.round(logicalW * dpr);
    const targetH = Math.round(logicalH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function isLightColor(hex) {
    if (!hex || hex[0] !== "#" || hex.length < 7) return false;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.62;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawArenaBase(ctx, W, H) {
    // Área externa do ginásio (apron)
    const apronGrad = ctx.createLinearGradient(0, 0, 0, H);
    apronGrad.addColorStop(0, "#091529");
    apronGrad.addColorStop(1, "#060e1c");
    ctx.fillStyle = apronGrad;
    ctx.fillRect(0, 0, W, H);

    const padX = 28;
    const padY = 20;
    const cw = W - padX * 2;
    const ch = H - padY * 2;

    // Sombra externa da quadra
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#103a6b";
    ctx.fillRect(padX, padY, cw, ch);
    ctx.restore();

    // Piso profissional azul-royal com holofote central
    const grad = ctx.createRadialGradient(W / 2, H / 2, 16, W / 2, H / 2, W * 0.6);
    grad.addColorStop(0, "#216ab4");
    grad.addColorStop(0.58, "#164e8a");
    grad.addColorStop(1, "#0e3562");
    ctx.fillStyle = grad;
    ctx.fillRect(padX, padY, cw, ch);

    // Faixas sutis do piso
    ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
    const stripes = 12;
    const sw = cw / stripes;
    for (let i = 0; i < stripes; i += 2) {
      ctx.fillRect(padX + i * sw, padY, sw, ch);
    }

    // Áreas dos goleiros pintadas
    const areaR = Math.min(72, ch * 0.27);
    ctx.fillStyle = "rgba(8, 28, 56, 0.45)";
    ctx.beginPath();
    ctx.arc(padX, H / 2, areaR, -Math.PI / 2, Math.PI / 2);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.arc(W - padX, H / 2, areaR, Math.PI / 2, (Math.PI * 3) / 2);
    ctx.closePath();
    ctx.fill();

    // Linhas oficiais nítidas
    ctx.strokeStyle = "rgba(241, 248, 255, 0.92)";
    ctx.lineWidth = 2;
    ctx.strokeRect(padX, padY, cw, ch);

    // Linha do meio
    ctx.beginPath();
    ctx.moveTo(W / 2, padY);
    ctx.lineTo(W / 2, H - padY);
    ctx.stroke();

    // Círculo central
    const centerR = Math.min(44, ch * 0.17);
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, centerR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Contorno das áreas
    ctx.beginPath();
    ctx.arc(padX, H / 2, areaR, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(W - padX, H / 2, areaR, Math.PI / 2, (Math.PI * 3) / 2);
    ctx.stroke();

    // Arcos de escanteio
    const cr = 9;
    ctx.beginPath();
    ctx.arc(padX, padY, cr, 0, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W - padX, padY, cr, Math.PI / 2, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(padX, H - padY, cr, -Math.PI / 2, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W - padX, H - padY, cr, Math.PI, Math.PI * 1.5);
    ctx.stroke();

    // Marcas de 6m (pênalti) e 10m (tiro livre direto)
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    [0.15, 0.25, 0.75, 0.85].forEach((f) => {
      ctx.beginPath();
      ctx.arc(padX + cw * f, H / 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Marcas de zona de substituição na lateral superior
    ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
    ctx.lineWidth = 1.6;
    [0.34, 0.44, 0.56, 0.66].forEach((f) => {
      const tx = padX + cw * f;
      ctx.beginPath();
      ctx.moveTo(tx, padY - 5);
      ctx.lineTo(tx, padY + 5);
      ctx.stroke();
    });

    // Traves com rede detalhada
    const goalH = Math.min(62, ch * 0.27);
    const goalD = 12;
    const gy = H / 2 - goalH / 2;

    const drawGoal = (gx) => {
      ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
      ctx.fillRect(gx, gy, goalD, goalH);
      // Malha da rede
      ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
      ctx.lineWidth = 0.8;
      for (let ny = gy + 6; ny < gy + goalH; ny += 6) {
        ctx.beginPath();
        ctx.moveTo(gx, ny);
        ctx.lineTo(gx + goalD, ny);
        ctx.stroke();
      }
      for (let nx = gx + 4; nx < gx + goalD; nx += 4) {
        ctx.beginPath();
        ctx.moveTo(nx, gy);
        ctx.lineTo(nx, gy + goalH);
        ctx.stroke();
      }
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.2;
      ctx.strokeRect(gx, gy, goalD, goalH);
    };

    drawGoal(padX - goalD);
    drawGoal(W - padX);

    return { padX, padY, cw, ch };
  }

  function drawPlayerToken(ctx, x, y, opts) {
    const { color, label, isFlyGK, name, ovr, radius, outOfPos } = opts;
    const r = radius || 14;
    const fill = color || "#3b82f6";
    const textColor = isLightColor(fill) ? "#0b1220" : "#ffffff";

    // Sombra suave no piso
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.82, r * 0.95, r * 0.38, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
    ctx.fill();

    // Disco principal com gradiente 3D
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();

    const shine = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, 1, x, y, r);
    shine.addColorStop(0, "rgba(255, 255, 255, 0.38)");
    shine.addColorStop(0.55, "rgba(255, 255, 255, 0.04)");
    shine.addColorStop(1, "rgba(0, 0, 0, 0.28)");
    ctx.fillStyle = shine;
    ctx.fill();

    ctx.lineWidth = isFlyGK || outOfPos ? 3 : 2.2;
    ctx.strokeStyle = outOfPos ? "#ef4444" : isFlyGK ? "#facc15" : "#ffffff";
    ctx.stroke();
    ctx.restore();

    // Sigla / posição central
    ctx.fillStyle = textColor;
    ctx.font = `700 ${Math.round(r * 0.72)}px 'Chakra Petch', sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x, y + 0.5);

    // Mini badge de OVR no canto superior direito (se informado)
    if (typeof ovr === "number") {
      const bx = x + r * 0.78;
      const by = y - r * 0.78;
      const badgeColor = outOfPos ? "#ef4444" : ovr >= 82 ? "#facc15" : ovr >= 72 ? "#e2e8f0" : "#f59e0b";
      ctx.beginPath();
      ctx.arc(bx, by, 8.5, 0, Math.PI * 2);
      ctx.fillStyle = badgeColor;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = "#071020";
      ctx.stroke();

      ctx.fillStyle = outOfPos ? "#ffffff" : "#0b1220";
      ctx.font = "700 8.5px 'Chakra Petch', sans-serif";
      ctx.fillText(String(ovr), bx, by + 0.5);
    }

    // Pill escura atrás do nome para contraste perfeito
    if (name) {
      ctx.font = "600 10.5px 'Inter', sans-serif";
      const tw = ctx.measureText(name).width;
      const pw = tw + 12;
      const ph = 16;
      const px = x - pw / 2;
      const py = y + r + 5;

      roundRectPath(ctx, px, py, pw, ph, 5);
      ctx.fillStyle = "rgba(7, 13, 28, 0.86)";
      ctx.fill();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.32)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = "#f3f7ff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(name, x, py + ph / 2 + 0.5);
    }
  }

  // Estado de animação 60fps para passes dinâmicos na partida ao vivo
  const anim = {
    rafId: null,
    matchRef: null,
    isPlaying: false,
    speed: 1,
    t: 0,
    lastFrameTs: 0,
    lastActionTick: -1,
    goalBannerTimer: 0,
    goalBannerText: "",
    bannerSubText: "",
    bannerColor: "#22c55e",
    bannerBg: "rgba(5, 22, 12, 0.92)",
    celebrateSide: null,
    celebrateTimer: 0,
    camX: 0.5,
    camZoom: 1.0,
    carrierSide: "home",
    carrierIdx: 1,
    passFrom: { x: 0.5, y: 0.5 },
    passTo: { x: 0.5, y: 0.5 },
    passProgress: 1,
    passCooldown: 0.35,
    ballPos: { x: 0.5, y: 0.5 },
    trail: [],
    isShotTrail: false,
    ripples: [],
    confetti: [],
    homeCoords: [],
    awayCoords: []
  };

  function spawnRipple(nx, ny, color) {
    anim.ripples.push({ x: nx, y: ny, r: 8, maxR: 32, alpha: 0.85, color: color || "#facc15" });
    if (anim.ripples.length > 8) anim.ripples.shift();
  }

  function spawnGoalConfetti(goalX, teamColor) {
    const palette = [teamColor || "#22c55e", "#facc15", "#38bdf8", "#ffffff", "#4ade80"];
    for (let i = 0; i < 32; i++) {
      const angle = (Math.random() - 0.5) * Math.PI * 1.4 + (goalX > 0.5 ? Math.PI : 0);
      const spd = 0.12 + Math.random() * 0.35;
      anim.confetti.push({
        x: goalX,
        y: 0.42 + Math.random() * 0.16,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        size: 3 + Math.random() * 4,
        color: palette[i % palette.length],
        life: 1.0 + Math.random() * 0.7
      });
    }
  }

  function lerp(a, b, f) {
    return a + (b - a) * f;
  }

  function computeTargetCoords(match, t) {
    const homeForm = FORMATIONS[match.home.formation] || FORMATIONS["3-1"];
    const awayForm = FORMATIONS[match.away.formation] || FORMATIONS["3-1"];
    const owner = match.ballOwner || "home";
    const shift = owner === "home" ? 0.14 : -0.14;
    const ballY = anim.ballPos.y;

    const styleShift = (team, isHome) => {
      const dir = isHome ? 1 : -1;
      if (team.playStyle === "high_press") return 0.08 * dir;
      if (team.playStyle === "low_block") return -0.09 * dir;
      if (team.playStyle === "counter") return -0.04 * dir;
      return 0;
    };
    const hStyle = styleShift(match.home, true);
    const aStyle = styleShift(match.away, false);
    const hPull = match.home.marking === "man" ? 0.28 : 0.16;
    const aPull = match.away.marking === "man" ? 0.28 : 0.16;

    const homeTargets = homeForm.map((base, idx) => {
      if (idx === 0) {
        const gx = match.home.flyGK ? 0.52 : base.x;
        const gy = lerp(0.5, ballY, 0.42);
        return { x: gx, y: Math.max(0.30, Math.min(0.70, gy)) };
      }
      if (anim.celebrateTimer > 0 && anim.celebrateSide === "home") {
        return { x: lerp(base.x, 0.84, 0.65), y: lerp(base.y, 0.50, 0.55) };
      }
      const waveX = Math.sin(t * 1.4 + idx * 1.7) * 0.045;
      const waveY = Math.cos(t * 1.2 + idx * 2.1) * 0.055;
      const pullToBall = owner === "away" ? (anim.ballPos.x - (base.x + shift)) * hPull : 0;
      return {
        x: Math.max(0.12, Math.min(0.90, base.x + shift + hStyle + waveX + pullToBall)),
        y: Math.max(0.10, Math.min(0.90, base.y + waveY))
      };
    });

    const awayTargets = awayForm.map((base, idx) => {
      if (idx === 0) {
        const gx = match.away.flyGK ? 0.48 : 1 - base.x;
        const gy = lerp(0.5, ballY, 0.42);
        return { x: gx, y: Math.max(0.30, Math.min(0.70, gy)) };
      }
      if (anim.celebrateTimer > 0 && anim.celebrateSide === "away") {
        return { x: lerp(1 - base.x, 0.16, 0.65), y: lerp(base.y, 0.50, 0.55) };
      }
      const waveX = Math.cos(t * 1.35 + idx * 1.9) * 0.045;
      const waveY = Math.sin(t * 1.25 + idx * 2.3) * 0.055;
      const pullToBall = owner === "home" ? (anim.ballPos.x - (1 - base.x + shift)) * aPull : 0;
      return {
        x: Math.max(0.10, Math.min(0.88, 1 - base.x + shift + aStyle + waveX + pullToBall)),
        y: Math.max(0.10, Math.min(0.90, base.y + waveY))
      };
    });

    return { homeTargets, awayTargets };
  }

  function stepAnimation(dt) {
    const match = anim.matchRef;
    if (!match) return;

    const speedMult = anim.speed === 4 ? 2.1 : anim.speed === 2 ? 1.45 : 1.0;
    const active = anim.isPlaying && !match.finished && !match.halftimePaused;

    if (active) {
      anim.t += dt * speedMult;
    }

    if (anim.goalBannerTimer > 0) {
      anim.goalBannerTimer = Math.max(0, anim.goalBannerTimer - dt);
    }
    if (anim.celebrateTimer > 0) {
      anim.celebrateTimer = Math.max(0, anim.celebrateTimer - dt);
    }

    // Câmera suave acompanhando a região da bola
    const targetCamZoom = anim.goalBannerTimer > 0.3 ? 1.07 : active ? 1.03 : 1.0;
    anim.camX = lerp(anim.camX, anim.ballPos.x, Math.min(1, dt * 2.8));
    anim.camZoom = lerp(anim.camZoom, targetCamZoom, Math.min(1, dt * 3.0));

    // Atualiza ondas de passe e confetes de gol
    for (let i = anim.ripples.length - 1; i >= 0; i--) {
      const rp = anim.ripples[i];
      rp.r += dt * 46;
      rp.alpha -= dt * 1.7;
      if (rp.alpha <= 0 || rp.r >= rp.maxR) anim.ripples.splice(i, 1);
    }
    for (let i = anim.confetti.length - 1; i >= 0; i--) {
      const cf = anim.confetti[i];
      cf.x += cf.vx * dt;
      cf.y += cf.vy * dt;
      cf.vx *= 0.96;
      cf.vy *= 0.96;
      cf.life -= dt;
      if (cf.life <= 0) anim.confetti.splice(i, 1);
    }

    const { homeTargets, awayTargets } = computeTargetCoords(match, anim.t);

    if (anim.homeCoords.length !== 5) anim.homeCoords = homeTargets.map((p) => ({ ...p }));
    if (anim.awayCoords.length !== 5) anim.awayCoords = awayTargets.map((p) => ({ ...p }));

    const follow = active ? Math.min(1, dt * 4.5 * speedMult) : 0.25;
    for (let i = 0; i < 5; i++) {
      anim.homeCoords[i].x = lerp(anim.homeCoords[i].x, homeTargets[i].x, follow);
      anim.homeCoords[i].y = lerp(anim.homeCoords[i].y, homeTargets[i].y, follow);
      anim.awayCoords[i].x = lerp(anim.awayCoords[i].x, awayTargets[i].x, follow);
      anim.awayCoords[i].y = lerp(anim.awayCoords[i].y, awayTargets[i].y, follow);
    }

    // Reage a todos os eventos reais do motor de partida
    if (match.lastAction && match.lastAction.tick !== anim.lastActionTick) {
      anim.lastActionTick = match.lastAction.tick;
      const act = match.lastAction;
      const attackHome = act.side === "home";
      if (act.type === "goal" || act.type === "shot" || act.type === "save" || act.type === "post") {
        anim.passFrom = { ...anim.ballPos };
        anim.passTo = {
          x: attackHome ? (act.type === "save" ? 0.91 : act.type === "post" ? 0.96 : 0.99) : (act.type === "save" ? 0.09 : act.type === "post" ? 0.04 : 0.01),
          y: act.type === "post" ? 0.36 : 0.44 + Math.random() * 0.12
        };
        anim.passProgress = 0;
        anim.passCooldown = 0.65;
        anim.isShotTrail = true;
        spawnRipple(anim.ballPos.x, anim.ballPos.y, "#f97316");

        if (act.type === "goal") {
          anim.goalBannerTimer = 2.0;
          anim.goalBannerText = act.banner || `GOOOOOOL! ${act.shooterName || ""}`.trim();
          anim.bannerSubText = act.isCounter
            ? "CONTRA-ATAQUE LETAL!"
            : act.assisterName
            ? `Assistência: ${act.assisterName}`
            : "";
          anim.bannerColor = "#19C37D";
          anim.bannerBg = "rgba(5, 24, 15, 0.93)";
          anim.celebrateSide = act.side;
          anim.celebrateTimer = 1.6;
          spawnGoalConfetti(attackHome ? 0.97 : 0.03, attackHome ? match.home.color : match.away.color);
        } else if (act.type === "save") {
          anim.goalBannerTimer = 1.35;
          anim.goalBannerText = act.banner || "QUE DEFESA!";
          anim.bannerSubText = act.shooterName ? `Chute de ${act.shooterName.split(" ")[0]}` : "";
          anim.bannerColor = "#38bdf8";
          anim.bannerBg = "rgba(8, 22, 42, 0.92)";
          spawnRipple(attackHome ? 0.91 : 0.09, 0.5, "#38bdf8");
        } else if (act.type === "post") {
          anim.goalBannerTimer = 1.3;
          anim.goalBannerText = act.banner || "NA TRAVE!";
          anim.bannerSubText = "Quase entrou!";
          anim.bannerColor = "#f59e0b";
          anim.bannerBg = "rgba(38, 20, 6, 0.92)";
          spawnRipple(attackHome ? 0.96 : 0.04, 0.36, "#f59e0b");
        } else {
          spawnRipple(attackHome ? 0.91 : 0.09, 0.5, "#38bdf8");
        }
      } else if (act.type === "steal") {
        anim.goalBannerTimer = 1.1;
        anim.goalBannerText = act.banner || "DESARME!";
        anim.bannerSubText = "Posse recuperada";
        anim.bannerColor = "#19C37D";
        anim.bannerBg = "rgba(8, 28, 22, 0.90)";
        spawnRipple(anim.ballPos.x, anim.ballPos.y, "#19C37D");
      } else if (act.type === "yellow" || act.type === "red") {
        anim.goalBannerTimer = 1.5;
        anim.goalBannerText = act.banner || (act.type === "red" ? "CARTÃO VERMELHO!" : "CARTÃO AMARELO!");
        anim.bannerSubText = act.type === "red" ? "2 min com 1 jogador a menos" : "Advertência oficial";
        anim.bannerColor = act.type === "red" ? "#ef4444" : "#facc15";
        anim.bannerBg = act.type === "red" ? "rgba(42, 8, 12, 0.93)" : "rgba(36, 28, 6, 0.93)";
        spawnRipple(anim.ballPos.x, anim.ballPos.y, anim.bannerColor);
      }
    }

    // Passes de jogador em jogador enquanto a partida rola
    if (active) {
      if (anim.passProgress < 1) {
        anim.passProgress = Math.min(1, anim.passProgress + dt * 2.6 * speedMult);
        const ease = 1 - Math.pow(1 - anim.passProgress, 2);
        anim.ballPos.x = lerp(anim.passFrom.x, anim.passTo.x, ease);
        anim.ballPos.y = lerp(anim.passFrom.y, anim.passTo.y, ease);
      } else {
        const owner = match.ballOwner || "home";
        if (anim.carrierSide !== owner) {
          anim.carrierSide = owner;
          anim.carrierIdx = 1 + Math.floor(Math.random() * 4);
          const list = owner === "home" ? anim.homeCoords : anim.awayCoords;
          anim.passFrom = { ...anim.ballPos };
          anim.passTo = { ...list[anim.carrierIdx] };
          anim.passProgress = 0;
        } else {
          const list = owner === "home" ? anim.homeCoords : anim.awayCoords;
          const carrier = list[anim.carrierIdx] || list[1];
          anim.ballPos.x = lerp(anim.ballPos.x, carrier.x, Math.min(1, dt * 12));
          anim.ballPos.y = lerp(anim.ballPos.y, carrier.y, Math.min(1, dt * 12));

          anim.passCooldown -= dt * speedMult;
          if (anim.passCooldown <= 0) {
            const candidates = [1, 2, 3, 4].filter((i) => i !== anim.carrierIdx);
            const nextIdx = candidates[Math.floor(Math.random() * candidates.length)];
            anim.passFrom = { ...anim.ballPos };
            anim.carrierIdx = nextIdx;
            anim.passTo = { ...list[nextIdx] };
            anim.passProgress = 0;
            anim.isShotTrail = false;
            anim.passCooldown = 0.42 + Math.random() * 0.38;
            spawnRipple(anim.passFrom.x, anim.passFrom.y, "rgba(250, 204, 21, 0.9)");
          }
        }
      }

      anim.trail.push({ x: anim.ballPos.x, y: anim.ballPos.y });
      if (anim.trail.length > 10) anim.trail.shift();
    }
  }

  function drawMiniStaminaBar(ctx, px, py, energy) {
    const e = Math.max(0, Math.min(100, typeof energy === "number" ? energy : 100));
    const bw = 24;
    const bh = 3.5;
    const bx = px - bw / 2;
    const by = py + 16;
    ctx.fillStyle = "rgba(5, 10, 22, 0.85)";
    ctx.fillRect(bx - 0.5, by - 0.5, bw + 1, bh + 1);
    ctx.fillStyle = e >= 75 ? "#22c55e" : e >= 55 ? "#84cc16" : e >= 35 ? "#f59e0b" : "#ef4444";
    ctx.fillRect(bx, by, (bw * e) / 100, bh);
  }

  function renderLiveFrame(canvas, match) {
    if (!canvas || !match) return;
    const W = 680;
    const H = 340;
    const ctx = setupHiDPI(canvas, W, H);

    if (anim.homeCoords.length !== 5 || anim.awayCoords.length !== 5) {
      stepAnimation(0.016);
    }

    // Transformação suave de câmera acompanhando a região da bola
    const zoom = anim.camZoom || 1.0;
    const panX = (0.5 - (anim.camX || 0.5)) * (W * (zoom - 1) * 0.85);
    ctx.save();
    ctx.translate(W / 2 + panX, H / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-W / 2, -H / 2);

    const { padX, padY, cw, ch } = drawArenaBase(ctx, W, H);

    const homePlayers = window.FM.Engine.getOnCourtPlayers(match.home);
    const awayPlayers = window.FM.Engine.getOnCourtPlayers(match.away);

    // Linhas de passe disponíveis a partir do portador da bola
    const carrierCoords = anim.carrierSide === "home" ? anim.homeCoords : anim.awayCoords;
    const carrierPt = carrierCoords[anim.carrierIdx];
    if (carrierPt) {
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.32)";
      ctx.lineWidth = 1.4;
      for (let i = 1; i < 5; i++) {
        if (i === anim.carrierIdx || !carrierCoords[i]) continue;
        ctx.beginPath();
        ctx.moveTo(padX + carrierPt.x * cw, padY + carrierPt.y * ch);
        ctx.lineTo(padX + carrierCoords[i].x * cw, padY + carrierCoords[i].y * ch);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Desenha jogadores da casa
    homePlayers.forEach((p, idx) => {
      const c = anim.homeCoords[idx] || { x: 0.2, y: 0.5 };
      const px = padX + c.x * cw;
      const py = padY + c.y * ch;
      const hasBall = anim.carrierSide === "home" && anim.carrierIdx === idx && anim.passProgress >= 0.85;
      if (hasBall) {
        ctx.beginPath();
        ctx.arc(px, py, 19, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(250, 204, 21, 0.82)";
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      drawPlayerToken(ctx, px, py, {
        color: match.home.color,
        label: p.name.slice(0, 2).toUpperCase(),
        name: hasBall ? p.name.split(" ")[0].slice(0, 10) : undefined,
        isFlyGK: idx === 0 && match.home.flyGK,
        radius: 14
      });
      if (!hasBall) drawMiniStaminaBar(ctx, px, py, p.energy);
    });

    // Desenha jogadores visitantes
    awayPlayers.forEach((p, idx) => {
      const c = anim.awayCoords[idx] || { x: 0.8, y: 0.5 };
      const px = padX + c.x * cw;
      const py = padY + c.y * ch;
      const hasBall = anim.carrierSide === "away" && anim.carrierIdx === idx && anim.passProgress >= 0.85;
      if (hasBall) {
        ctx.beginPath();
        ctx.arc(px, py, 19, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(250, 204, 21, 0.82)";
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      drawPlayerToken(ctx, px, py, {
        color: match.away.color,
        label: p.name.slice(0, 2).toUpperCase(),
        name: hasBall ? p.name.split(" ")[0].slice(0, 10) : undefined,
        isFlyGK: idx === 0 && match.away.flyGK,
        radius: 14
      });
      if (!hasBall) drawMiniStaminaBar(ctx, px, py, p.energy);
    });

    // Ondas de impacto de passe / defesa
    anim.ripples.forEach((rp) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, rp.alpha);
      ctx.beginPath();
      ctx.arc(padX + rp.x * cw, padY + rp.y * ch, rp.r, 0, Math.PI * 2);
      ctx.strokeStyle = rp.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    });

    // Rastro suave da bola nos passes (ou intenso nos chutes!)
    if (anim.trail.length > 1) {
      for (let i = 1; i < anim.trail.length; i++) {
        const a = anim.trail[i - 1];
        const b = anim.trail[i];
        ctx.beginPath();
        ctx.moveTo(padX + a.x * cw, padY + a.y * ch);
        ctx.lineTo(padX + b.x * cw, padY + b.y * ch);
        const rgb = anim.isShotTrail ? "249, 115, 22" : "250, 204, 21";
        ctx.strokeStyle = `rgba(${rgb}, ${(i / anim.trail.length) * (anim.isShotTrail ? 0.75 : 0.48)})`;
        ctx.lineWidth = (i / anim.trail.length) * (anim.isShotTrail ? 5.5 : 4);
        ctx.stroke();
      }
    }

    // Confetes / faíscas de gol
    anim.confetti.forEach((cf) => {
      ctx.save();
      ctx.globalAlpha = Math.min(1, cf.life);
      ctx.fillStyle = cf.color;
      ctx.fillRect(padX + cf.x * cw, padY + cf.y * ch, cf.size, cf.size * 0.7);
      ctx.restore();
    });

    // Bola com sombra e brilho neon
    const bx = padX + anim.ballPos.x * cw;
    const by = padY + anim.ballPos.y * ch;

    ctx.beginPath();
    ctx.ellipse(bx, by + 7, 6, 2.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.fill();

    ctx.save();
    ctx.shadowColor = "#facc15";
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(bx, by, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = "#fef08a";
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Restaura câmera antes de desenhar HUD de transmissão (scorebug + banners)
    ctx.restore();

    // HUD Scorebug integrado estilo transmissão esportiva no topo da quadra
    const sbW = 290;
    const sbH = 26;
    const sbX = W / 2 - sbW / 2;
    const sbY = 6;
    ctx.save();
    roundRectPath(ctx, sbX, sbY, sbW, sbH, 7);
    ctx.fillStyle = "rgba(7, 13, 28, 0.88)";
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.32)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Cores dos uniformes nas laterais do scorebug
    ctx.fillStyle = match.home.color || "#19C37D";
    ctx.fillRect(sbX + 4, sbY + 5, 4, sbH - 10);
    ctx.fillStyle = match.away.color || "#ef4444";
    ctx.fillRect(sbX + sbW - 8, sbY + 5, 4, sbH - 10);

    const clockTxt = window.FM.Engine && window.FM.Engine.formatClock
      ? window.FM.Engine.formatClock(match.half, match.tick)
      : `${match.half}ºT`;
    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 11px 'Archivo', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(match.home.short || "CAS", sbX + 14, sbY + sbH / 2 + 0.5);
    ctx.textAlign = "right";
    ctx.fillText(match.away.short || "VIS", sbX + sbW - 14, sbY + sbH / 2 + 0.5);

    ctx.textAlign = "center";
    ctx.fillStyle = "#facc15";
    ctx.font = "800 12px 'Archivo', sans-serif";
    ctx.fillText(`${match.homeScore} - ${match.awayScore}`, sbX + sbW * 0.41, sbY + sbH / 2 + 0.5);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 10px 'Archivo', sans-serif";
    ctx.fillText(clockTxt, sbX + sbW * 0.65, sbY + sbH / 2 + 0.5);

    // Indicador de posse (bolinha luminosa ao lado do time com a bola)
    ctx.beginPath();
    ctx.arc(match.ballOwner === "home" ? sbX + 54 : sbX + sbW - 54, sbY + sbH / 2, 3, 0, Math.PI * 2);
    ctx.fillStyle = "#19C37D";
    ctx.fill();
    ctx.restore();

    // Banner animado de narração visual dos acontecimentos
    if (anim.goalBannerTimer > 0) {
      const alpha = Math.min(1, anim.goalBannerTimer * 1.5);
      ctx.save();
      ctx.globalAlpha = alpha;
      const bw = 310;
      const bh = anim.bannerSubText ? 54 : 44;
      roundRectPath(ctx, W / 2 - bw / 2, H / 2 - bh / 2, bw, bh, 12);
      ctx.fillStyle = anim.bannerBg || "rgba(5, 22, 12, 0.92)";
      ctx.fill();
      ctx.strokeStyle = anim.bannerColor || "#22c55e";
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.fillStyle = anim.bannerColor || "#4ade80";
      ctx.font = "800 18px 'Archivo', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(anim.goalBannerText, W / 2, H / 2 - (anim.bannerSubText ? 7 : 0));

      if (anim.bannerSubText) {
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "600 11px 'Archivo', sans-serif";
        ctx.fillText(anim.bannerSubText, W / 2, H / 2 + 13);
      }
      ctx.restore();
    }
  }

  function loop(ts) {
    if (!anim.matchRef) {
      anim.rafId = null;
      return;
    }
    const dt = anim.lastFrameTs ? Math.min(0.06, (ts - anim.lastFrameTs) / 1000) : 0.016;
    anim.lastFrameTs = ts;

    stepAnimation(dt);
    const canvas = typeof document !== "undefined" ? document.getElementById("futsal-court") : null;
    if (canvas) {
      renderLiveFrame(canvas, anim.matchRef);
    }

    if (anim.isPlaying && !anim.matchRef.finished && !anim.matchRef.halftimePaused) {
      anim.rafId = requestAnimationFrame(loop);
    } else if (anim.goalBannerTimer > 0 || anim.confetti.length > 0 || anim.ripples.length > 0) {
      anim.rafId = requestAnimationFrame(loop);
    } else {
      anim.rafId = null;
    }
  }

  function syncLiveAnimation(match, isPlaying, speed) {
    if (anim.matchRef !== match) {
      anim.matchRef = match;
      anim.t = 0;
      anim.lastActionTick = -1;
      anim.goalBannerTimer = 0;
      anim.homeCoords = [];
      anim.awayCoords = [];
      anim.trail = [];
      anim.ballPos = { x: 0.5, y: 0.5 };
      anim.passProgress = 1;
      anim.carrierSide = "home";
      anim.carrierIdx = 1;
    }
    anim.isPlaying = Boolean(isPlaying);
    anim.speed = speed || 1;
    anim.lastFrameTs = 0;

    const canvas = typeof document !== "undefined" ? document.getElementById("futsal-court") : null;
    if (canvas && match) {
      renderLiveFrame(canvas, match);
    }

    if (typeof requestAnimationFrame !== "undefined" && match && (anim.isPlaying || anim.goalBannerTimer > 0)) {
      if (!anim.rafId) anim.rafId = requestAnimationFrame(loop);
    }
  }

  function drawCourt(canvas, match) {
    anim.matchRef = match;
    renderLiveFrame(canvas, match);
  }

  function drawTacticalPreview(canvas, team) {
    if (!canvas || !team) return;
    const W = 520;
    const H = 260;
    const ctx = setupHiDPI(canvas, W, H);
    const { padX, padY, cw, ch } = drawArenaBase(ctx, W, H);

    const formKey = team.formation || "3-1";
    const form = FORMATIONS[formKey] || FORMATIONS["3-1"];
    const links = TACTICAL_LINKS[formKey] || TACTICAL_LINKS["3-1"];
    const starters = window.FM.Engine.getOnCourtPlayers(team);
    const calcOvr = window.FM.Data ? window.FM.Data.calcOverall : null;

    // Coordenadas dos 5 titulares
    const coords = starters.map((_, idx) => {
      const pos = form[idx] || form[4];
      const x = Math.min(W - padX - 36, padX + pos.x * 1.25 * cw);
      const y = padY + pos.y * ch;
      return { x, y };
    });

    // Indicador sutil de direção de ataque
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    ctx.font = "700 9.5px 'Chakra Petch', sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("ATAQUE ➔", W - padX - 10, padY + 14);
    ctx.restore();

    // Linhas táticas tracejadas conectando o quarteto
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.36)";
    ctx.lineWidth = 1.6;
    links.forEach(([a, b]) => {
      if (coords[a] && coords[b]) {
        ctx.beginPath();
        ctx.moveTo(coords[a].x, coords[a].y);
        ctx.lineTo(coords[b].x, coords[b].y);
        ctx.stroke();
      }
    });
    ctx.restore();

    // Desenha os 5 titulares com OVR efetivo (penalizado se fora de posição) e nome em pill escura
    const slots =
      window.FM.Data && window.FM.Data.getFormationSlots
        ? window.FM.Data.getFormationSlots(formKey)
        : ["GK", "FIXO", "ALA", "ALA", "PIVO"];

    starters.forEach((p, idx) => {
      const c = coords[idx];
      const slotPos = slots[idx] || "ALA";
      const fit =
        window.FM.Data && window.FM.Data.getPositionPenalty
          ? window.FM.Data.getPositionPenalty(p.pos, slotPos)
          : { penalty: 0 };
      const effOvr =
        window.FM.Data && window.FM.Data.calcEffectiveOverall
          ? window.FM.Data.calcEffectiveOverall(p, slotPos)
          : calcOvr
          ? calcOvr(p)
          : undefined;
      const shortName = p.name.split(" ")[0].slice(0, 10);
      drawPlayerToken(ctx, c.x, c.y, {
        color: team.color,
        label: slotPos === "GK" ? "GK" : slotPos.slice(0, 2),
        name: shortName,
        ovr: effOvr,
        outOfPos: fit.penalty > 0,
        radius: 15
      });
    });
  }

  window.FM.Court = {
    drawCourt,
    syncLiveAnimation,
    drawTacticalPreview
  };
})();
