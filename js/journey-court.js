window.FM = window.FM || {};

(function () {
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function easeOut(t) {
    return 1 - Math.pow(1 - clamp(t, 0, 1), 2);
  }

  function setupHiDPI(canvas, logicalW, logicalH) {
    const dpr = Math.max(2, (typeof window !== "undefined" && window.devicePixelRatio) || 2);
    const targetW = Math.round(logicalW * dpr);
    const targetH = Math.round(logicalH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext("2d");
    if (ctx.setTransform) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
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

  function buildFormation(sit, athletePos, selectedMove) {
    const zone = (sit && sit.zone) || "ala_ataque";
    const side = (sit && sit.side) || "right";

    let myTeam = [
      { role: "GK", label: "GK", x: 0.08, y: 0.50 },
      { role: "FIXO", label: "FX", x: 0.38, y: 0.50 },
      { role: "ALA_D", label: "AD", x: 0.64, y: 0.80 },
      { role: "ALA_E", label: "AE", x: 0.64, y: 0.20 },
      { role: "PIVO", label: "PV", x: 0.80, y: 0.52 }
    ];

    let oppTeam = [
      { role: "GK", label: "GK", x: 0.92, y: 0.50 },
      { role: "FIXO", label: "FX", x: 0.82, y: 0.48 },
      { role: "ALA_D", label: "AD", x: 0.68, y: 0.72 },
      { role: "ALA_E", label: "AE", x: 0.68, y: 0.28 },
      { role: "PIVO", label: "PV", x: 0.52, y: 0.50 }
    ];

    let dangerZones = [{ x: 0.84, y: 0.50, rx: 0.11, ry: 0.26, kind: "attack" }];
    let openSpaces = [];
    let ballOwner = "me";

    if (zone === "ala_ataque") {
      const isRight = side === "right";
      myTeam = [
        { role: "GK", label: "GK", x: 0.08, y: 0.50 },
        { role: "FIXO", label: "FX", x: 0.44, y: 0.50 },
        { role: "ALA_D", label: "AD", x: 0.68, y: isRight ? 0.82 : 0.74 },
        { role: "ALA_E", label: "AE", x: 0.70, y: isRight ? 0.22 : 0.18 },
        { role: "PIVO", label: "PV", x: 0.81, y: isRight ? 0.56 : 0.44 }
      ];
      oppTeam = [
        { role: "GK", label: "GK", x: 0.92, y: 0.50 },
        { role: "FIXO", label: "FX", x: 0.84, y: isRight ? 0.54 : 0.46 },
        { role: "ALA_D", label: "AD", x: 0.74, y: isRight ? 0.76 : 0.66 },
        { role: "ALA_E", label: "AE", x: 0.72, y: isRight ? 0.34 : 0.24 },
        { role: "PIVO", label: "PV", x: 0.56, y: 0.50 }
      ];
      openSpaces = [
        { x: 0.84, y: isRight ? 0.24 : 0.76, r: 0.075, label: "2º Pau" },
        { x: 0.73, y: 0.50, r: 0.065, label: "Meio" }
      ];
    } else if (zone === "pivo_area") {
      myTeam = [
        { role: "GK", label: "GK", x: 0.08, y: 0.50 },
        { role: "FIXO", label: "FX", x: 0.46, y: 0.50 },
        { role: "ALA_D", label: "AD", x: 0.67, y: 0.78 },
        { role: "ALA_E", label: "AE", x: 0.69, y: 0.22 },
        { role: "PIVO", label: "PV", x: 0.80, y: 0.50 }
      ];
      oppTeam = [
        { role: "GK", label: "GK", x: 0.92, y: 0.50 },
        { role: "FIXO", label: "FX", x: 0.84, y: 0.50 },
        { role: "ALA_D", label: "AD", x: 0.72, y: 0.70 },
        { role: "ALA_E", label: "AE", x: 0.72, y: 0.30 },
        { role: "PIVO", label: "PV", x: 0.54, y: 0.50 }
      ];
      openSpaces = [
        { x: 0.75, y: 0.25, r: 0.07, label: "Corredor" },
        { x: 0.75, y: 0.75, r: 0.07, label: "Ala" }
      ];
    } else if (zone === "meio_ataque") {
      myTeam = [
        { role: "GK", label: "GK", x: 0.09, y: 0.50 },
        { role: "FIXO", label: "FX", x: 0.34, y: 0.50 },
        { role: "ALA_D", label: "AD", x: 0.60, y: 0.76 },
        { role: "ALA_E", label: "AE", x: 0.62, y: 0.24 },
        { role: "PIVO", label: "PV", x: 0.66, y: 0.50 }
      ];
      oppTeam = [
        { role: "GK", label: "GK", x: 0.92, y: 0.50 },
        { role: "FIXO", label: "FX", x: 0.78, y: 0.42 },
        { role: "ALA_D", label: "AD", x: 0.76, y: 0.62 },
        { role: "ALA_E", label: "AE", x: 0.44, y: 0.28 },
        { role: "PIVO", label: "PV", x: 0.38, y: 0.64 }
      ];
      openSpaces = [
        { x: 0.80, y: 0.22, r: 0.08, label: "Livre" },
        { x: 0.80, y: 0.78, r: 0.08, label: "Livre" }
      ];
    } else if (zone === "area_ataque" || zone === "tiro_livre") {
      myTeam = [
        { role: "GK", label: "GK", x: 0.08, y: 0.50 },
        { role: "FIXO", label: "FX", x: 0.48, y: 0.50 },
        { role: "ALA_D", label: "AD", x: 0.74, y: 0.76 },
        { role: "ALA_E", label: "AE", x: 0.76, y: 0.26 },
        { role: "PIVO", label: "PV", x: 0.76, y: 0.50 }
      ];
      oppTeam = [
        { role: "GK", label: "GK", x: 0.92, y: 0.50 },
        { role: "FIXO", label: "FX", x: 0.84, y: 0.58 },
        { role: "ALA_D", label: "AD", x: 0.72, y: 0.68 },
        { role: "ALA_E", label: "AE", x: 0.70, y: 0.34 },
        { role: "PIVO", label: "PV", x: 0.54, y: 0.50 }
      ];
      openSpaces = [{ x: 0.85, y: 0.34, r: 0.075, label: "Ângulo" }];
    } else if (zone === "meio_defesa" || zone === "area_defesa") {
      ballOwner = "opp";
      myTeam = [
        { role: "GK", label: "GK", x: 0.08, y: 0.50 },
        { role: "FIXO", label: "FX", x: 0.26, y: 0.50 },
        { role: "ALA_D", label: "AD", x: 0.34, y: 0.74 },
        { role: "ALA_E", label: "AE", x: 0.34, y: 0.26 },
        { role: "PIVO", label: "PV", x: 0.54, y: 0.50 }
      ];
      oppTeam = [
        { role: "GK", label: "GK", x: 0.92, y: 0.50 },
        { role: "FIXO", label: "FX", x: 0.58, y: 0.50 },
        { role: "ALA_D", label: "AD", x: 0.38, y: 0.68 },
        { role: "ALA_E", label: "AE", x: 0.36, y: 0.30 },
        { role: "PIVO", label: "PV", x: 0.22, y: 0.52 }
      ];
      dangerZones = [{ x: 0.16, y: 0.50, rx: 0.11, ry: 0.26, kind: "defense" }];
      openSpaces = [{ x: 0.28, y: 0.36, r: 0.065, label: "Cobertura" }];
    } else if (zone === "saida_bola") {
      myTeam = [
        { role: "GK", label: "GK", x: 0.08, y: 0.50 },
        { role: "FIXO", label: "FX", x: 0.24, y: 0.50 },
        { role: "ALA_D", label: "AD", x: 0.36, y: 0.80 },
        { role: "ALA_E", label: "AE", x: 0.36, y: 0.20 },
        { role: "PIVO", label: "PV", x: 0.64, y: 0.52 }
      ];
      oppTeam = [
        { role: "GK", label: "GK", x: 0.92, y: 0.50 },
        { role: "FIXO", label: "FX", x: 0.68, y: 0.50 },
        { role: "ALA_D", label: "AD", x: 0.32, y: 0.66 },
        { role: "ALA_E", label: "AE", x: 0.32, y: 0.34 },
        { role: "PIVO", label: "PV", x: 0.28, y: 0.50 }
      ];
      openSpaces = [
        { x: 0.52, y: 0.22, r: 0.07, label: "Saída" },
        { x: 0.66, y: 0.52, r: 0.07, label: "Pivô" }
      ];
    }

    let meIdx = 2;
    if (athletePos === "GK") meIdx = 0;
    else if (athletePos === "FIXO") meIdx = 1;
    else if (athletePos === "PIVO") meIdx = 4;
    else if (side === "left") meIdx = 3;

    const me = myTeam[meIdx];
    const baseMe = { x: me.x, y: me.y };
    if (selectedMove) {
      if (selectedMove === "approach_pivot") {
        me.x = clamp(lerp(me.x, myTeam[4].x - 0.06, 0.72), 0.16, 0.86);
        me.y = clamp(lerp(me.y, myTeam[4].y + (me.y >= 0.5 ? 0.08 : -0.08), 0.72), 0.14, 0.86);
      } else if (selectedMove === "open_wing") {
        me.x = clamp(me.x + 0.05, 0.22, 0.84);
        me.y = me.y >= 0.5 ? 0.86 : 0.14;
      } else if (selectedMove === "attack_second_post") {
        me.x = 0.85;
        me.y = me.y >= 0.5 ? 0.25 : 0.75;
      } else if (selectedMove === "infiltrate") {
        me.x = clamp(me.x + 0.12, 0.25, 0.85);
        me.y = clamp(lerp(me.y, 0.48, 0.55), 0.22, 0.78);
      } else if (selectedMove === "drop_defend") {
        me.x = clamp(me.x - 0.13, 0.14, 0.72);
        me.y = clamp(lerp(me.y, 0.50, 0.45), 0.24, 0.76);
      } else if (selectedMove === "find_space") {
        if (openSpaces.length > 0) {
          me.x = clamp(openSpaces[0].x, 0.18, 0.86);
          me.y = clamp(openSpaces[0].y, 0.16, 0.84);
        } else {
          me.x = clamp(me.x + 0.06, 0.20, 0.84);
          me.y = clamp(me.y > 0.5 ? me.y - 0.14 : me.y + 0.14, 0.16, 0.84);
        }
      }
    }

    return { myTeam, oppTeam, meIdx, baseMe, dangerZones, openSpaces, ballOwner };
  }

  function drawArenaBase(ctx, W, H, padX, padY, cw, ch) {
    const apronGrad = ctx.createLinearGradient(0, 0, 0, H);
    apronGrad.addColorStop(0, "#091529");
    apronGrad.addColorStop(1, "#060e1c");
    ctx.fillStyle = apronGrad;
    ctx.fillRect(0, 0, W, H);

    // Piso profissional azul-royal com holofote central
    const grad = ctx.createRadialGradient(W / 2, H / 2, 16, W / 2, H / 2, W * 0.6);
    grad.addColorStop(0, "#216ab4");
    grad.addColorStop(0.58, "#164e8a");
    grad.addColorStop(1, "#0e3562");
    ctx.fillStyle = grad;
    ctx.fillRect(padX, padY, cw, ch);

    ctx.fillStyle = "rgba(255,255,255,0.03)";
    const stripes = 12;
    const sw = cw / stripes;
    for (let i = 0; i < stripes; i += 2) {
      ctx.fillRect(padX + i * sw, padY, sw, ch);
    }

    const areaR = Math.min(68, ch * 0.28);
    ctx.fillStyle = "rgba(8, 28, 56, 0.45)";
    ctx.beginPath();
    ctx.arc(padX, H / 2, areaR, -Math.PI / 2, Math.PI / 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(W - padX, H / 2, areaR, Math.PI / 2, (Math.PI * 3) / 2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(241, 248, 255, 0.90)";
    ctx.lineWidth = 1.9;
    ctx.strokeRect(padX, padY, cw, ch);

    ctx.beginPath();
    ctx.moveTo(W / 2, padY);
    ctx.lineTo(W / 2, H - padY);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(W / 2, H / 2, Math.min(40, ch * 0.17), 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(padX, H / 2, areaR, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W - padX, H / 2, areaR, Math.PI / 2, (Math.PI * 3) / 2);
    ctx.stroke();

    // Arcos de escanteio e marcas de 6m / 10m
    const cr = 8;
    ctx.beginPath(); ctx.arc(padX, padY, cr, 0, Math.PI / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(W - padX, padY, cr, Math.PI / 2, Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(padX, H - padY, cr, -Math.PI / 2, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(W - padX, H - padY, cr, Math.PI, Math.PI * 1.5); ctx.stroke();

    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    [0.15, 0.25, 0.75, 0.85].forEach((f) => {
      ctx.beginPath();
      ctx.arc(padX + cw * f, H / 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Balizas com profundidade
    const gH = ch * 0.24;
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(padX - 8, H / 2 - gH / 2, 8, gH);
    ctx.fillRect(W - padX, H / 2 - gH / 2, 8, gH);
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 2;
    ctx.strokeRect(padX - 8, H / 2 - gH / 2, 8, gH);
    ctx.strokeRect(W - padX, H / 2 - gH / 2, 8, gH);
  }

  function drawTacticalCourt(canvas, state, m, play, progress) {
    if (!canvas || !m) return;
    const W = 640;
    const H = 300;
    const ctx = setupHiDPI(canvas, W, H);
    const padX = 24;
    const padY = 24;
    const cw = W - padX * 2;
    const ch = H - padY * 2;
    const p = typeof progress === "number" ? clamp(progress, 0, 1) : 1;

    const athlete = state.athlete || {};
    const sit = m.currentSituation || null;
    const myColor = (state.club && state.club.color) || "#19C37D";
    const oppColor = "#ef4444";
    const num = String(athlete.shirtNumber || 10);
    const nick = String(athlete.nickname || "VOCÊ").slice(0, 10);

    const form = buildFormation(sit, athlete.pos || "ALA", m.selectedMove || null);
    const meToken = form.myTeam[form.meIdx];
    let meDrawX = meToken.x;
    let meDrawY = meToken.y;

    if (!play && m.selectedMove && p < 1) {
      meDrawX = lerp(form.baseMe.x, meToken.x, easeOut(p));
      meDrawY = lerp(form.baseMe.y, meToken.y, easeOut(p));
    }

    // Calcula posição da bola, deslocamento dos jogadores e efeitos sincronizados com play.outcome
    let ballX = form.ballOwner === "me" ? meDrawX + 0.024 : form.oppTeam[4].x - 0.024;
    let ballY = form.ballOwner === "me" ? meDrawY : form.oppTeam[4].y;
    let trail = [];
    let ripple = null;
    let gkOppY = form.oppTeam[0].y;
    let oppDefX = form.oppTeam[1].x;
    let oppDefY = form.oppTeam[1].y;
    let celebrate = false;

    if (play) {
      const out = play.outcome || "";
      const mate = form.myTeam[form.meIdx === 4 ? 2 : 4];
      if (out === "goal") {
        const tMove = Math.min(1, p * 1.6);
        const tShot = clamp((p - 0.38) / 0.38, 0, 1);
        meDrawX = lerp(meToken.x, Math.min(0.84, meToken.x + 0.09), easeOut(tMove));
        meDrawY = lerp(meToken.y, 0.48, easeOut(tMove));
        gkOppY = lerp(0.50, 0.62, tShot);
        ballX = tShot > 0 ? lerp(meDrawX, 0.995, easeOut(tShot)) : meDrawX + 0.02;
        ballY = tShot > 0 ? lerp(meDrawY, 0.43, easeOut(tShot)) : meDrawY;
        if (tShot > 0) trail = [{ x: meDrawX, y: meDrawY }, { x: ballX, y: ballY }];
        if (p >= 0.72) {
          celebrate = true;
          ripple = { x: 0.99, y: 0.43, r: (p - 0.72) * 140, color: "#19C37D" };
        }
      } else if (out === "hit_post") {
        const tShot = clamp(p / 0.55, 0, 1);
        const tBounce = clamp((p - 0.55) / 0.45, 0, 1);
        ballX = tBounce <= 0 ? lerp(meToken.x, 0.97, easeOut(tShot)) : lerp(0.97, 0.80, easeOut(tBounce));
        ballY = tBounce <= 0 ? lerp(meToken.y, 0.38, easeOut(tShot)) : lerp(0.38, 0.24, easeOut(tBounce));
        trail = [{ x: meToken.x, y: meToken.y }, { x: ballX, y: ballY }];
        if (tBounce > 0) ripple = { x: 0.97, y: 0.38, r: tBounce * 65, color: "#f59e0b" };
      } else if (out === "shot_saved" || out === "rebound" || out === "corner_won") {
        const tShot = clamp(p / 0.55, 0, 1);
        const tDefl = clamp((p - 0.55) / 0.45, 0, 1);
        gkOppY = lerp(0.50, 0.41, tShot);
        const endX = out === "rebound" ? 0.80 : 0.96;
        const endY = out === "rebound" ? 0.56 : 0.18;
        ballX = tDefl <= 0 ? lerp(meToken.x, 0.92, easeOut(tShot)) : lerp(0.92, endX, easeOut(tDefl));
        ballY = tDefl <= 0 ? lerp(meToken.y, 0.42, easeOut(tShot)) : lerp(0.42, endY, easeOut(tDefl));
        trail = [{ x: meToken.x, y: meToken.y }, { x: ballX, y: ballY }];
        if (tDefl > 0) ripple = { x: 0.92, y: 0.42, r: tDefl * 60, color: "#38bdf8" };
      } else if (out === "assist") {
        const tPass = clamp(p / 0.48, 0, 1);
        const tFin = clamp((p - 0.48) / 0.42, 0, 1);
        if (tFin <= 0) {
          ballX = lerp(meToken.x, mate.x, easeOut(tPass));
          ballY = lerp(meToken.y, mate.y, easeOut(tPass));
          trail = [{ x: meToken.x, y: meToken.y }, { x: ballX, y: ballY }];
        } else {
          ballX = lerp(mate.x, 0.995, easeOut(tFin));
          ballY = lerp(mate.y, 0.46, easeOut(tFin));
          trail = [{ x: mate.x, y: mate.y }, { x: ballX, y: ballY }];
          if (p >= 0.78) celebrate = true;
        }
      } else if (out === "dribble_success") {
        const e = easeOut(p);
        meDrawX = lerp(meToken.x, Math.min(0.86, meToken.x + 0.16), e);
        meDrawY = lerp(meToken.y, clamp(meToken.y + (meToken.y > 0.5 ? -0.18 : 0.18), 0.18, 0.82), Math.sin(e * Math.PI * 0.65));
        oppDefX = lerp(form.oppTeam[1].x, form.oppTeam[1].x - 0.05, e);
        ballX = meDrawX + 0.022;
        ballY = meDrawY;
        ripple = { x: meDrawX, y: meDrawY, r: p * 42, color: "#19C37D" };
      } else if (out === "tackle_won" || out === "recovery") {
        const e = easeOut(Math.min(1, p * 1.4));
        meDrawX = lerp(meToken.x, form.oppTeam[4].x + 0.02, e);
        meDrawY = lerp(meToken.y, form.oppTeam[4].y, e);
        ballX = lerp(meDrawX, Math.min(0.75, meDrawX + 0.22), clamp((p - 0.45) * 2, 0, 1));
        ballY = meDrawY;
        if (p >= 0.45) ripple = { x: meDrawX, y: meDrawY, r: (p - 0.45) * 75, color: "#19C37D" };
      } else if (out === "big_save") {
        meDrawY = lerp(0.50, 0.40, easeOut(p));
        const tShot = clamp(p / 0.52, 0, 1);
        const tDefl = clamp((p - 0.52) / 0.48, 0, 1);
        ballX = tDefl <= 0 ? lerp(0.32, 0.08, easeOut(tShot)) : lerp(0.08, 0.26, easeOut(tDefl));
        ballY = tDefl <= 0 ? lerp(0.42, 0.41, easeOut(tShot)) : lerp(0.41, 0.20, easeOut(tDefl));
        trail = [{ x: 0.32, y: 0.42 }, { x: ballX, y: ballY }];
        if (tDefl > 0) ripple = { x: 0.08, y: 0.41, r: tDefl * 65, color: "#38bdf8" };
      } else if (out === "goal_conceded" || play.counterGoal) {
        const tShot = clamp(p / 0.72, 0, 1);
        ballX = lerp(0.34, 0.01, easeOut(tShot));
        ballY = lerp(0.48, 0.46, easeOut(tShot));
        trail = [{ x: 0.34, y: 0.48 }, { x: ballX, y: ballY }];
      } else {
        // Interceptado / falta / passe curto
        const e = easeOut(p);
        ballX = lerp(meToken.x, oppDefX, e);
        ballY = lerp(meToken.y, oppDefY, e);
        ripple = { x: ballX, y: ballY, r: p * 44, color: play.success ? "#19C37D" : "#ef4444" };
      }
    }

    // Câmera suave acompanhando a ação
    const zoom = play ? 1.06 : 1.02;
    const focusX = play ? ballX : meDrawX;
    const panX = (0.5 - focusX) * (W * (zoom - 1) * 0.75);
    ctx.save();
    ctx.translate(W / 2 + panX, H / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-W / 2, -H / 2);

    drawArenaBase(ctx, W, H, padX, padY, cw, ch);
    const toPx = (nx, ny) => ({ x: padX + nx * cw, y: padY + ny * ch });

    // Zonas de perigo e espaços livres (durante decisão)
    form.dangerZones.forEach((dz) => {
      const c = toPx(dz.x, dz.y);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, dz.rx * cw, dz.ry * ch, 0, 0, Math.PI * 2);
      ctx.fillStyle = dz.kind === "defense" ? "rgba(239, 68, 68, 0.14)" : "rgba(250, 204, 21, 0.12)";
      ctx.fill();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = dz.kind === "defense" ? "rgba(239, 68, 68, 0.45)" : "rgba(250, 204, 21, 0.42)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    });

    if (!play) {
      form.openSpaces.forEach((sp) => {
        const c = toPx(sp.x, sp.y);
        ctx.save();
        ctx.beginPath();
        ctx.arc(c.x, c.y, sp.r * ch, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(25, 195, 125, 0.15)";
        ctx.fill();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = "rgba(25, 195, 125, 0.58)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        if (sp.label) {
          ctx.fillStyle = "rgba(167, 243, 208, 0.92)";
          ctx.font = "700 9.5px 'Archivo', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(sp.label, c.x, c.y + 3);
        }
        ctx.restore();
      });

      if (m.selectedMove) {
        const a0 = toPx(form.baseMe.x, form.baseMe.y);
        const a1 = toPx(meToken.x, meToken.y);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(a0.x, a0.y);
        ctx.lineTo(a1.x, a1.y);
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = "rgba(25, 195, 125, 0.9)";
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.restore();
      }

      if (form.ballOwner === "me") {
        const fromPt = toPx(meDrawX, meDrawY);
        form.myTeam.forEach((tm, idx) => {
          if (idx === form.meIdx || idx === 0) return;
          const toPt = toPx(tm.x, tm.y);
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(fromPt.x, fromPt.y);
          ctx.lineTo(toPt.x, toPt.y);
          ctx.setLineDash([5, 5]);
          ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();
        });
      }
    }

    const drawToken = (nx, ny, fill, label, isMe, isGk, namePill) => {
      const pt = toPx(nx, ny);
      const r = isMe ? 13.5 : 11;
      if (isMe) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r + 6, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(250, 204, 21, 0.24)";
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fillStyle = isGk ? "#f59e0b" : fill;
      ctx.fill();
      ctx.lineWidth = isMe ? 2.6 : 1.6;
      ctx.strokeStyle = isMe ? "#fef08a" : "#0f172a";
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = isMe ? "800 10.5px 'Archivo', sans-serif" : "700 9px 'Archivo', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, pt.x, pt.y + 0.5);

      if (namePill) {
        const pw = Math.max(44, namePill.length * 6.5 + 10);
        const ph = 15;
        roundRectPath(ctx, pt.x - pw / 2, pt.y + r + 4, pw, ph, 5);
        ctx.fillStyle = "rgba(7, 13, 28, 0.88)";
        ctx.fill();
        ctx.fillStyle = "#fef08a";
        ctx.font = "700 9px 'Archivo', sans-serif";
        ctx.fillText(namePill, pt.x, pt.y + r + 4 + ph / 2 + 0.5);
      }
    };

    form.oppTeam.forEach((op, idx) => {
      const ox = idx === 1 ? oppDefX : op.x;
      const oy = idx === 0 ? gkOppY : idx === 1 ? oppDefY : op.y;
      drawToken(ox, oy, oppColor, idx === 0 ? "GK" : op.label, false, idx === 0, null);
    });
    form.myTeam.forEach((tm, idx) => {
      const isMe = idx === form.meIdx;
      let dx = isMe ? meDrawX : tm.x;
      let dy = isMe ? meDrawY : tm.y;
      if (celebrate && !isMe && idx > 0) {
        dx = lerp(dx, meDrawX, 0.45);
        dy = lerp(dy, meDrawY, 0.45);
      }
      drawToken(dx, dy, myColor, isMe ? num : tm.label, isMe, idx === 0, isMe ? nick : null);
    });

    if (ripple) {
      const rp = toPx(ripple.x, ripple.y);
      ctx.save();
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, Math.max(4, ripple.r), 0, Math.PI * 2);
      ctx.strokeStyle = ripple.color;
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = 0.7;
      ctx.stroke();
      ctx.restore();
    }

    if (trail.length === 2) {
      const t0 = toPx(trail[0].x, trail[0].y);
      const t1 = toPx(trail[1].x, trail[1].y);
      ctx.beginPath();
      ctx.moveTo(t0.x, t0.y);
      ctx.lineTo(t1.x, t1.y);
      ctx.strokeStyle = play && play.kind === "goal" ? "rgba(249,115,22,0.85)" : "rgba(250,204,21,0.85)";
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    const bp = toPx(ballX, ballY);
    ctx.beginPath();
    ctx.arc(bp.x, bp.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#fef08a";
    ctx.fill();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (celebrate) {
      const cols = ["#19C37D", "#EABF53", "#F1F5F9", "#38bdf8"];
      for (let i = 0; i < 18; i++) {
        const ang = (i / 18) * Math.PI * 2;
        const dist = (p - 0.72) * 180;
        ctx.fillStyle = cols[i % cols.length];
        ctx.fillRect(W - padX - 18 + Math.cos(ang) * dist, H / 2 + Math.sin(ang) * dist, 4.5, 4.5);
      }
    }

    // Restaura câmera antes de desenhar Scorebug e Banner
    ctx.restore();

    // Scorebug integrado de transmissão
    const sbW = 286;
    const sbH = 24;
    const sbX = W / 2 - sbW / 2;
    const sbY = 5;
    ctx.save();
    roundRectPath(ctx, sbX, sbY, sbW, sbH, 7);
    ctx.fillStyle = "rgba(7, 13, 28, 0.88)";
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.34)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = myColor;
    ctx.fillRect(sbX + 4, sbY + 4, 4, sbH - 8);
    ctx.fillStyle = oppColor;
    ctx.fillRect(sbX + sbW - 8, sbY + 4, 4, sbH - 8);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 10.5px 'Archivo', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(String(m.myTeamName || "SEU").slice(0, 9).toUpperCase(), sbX + 13, sbY + sbH / 2 + 0.5);
    ctx.textAlign = "right";
    ctx.fillText(String(m.oppName || "RIV").slice(0, 9).toUpperCase(), sbX + sbW - 13, sbY + sbH / 2 + 0.5);

    ctx.textAlign = "center";
    ctx.fillStyle = "#facc15";
    ctx.font = "800 12px 'Archivo', sans-serif";
    ctx.fillText(`${m.myScore} - ${m.oppScore}`, sbX + sbW * 0.44, sbY + sbH / 2 + 0.5);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 10px 'Archivo', sans-serif";
    ctx.fillText(`${m.half || 1}ºT ${m.minute || 0}'`, sbX + sbW * 0.65, sbY + sbH / 2 + 0.5);
    ctx.restore();

    // Banner esportivo profissional no replay
    if (play && p >= 0.70) {
      const bw = 290;
      const bh = 44;
      ctx.save();
      roundRectPath(ctx, W / 2 - bw / 2, H / 2 - bh / 2, bw, bh, 11);
      ctx.fillStyle = play.success ? "rgba(5, 24, 15, 0.93)" : "rgba(42, 10, 14, 0.93)";
      ctx.fill();
      ctx.strokeStyle = play.success ? "#19C37D" : "#ef4444";
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = play.success ? "#19C37D" : "#fca5a5";
      ctx.font = "800 15px 'Archivo', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(play.banner || "", W / 2, H / 2 + 1);
      ctx.restore();
    }
  }

  window.FM.JourneyCourt = {
    drawTacticalCourt
  };
})();
