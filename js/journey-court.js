window.FM = window.FM || {};

(function () {
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  // Gera formação 5x5 realista de futsal (coordenadas normalizadas 0..1) por zona/situação
  function buildFormation(sit, athletePos, selectedMove) {
    const zone = (sit && sit.zone) || "ala_ataque";
    const side = (sit && sit.side) || "right";

    // Padrão: meu time ataca para a DIREITA (x -> 1.0), adversário defende à direita
    let myTeam = [
      { role: "GK", label: "GK", x: 0.07, y: 0.50 },
      { role: "FIXO", label: "FX", x: 0.38, y: 0.50 },
      { role: "ALA_D", label: "AD", x: 0.64, y: 0.80 },
      { role: "ALA_E", label: "AE", x: 0.64, y: 0.20 },
      { role: "PIVO", label: "PV", x: 0.80, y: 0.52 }
    ];

    let oppTeam = [
      { role: "GK", label: "GK", x: 0.93, y: 0.50 },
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
        { role: "GK", label: "GK", x: 0.93, y: 0.50 },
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
        { role: "GK", label: "GK", x: 0.93, y: 0.50 },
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
      // Contra-ataque 3x2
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
        { role: "PIVO", label: "PV", x: 0.78, y: 0.50 }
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

    // Identifica qual índice é o atleta controlado
    let meIdx = 2; // ALA_D padrão
    if (athletePos === "GK") meIdx = 0;
    else if (athletePos === "FIXO") meIdx = 1;
    else if (athletePos === "PIVO") meIdx = 4;
    else if (side === "left") meIdx = 3;

    // Aplica deslocamento visual conforme movimentação tática escolhida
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

  function drawPitchBase(ctx, W, H, pad, cw, ch) {
    // Fundo da quadra (madeira / poliesportiva estilizada Quinta Falta)
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "#0b2436");
    grad.addColorStop(0.5, "#0f3246");
    grad.addColorStop(1, "#0b2436");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Faixas sutis de quadra
    ctx.fillStyle = "rgba(255,255,255,0.025)";
    const stripes = 8;
    for (let i = 0; i < stripes; i += 2) {
      ctx.fillRect(pad + (i * cw) / stripes, pad, cw / stripes, ch);
    }

    // Linhas da quadra
    ctx.strokeStyle = "rgba(226,232,240,0.42)";
    ctx.lineWidth = 1.6;
    ctx.strokeRect(pad, pad, cw, ch);

    // Linha do meio + círculo central
    ctx.beginPath();
    ctx.moveTo(W / 2, pad);
    ctx.lineTo(W / 2, H - pad);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(W / 2, H / 2, ch * 0.18, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(W / 2, H / 2, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(226,232,240,0.65)";
    ctx.fill();

    // Áreas semicirculares de futsal (esquerda e direita)
    ctx.beginPath();
    ctx.arc(pad, H / 2, ch * 0.30, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(W - pad, H / 2, ch * 0.30, Math.PI / 2, (3 * Math.PI) / 2);
    ctx.stroke();

    // Marcas de 6m e 10m
    [pad + cw * 0.16, W - pad - cw * 0.16, pad + cw * 0.26, W - pad - cw * 0.26].forEach((mx) => {
      ctx.beginPath();
      ctx.arc(mx, H / 2, 2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Balizas
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(pad - 6, H / 2 - ch * 0.14, 6, ch * 0.28);
    ctx.fillRect(W - pad, H / 2 - ch * 0.14, 6, ch * 0.28);
  }

  function drawTacticalCourt(canvas, state, m, play, progress) {
    if (!canvas || !m) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    const pad = 16;
    const cw = W - pad * 2;
    const ch = H - pad * 2;
    const p = typeof progress === "number" ? clamp(progress, 0, 1) : 1;

    drawPitchBase(ctx, W, H, pad, cw, ch);

    const athlete = state.athlete || {};
    const sit = m.currentSituation || null;
    const myColor = (state.club && state.club.color) || "#19C37D";
    const oppColor = "#ef4444";
    const num = String(athlete.shirtNumber || 10);

    const form = buildFormation(sit, athlete.pos || "ALA", m.selectedMove || null);
    const toPx = (nx, ny) => ({ x: pad + nx * cw, y: pad + ny * ch });

    // 1. Zonas de perigo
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

    // 2. Espaços disponíveis (quando ainda está decidindo, não no replay)
    if (!play) {
      form.openSpaces.forEach((sp) => {
        const c = toPx(sp.x, sp.y);
        ctx.save();
        ctx.beginPath();
        ctx.arc(c.x, c.y, sp.r * ch, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(25, 195, 125, 0.14)";
        ctx.fill();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = "rgba(25, 195, 125, 0.55)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        if (sp.label) {
          ctx.fillStyle = "rgba(167, 243, 208, 0.9)";
          ctx.font = "700 9px 'Archivo', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(sp.label, c.x, c.y + 3);
        }
        ctx.restore();
      });
    }

    // 3. Animação de movimentação tática (se houver) ou de replay do lance
    const meToken = form.myTeam[form.meIdx];
    let meDrawX = meToken.x;
    let meDrawY = meToken.y;

    if (!play && m.selectedMove && p < 1) {
      meDrawX = lerp(form.baseMe.x, meToken.x, p);
      meDrawY = lerp(form.baseMe.y, meToken.y, p);
    }

    // Seta tracejada da movimentação tática escolhida
    if (!play && m.selectedMove) {
      const a0 = toPx(form.baseMe.x, form.baseMe.y);
      const a1 = toPx(meToken.x, meToken.y);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(a0.x, a0.y);
      ctx.lineTo(a1.x, a1.y);
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = "rgba(25, 195, 125, 0.85)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // Posição da bola e rastro
    let ballX = form.ballOwner === "me" ? meDrawX + 0.025 : form.oppTeam[4].x - 0.025;
    let ballY = form.ballOwner === "me" ? meDrawY : form.oppTeam[4].y;
    let trail = [];

    if (play) {
      const mate = form.myTeam[form.meIdx === 4 ? 2 : 4];
      const def = form.oppTeam[1];
      if (play.kind === "goal") {
        const tMove = Math.min(1, p * 1.45);
        const tShot = Math.max(0, (p - 0.42) / 0.58);
        meDrawX = lerp(meToken.x, Math.min(0.84, meToken.x + 0.09), tMove);
        meDrawY = lerp(meToken.y, 0.48, tMove);
        const endX = play.success ? 0.99 : play.counterGoal ? 0.10 : 0.92;
        const endY = play.success ? 0.43 : play.counterGoal ? 0.50 : 0.28;
        ballX = tShot > 0 ? lerp(meDrawX, endX, tShot) : meDrawX + 0.02;
        ballY = tShot > 0 ? lerp(meDrawY, endY, tShot) : meDrawY;
        if (tShot > 0) trail = [{ x: meDrawX, y: meDrawY }, { x: ballX, y: ballY }];
      } else if (play.kind === "assist") {
        const tPass = Math.min(1, p * 2.0);
        const tFin = Math.max(0, (p - 0.5) / 0.5);
        if (tFin <= 0) {
          ballX = lerp(meToken.x, play.success ? mate.x : def.x, tPass);
          ballY = lerp(meToken.y, play.success ? mate.y : def.y, tPass);
          trail = [{ x: meToken.x, y: meToken.y }, { x: ballX, y: ballY }];
        } else if (play.success) {
          ballX = lerp(mate.x, 0.99, tFin);
          ballY = lerp(mate.y, 0.46, tFin);
          trail = [{ x: mate.x, y: mate.y }, { x: ballX, y: ballY }];
        } else {
          ballX = def.x;
          ballY = def.y;
        }
      } else if (play.kind === "tackle") {
        meDrawX = lerp(meToken.x, form.oppTeam[4].x + 0.02, Math.min(1, p * 1.4));
        meDrawY = lerp(meToken.y, form.oppTeam[4].y, Math.min(1, p * 1.4));
        ballX = play.success ? lerp(meDrawX, Math.min(0.76, meDrawX + 0.25), Math.max(0, (p - 0.48) * 2)) : lerp(form.oppTeam[4].x, 0.02, Math.max(0, (p - 0.5) * 2));
        ballY = meDrawY;
      } else if (play.kind === "save") {
        meDrawY = lerp(0.50, play.success ? 0.41 : 0.60, p);
        const endX = play.success ? 0.28 : 0.01;
        const endY = play.success ? 0.22 : 0.45;
        ballX = p < 0.55 ? lerp(0.32, 0.08, p / 0.55) : lerp(0.08, endX, (p - 0.55) / 0.45);
        ballY = p < 0.55 ? lerp(0.42, 0.45, p / 0.55) : lerp(0.45, endY, (p - 0.55) / 0.45);
        trail = [{ x: 0.32, y: 0.42 }, { x: ballX, y: ballY }];
      }
    }

    // 4. Linhas de passe disponíveis (quando o usuário tem a posse e está decidindo)
    if (!play && form.ballOwner === "me") {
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

    const drawToken = (nx, ny, fill, label, isMe, isGk) => {
      const pt = toPx(nx, ny);
      const r = isMe ? 12.5 : 10;
      if (isMe) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r + 5, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(250, 204, 21, 0.22)";
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fillStyle = isGk ? "#f59e0b" : fill;
      ctx.fill();
      ctx.lineWidth = isMe ? 2.5 : 1.5;
      ctx.strokeStyle = isMe ? "#fef08a" : "#0f172a";
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = isMe ? "800 10px 'Archivo', sans-serif" : "700 8.5px 'Archivo', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, pt.x, pt.y + 0.5);
    };

    // 5. Desenha adversários (5) e companheiros (5)
    form.oppTeam.forEach((op, idx) => {
      drawToken(op.x, op.y, oppColor, idx === 0 ? "GK" : op.label, false, idx === 0);
    });
    form.myTeam.forEach((tm, idx) => {
      const isMe = idx === form.meIdx;
      const dx = isMe ? meDrawX : tm.x;
      const dy = isMe ? meDrawY : tm.y;
      drawToken(dx, dy, myColor, isMe ? num : tm.label, isMe, idx === 0);
    });

    // 6. Rastro + Bola
    if (trail.length === 2) {
      const t0 = toPx(trail[0].x, trail[0].y);
      const t1 = toPx(trail[1].x, trail[1].y);
      ctx.beginPath();
      ctx.moveTo(t0.x, t0.y);
      ctx.lineTo(t1.x, t1.y);
      ctx.strokeStyle = play && play.kind === "goal" ? "rgba(249,115,22,0.8)" : "rgba(250,204,21,0.8)";
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }

    const bp = toPx(ballX, ballY);
    ctx.beginPath();
    ctx.arc(bp.x, bp.y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = "#fef08a";
    ctx.fill();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Legenda discreta no canto superior
    ctx.fillStyle = "rgba(226, 232, 240, 0.72)";
    ctx.font = "700 9px 'Archivo', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("SEU ATAQUE ->", pad + 6, pad + 11);

    // Banner no replay
    if (play && p >= 0.72) {
      const bw = 270;
      const bh = 38;
      ctx.fillStyle = play.success ? "rgba(16, 27, 45, 0.94)" : "rgba(42, 10, 14, 0.94)";
      ctx.fillRect(W / 2 - bw / 2, H / 2 - bh / 2, bw, bh);
      ctx.strokeStyle = play.success ? "#19C37D" : "#ef4444";
      ctx.lineWidth = 2;
      ctx.strokeRect(W / 2 - bw / 2, H / 2 - bh / 2, bw, bh);
      ctx.fillStyle = play.success ? "#19C37D" : "#fca5a5";
      ctx.font = "800 14px 'Archivo', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(play.banner || "", W / 2, H / 2 + 1);
    }
  }

  window.FM.JourneyCourt = {
    drawTacticalCourt
  };
})();
