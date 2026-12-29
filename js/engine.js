window.FM = window.FM || {};

(function () {
  function rand() {
    return Math.random();
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function addDays(dateStr, days) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + days));
    const yy = dt.getUTCFullYear();
    const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(dt.getUTCDate()).padStart(2, "0");
    return `${yy}-${mm}-${dd}`;
  }

  function formatDateBR(dateStr) {
    if (!dateStr) return "";
    const [y, m, d] = dateStr.split("-");
    return `${d}/${m}/${y}`;
  }

  function generateTrainingCalendar(startDateStr, schedule) {
    const matchDates = new Set((schedule || []).map((r) => r.date).filter(Boolean));
    const trainingDays = {};
    // Cobre ~14 semanas a partir da data inicial, alternando:
    // semana par (0, 2, 4...): 2 treinos (Terça e Quinta)
    // semana ímpar (1, 3, 5...): 1 treino (Quinta)
    for (let w = 0; w < 14; w++) {
      const weekStart = addDays(startDateStr || "2026-03-01", w * 7);
      const offsets = w % 2 === 0 ? [2, 4] : [4]; // 2 treinos em uma semana, 1 treino na outra
      offsets.forEach((off) => {
        let candidate = addDays(weekStart, off);
        if (matchDates.has(candidate)) {
          candidate = addDays(candidate, 1);
        }
        if (!matchDates.has(candidate)) {
          trainingDays[candidate] = { done: false };
        }
      });
    }
    return trainingDays;
  }

  function generateSchedule(teams, startDateStr) {
    const ids = teams.map((t) => t.id);
    const n = ids.length;
    const rounds = [];
    const list = ids.slice();
    let matchDate = addDays(startDateStr || "2026-03-01", 8); // 1ª rodada em 09/03 (após pré-temporada 02-06/03)

    for (let r = 0; r < n - 1; r++) {
      const matches = [];
      for (let i = 0; i < n / 2; i++) {
        const home = list[i];
        const away = list[n - 1 - i];
        matches.push(r % 2 === 0 ? { homeId: home, awayId: away } : { homeId: away, awayId: home });
      }
      rounds.push({ round: r + 1, date: matchDate, matches, played: false });
      // Alterna 4 dias e 3 dias (ex: Sábado -> Quarta -> Sábado)
      matchDate = addDays(matchDate, r % 2 === 0 ? 4 : 3);
      const last = list.pop();
      list.splice(1, 0, last);
    }
    return rounds;
  }

  function createStandings(teams) {
    const map = {};
    teams.forEach((t) => {
      map[t.id] = {
        teamId: t.id,
        name: t.name,
        short: t.short,
        color: t.color,
        logo: t.logo || "",
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        gf: 0,
        ga: 0,
        pts: 0
      };
    });
    return map;
  }

  function getOnCourtPlayers(team) {
    const byId = {};
    team.players.forEach((p) => {
      if (!p.suspended && !p.redCard) byId[p.id] = p;
    });
    let onCourt = (team.starters || []).map((id) => byId[id]).filter(Boolean);
    if (onCourt.length < 5) {
      const used = new Set(onCourt.map((p) => p.id));
      for (const p of team.players) {
        if (!p.suspended && !p.redCard && !used.has(p.id) && onCourt.length < 5) {
          onCourt.push(p);
          used.add(p.id);
        }
      }
    }
    return onCourt.slice(0, 5);
  }

  function effectiveRating(player, key, slotPos) {
    const energyFactor =
      window.FM.Data && window.FM.Data.getFatiguePenalty
        ? window.FM.Data.getFatiguePenalty(player.energy).multiplier
        : 0.45 + (player.energy / 100) * 0.55;
    const posMult =
      slotPos && window.FM.Data && window.FM.Data.getPositionPenalty
        ? window.FM.Data.getPositionPenalty(player.pos, slotPos).multiplier
        : 1.0;
    return (player.attrs[key] || 50) * energyFactor * posMult;
  }

  function getTeamStrength(team, flyGK, oppTeam) {
    const onCourt = getOnCourtPlayers(team);
    const slots =
      window.FM.Data && window.FM.Data.getFormationSlots
        ? window.FM.Data.getFormationSlots(team.formation)
        : ["GK", "FIXO", "ALA", "ALA", "PIVO"];

    const gk = onCourt[0];
    const lineEntries = onCourt.slice(1).map((p, i) => ({ player: p, slot: slots[i + 1] }));
    const line = lineEntries.map((e) => e.player);

    const avgFin = lineEntries.reduce((s, e) => s + effectiveRating(e.player, "fin", e.slot), 0) / Math.max(1, lineEntries.length);
    const avgPas = lineEntries.reduce((s, e) => s + effectiveRating(e.player, "pas", e.slot), 0) / Math.max(1, lineEntries.length);
    const avgMar = lineEntries.reduce((s, e) => s + effectiveRating(e.player, "mar", e.slot), 0) / Math.max(1, lineEntries.length);
    const avgDri = lineEntries.reduce((s, e) => s + effectiveRating(e.player, "dri", e.slot), 0) / Math.max(1, lineEntries.length);
    const gkVal = effectiveRating(gk, "gk", slots[0]);

    let atk = avgFin * 0.4 + avgPas * 0.3 + avgDri * 0.3;
    let def = avgMar * 0.55 + gkVal * 0.45;

    if (team.formation === "4-0") {
      atk += 2;
      def -= 1;
    } else if (team.formation === "2-2") {
      def += 2;
    }

    const MT = window.FM.ManagerTactics;
    const tact = MT ? MT.getTacticalProfile(team, oppTeam, onCourt) : null;
    if (tact) {
      atk += tact.atkMod;
      def += tact.defMod;
    } else {
      if (team.mentality === "high") {
        atk += 5;
        def -= 3;
      } else if (team.mentality === "low") {
        atk -= 4;
        def += 5;
      }
    }

    if (flyGK) {
      atk += 12;
      def -= 18;
    }

    if ((team.redPenaltyTicks || 0) > 0) {
      atk -= 10;
      def -= 14;
    }

    if (team.trainingFocus === "fin") atk += 3;
    else if (team.trainingFocus === "pas") atk += 2;
    else if (team.trainingFocus === "mar") def += 4;

    return { atk, def, gk, line, onCourt, tact };
  }

  function createMatchState(homeTeam, awayTeam) {
    // Deep-clone match players so match energy doesn't mutate permanently unless synced
    const cloneTeam = (t) => ({
      id: t.id,
      name: t.name,
      short: t.short,
      color: t.color,
      logo: t.logo || "",
      formation: t.formation || "3-1",
      mentality: t.mentality || "balanced",
      playStyle: t.playStyle || (t.mentality === "high" ? "high_press" : t.mentality === "low" ? "low_block" : "possession"),
      marking: t.marking || "zone",
      intensity: t.intensity || (t.mentality === "high" ? "aggressive" : t.mentality === "low" ? "conservative" : "balanced"),
      instruction: t.instruction || "none",
      starters: (t.starters || []).slice(),
      flyGK: false,
      redPenaltyTicks: 0,
      timeoutsLeft: 1,
      fouls: 0,
      shots: 0,
      shotsOnTarget: 0,
      saves: 0,
      passesCompleted: 0,
      passesAttempted: 0,
      tackles: 0,
      recoveries: 0,
      turnovers: 0,
      corners: 0,
      possessionTicks: 0,
      trainingFocus: t.trainingFocus || "balanced",
      players: t.players.map((p) => {
        const startEnergy = typeof p.energy === "number" ? Math.max(20, Math.min(100, Math.round(p.energy))) : 100;
        return {
          ...p,
          attrs: { ...p.attrs },
          energy: startEnergy,
          startEnergy,
          matchMaxEnergy: startEnergy,
          ticksPlayed: 0,
          yellows: 0,
          redCard: false,
          matchRating: 6.3,
          mStats: {
            goals: 0,
            assists: 0,
            shots: 0,
            shotsOnTarget: 0,
            passesOk: 0,
            passesErr: 0,
            tackles: 0,
            recoveries: 0,
            saves: 0,
            turnovers: 0,
            fouls: 0
          }
        };
      })
    });

    return {
      home: cloneTeam(homeTeam),
      away: cloneTeam(awayTeam),
      half: 1,
      tick: 0, // 0..40 per half (each tick = 30s -> 20 min)
      maxTicksPerHalf: 40,
      homeScore: 0,
      awayScore: 0,
      finished: false,
      halftimePaused: false,
      ballOwner: "home",
      ballZone: 0.5, // 0 = home goal, 1 = away goal
      logs: [
        { type: "info", text: "00:00 — Bola rolando! Começa o 1º tempo." }
      ]
    };
  }

  function formatClock(half, tick) {
    const totalSec = tick * 30;
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    const mm = String(mins).padStart(2, "0");
    const ss = String(secs).padStart(2, "0");
    return `${half}ºT ${mm}:${ss}`;
  }

  function drainAndRecover(team) {
    const onIds = new Set(getOnCourtPlayers(team).map((p) => p.id));
    const MT = window.FM.ManagerTactics;
    let drainMult = MT
      ? MT.getTacticalProfile(team).drainMult
      : team.mentality === "high"
      ? 1.55
      : team.mentality === "low"
      ? 0.72
      : 1.0;
    if (team.flyGK) drainMult *= 1.15;

    team.players.forEach((p) => {
      if (typeof p.matchMaxEnergy !== "number") p.matchMaxEnergy = Math.max(25, p.energy || 100);
      const ageFactor =
        window.FM.Data && window.FM.Data.getAgeFatigueFactor
          ? window.FM.Data.getAgeFatigueFactor(p.age)
          : 1.0;
      if (onIds.has(p.id)) {
        p.ticksPlayed = (p.ticksPlayed || 0) + 1;
        const resFactor = 1.24 - (((p.attrs && p.attrs.fis) || 70) / 100) * 0.48;
        // Quanto mais jovem menos cansa; quanto mais velho mais rápido desgasta
        const baseDrain = p.pos === "GK" ? 0.65 * ageFactor : 3.45 * drainMult * resFactor * ageFactor;
        const capDrain = p.pos === "GK" ? 0.24 * ageFactor : 0.88 * drainMult * resFactor * ageFactor;
        p.energy = Math.max(5, p.energy - baseDrain);
        p.matchMaxEnergy = Math.max(20, p.matchMaxEnergy - capDrain);
      } else {
        // Jovens retomam o fôlego mais rápido no banco do que veteranos
        const benchRec = 5.6 / Math.sqrt(ageFactor);
        p.energy = Math.min(p.matchMaxEnergy, p.energy + benchRec);
      }
    });
  }

  function getPositionDistance(playerPos, targetPos) {
    if (playerPos === targetPos) return 0;
    if (playerPos === "GK" || targetPos === "GK") return 99;
    if (window.FM.Data && window.FM.Data.getPositionPenalty) {
      return window.FM.Data.getPositionPenalty(playerPos, targetPos).penalty;
    }
    const near = {
      FIXO: ["ALA"],
      ALA: ["FIXO", "PIVO"],
      PIVO: ["ALA"]
    };
    return (near[targetPos] || []).includes(playerPos) ? 6 : 12;
  }

  function autoSubstituteTeam(team, matchLogs, clock, onlyTired) {
    const onCourt = getOnCourtPlayers(team);
    team.starters = onCourt.map((p) => p.id);
    const slots =
      window.FM.Data && window.FM.Data.getFormationSlots
        ? window.FM.Data.getFormationSlots(team.formation)
        : ["GK", "FIXO", "ALA", "ALA", "PIVO"];

    const onIds = new Set(team.starters);
    const bench = team.players.filter((p) => !onIds.has(p.id) && !p.suspended && !p.redCard);
    if (bench.length === 0) return [];

    const tiredThreshold = onlyTired ? 55 : 72;
    const minGain = onlyTired ? 12 : 6;
    const swaps = [];

    // Ordena índices em quadra do mais cansado para o menos cansado (linha primeiro)
    const indices = onCourt
      .map((p, idx) => ({ p, idx, slotPos: slots[idx] || p.pos }))
      .sort((a, b) => a.p.energy - b.p.energy);

    // Se clicado manualmente e ninguém estiver abaixo de 72%, ainda permite renovar quem tiver reserva bem mais descansado
    const anyTired = indices.some((x) => x.p.pos !== "GK" && x.p.energy < tiredThreshold);

    indices.forEach(({ p, idx, slotPos }) => {
      if (p.pos === "GK" || slotPos === "GK") {
        // Só troca goleiro se estiver muito cansado (< 48%) e houver outro GK descansado
        if (p.energy >= 48) return;
      } else if (onlyTired && p.energy >= tiredThreshold) {
        return;
      } else if (!onlyTired && anyTired && p.energy >= tiredThreshold) {
        return;
      }

      const targetPos = slotPos || p.pos;
      const candidates = bench
        .filter((b) => {
          if (targetPos === "GK") return b.pos === "GK" && b.energy > p.energy + minGain;
          if (b.pos === "GK") return false;
          return b.energy > p.energy + minGain;
        })
        .sort((a, b) => {
          const distA = getPositionDistance(a.pos, targetPos);
          const distB = getPositionDistance(b.pos, targetPos);
          if (distA !== distB) return distA - distB; // 1º: mesma posição, depois mais próxima
          const ovrA = window.FM.Data ? window.FM.Data.calcEffectiveOverall(a, targetPos) : 70;
          const ovrB = window.FM.Data ? window.FM.Data.calcEffectiveOverall(b, targetPos) : 70;
          const scoreA = a.energy * 0.75 + ovrA * 0.55;
          const scoreB = b.energy * 0.75 + ovrB * 0.55;
          return scoreB - scoreA;
        });

      if (candidates.length > 0) {
        const sub = candidates[0];
        team.starters[idx] = sub.id;
        onIds.delete(p.id);
        onIds.add(sub.id);
        const bIdx = bench.indexOf(sub);
        if (bIdx >= 0) bench.splice(bIdx, 1);

        const exactMatch = sub.pos === targetPos;
        swaps.push({ out: p, inPlayer: sub, targetPos, exactMatch });
        if (Array.isArray(matchLogs)) {
          const note = exactMatch ? `${sub.pos}` : `${sub.pos} na vaga de ${targetPos}`;
          matchLogs.unshift({
            type: "info",
            text: `${clock} — Substituição auto (${team.short}): sai ${p.name} (${Math.round(p.energy)}%) → entra ${sub.name} (${Math.round(sub.energy)}% · ${note}).`
          });
        }
      }
    });

    return swaps;
  }

  function aiManageTeam(team, oppTeam, myScore, oppScore, half, tick, logs, clock) {
    // Substitui jogadores abaixo de 62% de energia respeitando posição por posição
    autoSubstituteTeam(team, null, "", true);

    const MT = window.FM.ManagerTactics;
    if (MT) {
      if (half === 1 && tick === 1 && !team._aiTacticsInit) {
        MT.pickInitialAiTactics(team);
        team._aiTacticsInit = true;
      }
      MT.adaptAiTactics(team, oppTeam, myScore, oppScore, half, tick, logs, clock);
      return;
    }

    // Fallback legado
    if (half === 2 && tick >= 32 && myScore < oppScore) {
      team.flyGK = true;
      team.mentality = "high";
    } else if (myScore >= oppScore) {
      team.flyGK = false;
    }
  }

  function stepMatch(match, userTeamId) {
    if (match.finished || match.halftimePaused || match.pendingFreeKick || match.pendingCoachDecision) return;

    match.tick += 1;
    const clock = formatClock(match.half, match.tick);
    match.lastAction = { type: "pass", side: match.ballOwner, tick: match.tick };
    const MT = window.FM.ManagerTactics;

    if (match.home.redPenaltyTicks > 0) match.home.redPenaltyTicks -= 1;
    if (match.away.redPenaltyTicks > 0) match.away.redPenaltyTicks -= 1;

    drainAndRecover(match.home);
    drainAndRecover(match.away);

    if (match.home.id !== userTeamId) {
      aiManageTeam(match.home, match.away, match.homeScore, match.awayScore, match.half, match.tick, match.logs, clock);
    } else if (match.home.autoSub) {
      autoSubstituteTeam(match.home, match.logs, clock, true);
    }
    if (match.away.id !== userTeamId) {
      aiManageTeam(match.away, match.home, match.awayScore, match.homeScore, match.half, match.tick, match.logs, clock);
    } else if (match.away.autoSub) {
      autoSubstituteTeam(match.away, match.logs, clock, true);
    }

    const hStr = getTeamStrength(match.home, match.home.flyGK, match.away);
    const aStr = getTeamStrength(match.away, match.away.flyGK, match.home);

    // Define quem tem a posse neste lance (considerando estilo de jogo / posse)
    const hPossWeight = Math.max(20, hStr.atk + (hStr.tact ? hStr.tact.possMod : 0));
    const aPossWeight = Math.max(20, aStr.atk + (aStr.tact ? aStr.tact.possMod : 0));
    const homePossChance = hPossWeight / (hPossWeight + aPossWeight);
    const isHomeAtk = rand() < homePossChance;
    const atkTeam = isHomeAtk ? match.home : match.away;
    const defTeam = isHomeAtk ? match.away : match.home;
    const atkStr = isHomeAtk ? hStr : aStr;
    const defStr = isHomeAtk ? aStr : hStr;

    atkTeam.possessionTicks += 1;
    match.ballOwner = isHomeAtk ? "home" : "away";
    match.ballZone = isHomeAtk ? 0.65 + rand() * 0.25 : 0.35 - rand() * 0.25;

    // Simula circulação de passes da posse atual
    const passer = pick(atkStr.line);
    const pStatsPasser = MT ? MT.ensurePlayerMatchStats(passer) : null;
    const passCount = rand() < 0.5 ? 2 : 3;
    const passSuccessProb = Math.min(0.92, Math.max(0.58, 0.74 + ((passer.attrs.pas || 70) - 70) * 0.006 - (defStr.tact ? defStr.tact.pressMod * 0.007 : 0)));
    let tickTurnover = false;
    for (let pi = 0; pi < passCount; pi++) {
      atkTeam.passesAttempted = (atkTeam.passesAttempted || 0) + 1;
      if (rand() < passSuccessProb) {
        atkTeam.passesCompleted = (atkTeam.passesCompleted || 0) + 1;
        if (pStatsPasser) pStatsPasser.passesOk += 1;
      } else {
        tickTurnover = true;
        atkTeam.turnovers = (atkTeam.turnovers || 0) + 1;
        if (pStatsPasser) {
          pStatsPasser.passesErr += 1;
          pStatsPasser.turnovers += 1;
        }
        const interceptor = pick(defStr.line);
        defTeam.recoveries = (defTeam.recoveries || 0) + 1;
        defTeam.tackles = (defTeam.tackles || 0) + 1;
        if (MT) {
          const is = MT.ensurePlayerMatchStats(interceptor);
          is.recoveries += 1;
          is.tackles += 1;
          MT.computePlayerRating(interceptor);
        }
        match.lastAction = {
          type: "steal",
          side: isHomeAtk ? "away" : "home",
          actorId: interceptor.id,
          actorName: interceptor.name,
          tick: match.tick,
          banner: `DESARME! ${interceptor.name.split(" ")[0]}`
        };
        break;
      }
    }
    if (MT) MT.computePlayerRating(passer);

    // Se a pressão defensiva roubou a bola, chance de contra-ataque rápido!
    if (tickTurnover) {
      const counterChance = 0.22 + (defStr.tact ? Math.max(0, defStr.tact.counterMod) * 0.015 : 0) + (atkTeam.playStyle === "high_press" ? 0.10 : 0);
      if (rand() < counterChance) {
        const counterShooter = pick(defStr.line);
        defTeam.shots += 1;
        const cs = MT ? MT.ensurePlayerMatchStats(counterShooter) : null;
        if (cs) cs.shots += 1;
        const cGoalProb = Math.min(0.45, Math.max(0.10, 0.18 + (defStr.atk - atkStr.def) / 170 + (atkTeam.flyGK ? 0.18 : 0)));
        if (rand() < cGoalProb) {
          if (isHomeAtk) match.awayScore += 1;
          else match.homeScore += 1;
          counterShooter.goals = (counterShooter.goals || 0) + 1;
          if (cs) {
            cs.goals += 1;
            cs.shotsOnTarget += 1;
          }
          defTeam.shotsOnTarget = (defTeam.shotsOnTarget || 0) + 1;
          if (MT) MT.computePlayerRating(counterShooter);
          if (window.FM.Sound) window.FM.Sound.playGoal();
          match.ballOwner = isHomeAtk ? "away" : "home";
          match.ballZone = isHomeAtk ? 0.04 : 0.96;
          match.lastAction = {
            type: "goal",
            side: isHomeAtk ? "away" : "home",
            shooterId: counterShooter.id,
            shooterName: counterShooter.name,
            isCounter: true,
            tick: match.tick,
            banner: `GOOOOOOL! ${counterShooter.name.split(" ")[0]}`
          };
          match.logs.unshift({
            type: "goal",
            text: `${clock} — CONTRA-ATAQUE MORTAL! ${defTeam.short} rouba a bola na saída e ${counterShooter.name} manda pra rede!`
          });
        } else {
          atkTeam.saves += 1;
          defTeam.shotsOnTarget = (defTeam.shotsOnTarget || 0) + 1;
          if (cs) cs.shotsOnTarget += 1;
          if (MT && atkStr.gk) {
            MT.ensurePlayerMatchStats(atkStr.gk).saves += 1;
            MT.computePlayerRating(atkStr.gk);
          }
          match.lastAction = {
            type: "save",
            side: isHomeAtk ? "away" : "home",
            shooterId: counterShooter.id,
            shooterName: counterShooter.name,
            gkName: atkStr.gk ? atkStr.gk.name : "Goleiro",
            isCounter: true,
            tick: match.tick,
            banner: `QUE DEFESA! ${(atkStr.gk ? atkStr.gk.name : "Goleiro").split(" ")[0]}`
          };
          match.logs.unshift({
            type: "info",
            text: `${clock} — ${defTeam.short} recupera e puxa contra-ataque com ${counterShooter.name}, mas ${atkStr.gk.name} salva!`
          });
        }
        // Verifica fim de tempo/jogo abaixo
      } else {
        if (rand() < 0.25) {
          match.logs.unshift({
            type: "info",
            text: `${clock} — Pressão eficiente! ${defTeam.short} força o erro de passe do ${atkTeam.short} e retoma a posse.`
          });
        }
      }
    }

    const eventRoll = tickTurnover ? 0.99 : rand();

    // 1. Falta (chance maior se defesa está em pressão alta, agressiva ou cansada)
    const defAvgEnergy =
      defStr.line.reduce((s, p) => s + (p.energy || 100), 0) / Math.max(1, defStr.line.length);
    const fatigueFoulBonus = defAvgEnergy < 55 ? ((55 - defAvgEnergy) / 55) * 0.075 : 0;
    const tactFoulMod = defStr.tact ? defStr.tact.foulMod : 0;
    const foulChance = Math.max(0.05, 0.115 + tactFoulMod + fatigueFoulBonus);
    if (eventRoll < foulChance) {
      defTeam.fouls += 1;
      const fouler = pick(defStr.line);
      if (MT) {
        MT.ensurePlayerMatchStats(fouler).fouls += 1;
        MT.computePlayerRating(fouler);
      }

      if (defTeam.fouls >= 6) {
        // Se for o time do treinador (usuário) quem vai bater, pausa para escolher o cobrador (inclusive do banco!)
        if (userTeamId && atkTeam.id === userTeamId) {
          match.pendingFreeKick = {
            atkSide: isHomeAtk ? "home" : "away",
            defSide: isHomeAtk ? "away" : "home",
            clock
          };
          if (window.FM.Sound) window.FM.Sound.playWhistle();
          match.logs.unshift({
            type: "penalty",
            text: `${clock} — ${defTeam.fouls}ª FALTA de ${defTeam.short}! TIRO LIVRE DIRETO (10m) para ${atkTeam.name}! Escolha o cobrador.`
          });
          return;
        }

        // Caso contrário (IA batendo), escolhe o melhor finalizador do elenco (incluindo banco)
        const bestShooter = atkTeam.players
          .filter((p) => !p.suspended && !p.redCard)
          .sort((a, b) => b.attrs.fin - a.attrs.fin)[0] || pick(atkStr.line);
        executeDirectFreeKick(match, isHomeAtk ? "home" : "away", bestShooter.id, clock);
      } else {
        const warn = defTeam.fouls === 5 ? " (PENDURADO - 5 faltas!)" : "";
        let cardText = "";
        const cardRoll = rand();
        if (cardRoll < 0.22 && !fouler.redCard) {
          fouler.yellows = (fouler.yellows || 0) + 1;
          if (fouler.yellows >= 2) {
            fouler.redCard = true;
            defTeam.redPenaltyTicks = 4; // 2 minutos com 1 a menos
            cardText = ` 2º AMARELO -> VERMELHO para ${fouler.name}! ${defTeam.short} joga com 1 a menos por 2 min.`;
            match.lastAction = {
              type: "red",
              side: isHomeAtk ? "away" : "home",
              actorName: fouler.name,
              tick: match.tick,
              banner: `EXPULSO! ${fouler.name.split(" ")[0]}`
            };
          } else {
            cardText = ` Cartão Amarelo para ${fouler.name}.`;
            match.lastAction = {
              type: "yellow",
              side: isHomeAtk ? "away" : "home",
              actorName: fouler.name,
              tick: match.tick,
              banner: `CARTÃO AMARELO · ${fouler.name.split(" ")[0]}`
            };
          }
        } else if (cardRoll > 0.96 && !fouler.redCard) {
          fouler.redCard = true;
          defTeam.redPenaltyTicks = 4;
          cardText = ` CARTÃO VERMELHO direto para ${fouler.name}! ${defTeam.short} fica com 1 a menos por 2 min.`;
          match.lastAction = {
            type: "red",
            side: isHomeAtk ? "away" : "home",
            actorName: fouler.name,
            tick: match.tick,
            banner: `CARTÃO VERMELHO! ${fouler.name.split(" ")[0]}`
          };
        }
        match.logs.unshift({
          type: "foul",
          text: `${clock} — Falta de ${fouler.name} (${defTeam.short}). Total no tempo: ${defTeam.fouls}${warn}.${cardText}`
        });
      }
    } else if (eventRoll < foulChance + 0.42 + (atkStr.tact ? atkStr.tact.shotMod : 0)) {
      // 2. Finalização
      const shooter = pick(atkStr.line);
      const assister = atkStr.line.find((p) => p.id !== shooter.id) || null;
      atkTeam.shots += 1;
      const shStats = MT ? MT.ensurePlayerMatchStats(shooter) : null;
      if (shStats) shStats.shots += 1;

      // Se defesa usa goleiro-linha, chute de longe tem chance extra
      const emptyNetBonus = defTeam.flyGK ? 0.18 : 0;
      const diff = (atkStr.atk - defStr.def) / 180;
      const goalProb = Math.min(0.42, Math.max(0.06, 0.14 + diff + emptyNetBonus));

      if (rand() < goalProb) {
        if (isHomeAtk) match.homeScore += 1;
        else match.awayScore += 1;
        shooter.goals += 1;
        atkTeam.shotsOnTarget = (atkTeam.shotsOnTarget || 0) + 1;
        if (shStats) {
          shStats.goals += 1;
          shStats.shotsOnTarget += 1;
        }
        if (assister && MT) {
          MT.ensurePlayerMatchStats(assister).assists += 1;
          MT.computePlayerRating(assister);
        }
        if (MT) MT.computePlayerRating(shooter);
        if (defTeam.redPenaltyTicks > 0) {
          defTeam.redPenaltyTicks = 0; // Regra do futsal: gol sofrido encerra inferioridade numérica
        }
        if (window.FM.Sound) window.FM.Sound.playGoal();
        match.ballZone = isHomeAtk ? 0.97 : 0.03;
        match.lastAction = {
          type: "goal",
          side: isHomeAtk ? "home" : "away",
          shooterId: shooter.id,
          shooterName: shooter.name,
          assisterName: assister ? assister.name : "",
          tick: match.tick,
          banner: `GOOOOOOL! ${shooter.name.split(" ")[0]}`
        };
        const assistTxt = assister ? ` (assist. de ${assister.name})` : "";
        match.logs.unshift({
          type: "goal",
          text: `${clock} — GOOOL DO ${atkTeam.name.toUpperCase()}! ${shooter.name} finaliza com categoria no canto${assistTxt}!`
        });
      } else if (rand() < 0.65) {
        defTeam.saves += 1;
        atkTeam.shotsOnTarget = (atkTeam.shotsOnTarget || 0) + 1;
        if (shStats) shStats.shotsOnTarget += 1;
        if (rand() < 0.45) atkTeam.corners = (atkTeam.corners || 0) + 1;
        if (MT && defStr.gk) {
          MT.ensurePlayerMatchStats(defStr.gk).saves += 1;
          MT.computePlayerRating(defStr.gk);
        }
        if (MT) MT.computePlayerRating(shooter);
        if (window.FM.Sound && window.FM.Sound.playSave) window.FM.Sound.playSave();
        match.lastAction = {
          type: "save",
          side: isHomeAtk ? "home" : "away",
          shooterId: shooter.id,
          shooterName: shooter.name,
          gkName: defStr.gk ? defStr.gk.name : "Goleiro",
          tick: match.tick,
          banner: `QUE DEFESA! ${(defStr.gk ? defStr.gk.name : "Goleiro").split(" ")[0]}`
        };
        match.logs.unshift({
          type: "info",
          text: `${clock} — ${shooter.name} (${atkTeam.short}) solta a bomba, mas ${defStr.gk.name} espalma!`
        });
      } else {
        if (MT) MT.computePlayerRating(shooter);
        if (window.FM.Sound && window.FM.Sound.playPost) window.FM.Sound.playPost();
        match.lastAction = {
          type: "post",
          side: isHomeAtk ? "home" : "away",
          shooterId: shooter.id,
          shooterName: shooter.name,
          tick: match.tick,
          banner: `NA TRAVE! ${shooter.name.split(" ")[0]}`
        };
        match.logs.unshift({
          type: "info",
          text: `${clock} — Quase! ${shooter.name} (${atkTeam.short}) chapa tirando tinta da trave.`
        });
      }
    } else if (rand() < 0.25) {
      // 3. Lance de posse/drible ocasional para não poluir demais o log
      const mover = pick(atkStr.line);
      const exhaustedPlayer =
        userTeamId && (match.home.id === userTeamId ? hStr.line : aStr.line).find((p) => p.energy < 30);
      if (exhaustedPlayer && rand() < 0.35) {
        match.logs.unshift({
          type: "foul",
          text: `${clock} — ${exhaustedPlayer.name} está ESGOTADO (${Math.round(exhaustedPlayer.energy)}%)! Rendimento despencando — faça substituição!`
        });
      } else {
        match.logs.unshift({
          type: "info",
          text: `${clock} — ${atkTeam.short} trabalha a bola com ${mover.name} buscando espaço.`
        });
      }
    }

    // Fim do 1º tempo ou fim de jogo
    if (match.tick >= match.maxTicksPerHalf) {
      if (window.FM.Sound) window.FM.Sound.playWhistle();
      if (match.half === 1) {
        match.halftimePaused = true;
        match.logs.unshift({
          type: "info",
          text: `20:00 — Fim do 1º tempo! Placar: ${match.home.short} ${match.homeScore} x ${match.awayScore} ${match.away.short}.`
        });
      } else {
        match.finished = true;
        if (match.isKnockout && match.homeScore === match.awayScore) {
          resolvePenalties(match);
        } else {
          match.logs.unshift({
            type: "goal",
            text: `20:00 — FIM DE JOGO! ${match.home.name} ${match.homeScore} x ${match.awayScore} ${match.away.name}.`
          });
        }
      }
    }

    // Verifica se surgiu momento contextual para decisão do treinador
    if (!match.finished && !match.halftimePaused && !match.pendingFreeKick && MT && MT.maybeCreateCoachDecision) {
      MT.maybeCreateCoachDecision(match, userTeamId, getOnCourtPlayers);
    }
  }

  function applyCoachDecision(match, userTeamId, optionId) {
    const MT = window.FM.ManagerTactics;
    if (!MT || !MT.applyCoachDecision) return "";
    return MT.applyCoachDecision(match, userTeamId, optionId, autoSubstituteTeam, formatClock(match.half, match.tick));
  }

  function executeDirectFreeKick(match, atkSide, shooterId, clockLabel) {
    const isHomeAtk = atkSide === "home";
    const atkTeam = isHomeAtk ? match.home : match.away;
    const defTeam = isHomeAtk ? match.away : match.home;
    const onCourtIds = new Set(getOnCourtPlayers(atkTeam).map((p) => p.id));
    const defOnCourt = getOnCourtPlayers(defTeam);
    const defGk = defOnCourt[0] || defTeam.players[0];

    const shooter = atkTeam.players.find((p) => p.id === shooterId) || getOnCourtPlayers(atkTeam)[1] || atkTeam.players[0];
    const fromBench = !onCourtIds.has(shooter.id);
    const clock = clockLabel || formatClock(match.half, match.tick);

    const shooterFatigue =
      window.FM.Data && window.FM.Data.getFatiguePenalty
        ? 0.85 + 0.15 * window.FM.Data.getFatiguePenalty(shooter.energy).multiplier
        : 1.0;
    const goalProb = Math.min(0.76, Math.max(0.24, ((shooter.attrs.fin * shooterFatigue - defGk.attrs.gk) / 130) + 0.46));
    atkTeam.shots += 1;
    match.pendingFreeKick = null;

    const benchNote = fromBench ? " (entrou do banco p/ bater!)" : "";

    if (rand() < goalProb) {
      if (isHomeAtk) match.homeScore += 1;
      else match.awayScore += 1;
      shooter.goals += 1;
      if (defTeam.redPenaltyTicks > 0) defTeam.redPenaltyTicks = 0;
      if (window.FM.Sound) window.FM.Sound.playGoal();
      match.ballZone = isHomeAtk ? 0.97 : 0.03;
      match.lastAction = { type: "goal", side: atkSide, shooterName: shooter.name, tick: match.tick + 0.5 };
      match.logs.unshift({
        type: "penalty",
        text: `${clock} — TIRO LIVRE DIRETO (${defTeam.fouls}ª falta)! ${shooter.name}${benchNote} solta a bomba... GOOOL DO ${atkTeam.name.toUpperCase()}!`
      });
    } else {
      defTeam.saves += 1;
      match.lastAction = { type: "shot", side: atkSide, tick: match.tick + 0.5 };
      match.logs.unshift({
        type: "foul",
        text: `${clock} — TIRO LIVRE DIRETO (${defTeam.fouls}ª falta)! ${shooter.name}${benchNote} bate forte, mas ${defGk.name} faz uma defesaça!`
      });
    }
  }

  function resolvePenalties(match) {
    let hp = 0;
    let ap = 0;
    for (let i = 0; i < 5; i++) {
      if (rand() < 0.78) hp += 1;
      if (rand() < 0.78) ap += 1;
    }
    while (hp === ap) {
      const hHit = rand() < 0.78;
      const aHit = rand() < 0.78;
      if (hHit) hp += 1;
      if (aHit) ap += 1;
    }
    const winnerId = hp > ap ? match.home.id : match.away.id;
    const winnerName = hp > ap ? match.home.name : match.away.name;
    match.penalties = { home: hp, away: ap, winnerId };
    match.logs.unshift({
      type: "penalty",
      text: `PÊNALTIS! Após empate em ${match.homeScore}x${match.awayScore}, ${winnerName} vence nos pênaltis (${hp} x ${ap})!`
    });
  }

  function getSortedStandings(standings) {
    return Object.values(standings).sort((a, b) => {
      if (b.pts !== a.pts) return b.pts - a.pts;
      const gdA = a.gf - a.ga;
      const gdB = b.gf - b.ga;
      if (gdB !== gdA) return gdB - gdA;
      return b.gf - a.gf;
    });
  }

  function createPlayoffBracket(standings, baseDateStr, topCount) {
    const sorted = getSortedStandings(standings);
    const matchDate = addDays(baseDateStr || "2026-05-01", 5);
    if (topCount !== 4 && sorted.length >= 8) {
      return {
        stage: "Quartas de Final",
        date: matchDate,
        championId: null,
        matches: [
          { homeId: sorted[0].teamId, awayId: sorted[7].teamId, played: false, homeScore: 0, awayScore: 0, penalties: null, winnerId: null },
          { homeId: sorted[3].teamId, awayId: sorted[4].teamId, played: false, homeScore: 0, awayScore: 0, penalties: null, winnerId: null },
          { homeId: sorted[1].teamId, awayId: sorted[6].teamId, played: false, homeScore: 0, awayScore: 0, penalties: null, winnerId: null },
          { homeId: sorted[2].teamId, awayId: sorted[5].teamId, played: false, homeScore: 0, awayScore: 0, penalties: null, winnerId: null }
        ]
      };
    }
    return {
      stage: "Semifinal",
      date: matchDate,
      championId: null,
      matches: [
        { homeId: sorted[0].teamId, awayId: sorted[3].teamId, played: false, homeScore: 0, awayScore: 0, penalties: null, winnerId: null },
        { homeId: sorted[1].teamId, awayId: sorted[2].teamId, played: false, homeScore: 0, awayScore: 0, penalties: null, winnerId: null }
      ]
    };
  }

  function createCupBracket(teams, baseDateStr) {
    const shuffled = teams.slice().sort(() => rand() - 0.5);
    const n = shuffled.length >= 16 ? 16 : shuffled.length >= 8 ? 8 : 4;
    const pool = shuffled.slice(0, n);
    const matches = [];
    for (let i = 0; i < pool.length; i += 2) {
      matches.push({
        homeId: pool[i].id,
        awayId: pool[i + 1].id,
        played: false,
        homeScore: 0,
        awayScore: 0,
        penalties: null,
        winnerId: null
      });
    }
    const stage = n === 16 ? "Oitavas de Final" : n === 8 ? "Quartas de Final" : "Semifinal";
    return { stage, date: addDays(baseDateStr || "2026-03-01", 6), championId: null, matches, historyStages: [] };
  }

  function getCompetitionPrizes(division, leagueName, isNationalMode) {
    if (isNationalMode) {
      return { champion: 0, runnerUp: 0, semi: 0, matchWin: 0, matchDraw: 0, matchLoss: 0 };
    }
    const name = String(leagueName || "").toLowerCase();
    if (division === "lnf" || (name.includes("lnf") && !name.includes("silver"))) {
      return { champion: 2500000, runnerUp: 1100000, semi: 500000, matchWin: 45000, matchDraw: 25000, matchLoss: 14000 };
    }
    if (division === "silver" || name.includes("silver")) {
      return { champion: 1500000, runnerUp: 650000, semi: 300000, matchWin: 28000, matchDraw: 16000, matchLoss: 9000 };
    }
    if (name.includes("brasileiro") || name.includes("taça brasil") || name.includes("taca brasil")) {
      return { champion: 450000, runnerUp: 220000, semi: 100000, matchWin: 38000, matchDraw: 20000, matchLoss: 12000 };
    }
    return { champion: 400000, runnerUp: 180000, semi: 90000, matchWin: 35000, matchDraw: 18000, matchLoss: 10000 };
  }

  function createPreseasonBracket(userTeam, guestTeams, startDateStr) {
    if (!userTeam || !Array.isArray(guestTeams) || guestTeams.length < 7) return null;
    const pool = [userTeam, ...guestTeams.slice(0, 7)].sort(() => rand() - 0.5);
    const matches = [];
    for (let i = 0; i < 8; i += 2) {
      matches.push({
        homeId: pool[i].id,
        awayId: pool[i + 1].id,
        played: false,
        homeScore: 0,
        awayScore: 0,
        penalties: null,
        winnerId: null
      });
    }
    return {
      name: "Torneio de Pré-Temporada",
      stage: "Quartas de Final",
      date: addDays(startDateStr || "2026-03-01", 1), // 02/03
      championId: null,
      runnerUpId: null,
      matches,
      historyStages: [],
      guestTeams: guestTeams.slice(0, 7)
    };
  }

  function advancePreseasonStage(pre) {
    if (!pre || pre.championId) return pre;
    const winners = pre.matches.map((m) => m.winnerId).filter(Boolean);
    if (winners.length < pre.matches.length) return pre;
    const nextDate = addDays(pre.date || "2026-03-02", 2); // 02/03 -> 04/03 -> 06/03
    const prevHistory = Array.isArray(pre.historyStages) ? pre.historyStages.slice() : [];
    prevHistory.push({
      stage: pre.stage,
      date: pre.date,
      matches: pre.matches.map((m) => ({ ...m }))
    });

    if (pre.stage === "Quartas de Final") {
      return {
        ...pre,
        stage: "Semifinal",
        date: nextDate,
        historyStages: prevHistory,
        matches: [
          { homeId: winners[0], awayId: winners[1], played: false, homeScore: 0, awayScore: 0, penalties: null, winnerId: null },
          { homeId: winners[2], awayId: winners[3], played: false, homeScore: 0, awayScore: 0, penalties: null, winnerId: null }
        ]
      };
    }
    if (pre.stage === "Semifinal") {
      return {
        ...pre,
        stage: "Final",
        date: nextDate,
        historyStages: prevHistory,
        matches: [
          { homeId: winners[0], awayId: winners[1], played: false, homeScore: 0, awayScore: 0, penalties: null, winnerId: null }
        ]
      };
    }
    const finalFx = pre.matches[0];
    const runnerUpId = finalFx ? (finalFx.winnerId === finalFx.homeId ? finalFx.awayId : finalFx.homeId) : null;
    return {
      ...pre,
      historyStages: prevHistory,
      championId: winners[0],
      runnerUpId
    };
  }

  function findFreeCupDate(baseDateStr, occupiedDates) {
    let candidate = baseDateStr;
    const occ = occupiedDates instanceof Set ? occupiedDates : new Set(occupiedDates || []);
    for (let i = 0; i < 6; i++) {
      if (!occ.has(candidate)) return candidate;
      candidate = addDays(candidate, 1);
    }
    return candidate;
  }

  function createCopaLnfBracket(lnfTop8, silverTop8, baseDateStr, occupiedDates) {
    const lnf = (lnfTop8 || []).slice(0, 8);
    const sil = (silverTop8 || []).slice(0, 8);
    if (lnf.length < 8 || sil.length < 8) return null;

    // Cruzamento olímpico LNF x LNF Silver nas Oitavas de Final (1º LNF x 8º Silver, etc.)
    const pairings = [
      [lnf[0], sil[7]],
      [sil[3], lnf[4]],
      [lnf[1], sil[6]],
      [sil[2], lnf[5]],
      [lnf[2], sil[5]],
      [sil[1], lnf[6]],
      [lnf[3], sil[4]],
      [sil[0], lnf[7]]
    ];

    const matches = pairings.map(([home, away]) => ({
      homeId: home.id,
      awayId: away.id,
      played: false,
      homeScore: 0,
      awayScore: 0,
      penalties: null,
      winnerId: null
    }));

    const date = findFreeCupDate(addDays(baseDateStr || "2026-03-21", 2), occupiedDates);
    return {
      name: "Copa LNF",
      stage: "Oitavas de Final",
      date,
      championId: null,
      matches,
      historyStages: [],
      qualifiedLnf: lnf.map((t) => t.id),
      qualifiedSilver: sil.map((t) => t.id)
    };
  }

  function advanceCopaLnfStage(copa, occupiedDates) {
    if (!copa || copa.championId) return copa;
    const winners = copa.matches.map((m) => m.winnerId).filter(Boolean);
    if (winners.length < copa.matches.length) return copa;
    const nextDate = findFreeCupDate(addDays(copa.date || "2026-03-23", 7), occupiedDates);
    const prevHistory = Array.isArray(copa.historyStages) ? copa.historyStages.slice() : [];
    prevHistory.push({
      stage: copa.stage,
      date: copa.date,
      matches: copa.matches.map((m) => ({ ...m }))
    });

    const nextStageMap = {
      "Oitavas de Final": "Quartas de Final",
      "Quartas de Final": "Semifinal",
      Semifinal: "Final"
    };
    const nextStage = nextStageMap[copa.stage];
    if (!nextStage) {
      return { ...copa, historyStages: prevHistory, championId: winners[0] };
    }
    const matches = [];
    for (let i = 0; i < winners.length; i += 2) {
      matches.push({
        homeId: winners[i],
        awayId: winners[i + 1],
        played: false,
        homeScore: 0,
        awayScore: 0,
        penalties: null,
        winnerId: null
      });
    }
    return {
      ...copa,
      stage: nextStage,
      date: nextDate,
      championId: null,
      historyStages: prevHistory,
      matches
    };
  }

  function advancePlayoffStage(playoffs) {
    if (!playoffs || playoffs.championId) return playoffs;
    const winners = playoffs.matches.map((m) => m.winnerId).filter(Boolean);
    if (winners.length < playoffs.matches.length) return playoffs;
    const nextDate = addDays(playoffs.date || "2026-05-10", 5);
    const prevHistory = Array.isArray(playoffs.historyStages) ? playoffs.historyStages.slice() : [];
    prevHistory.push({
      stage: playoffs.stage,
      date: playoffs.date,
      matches: playoffs.matches.map((m) => ({ ...m }))
    });

    if (playoffs.stage === "Oitavas de Final") {
      return {
        stage: "Quartas de Final",
        date: nextDate,
        championId: null,
        historyStages: prevHistory,
        matches: [
          { homeId: winners[0], awayId: winners[1], played: false, homeScore: 0, awayScore: 0, penalties: null, winnerId: null },
          { homeId: winners[2], awayId: winners[3], played: false, homeScore: 0, awayScore: 0, penalties: null, winnerId: null },
          { homeId: winners[4], awayId: winners[5], played: false, homeScore: 0, awayScore: 0, penalties: null, winnerId: null },
          { homeId: winners[6], awayId: winners[7], played: false, homeScore: 0, awayScore: 0, penalties: null, winnerId: null }
        ]
      };
    }
    if (playoffs.stage === "Quartas de Final") {
      return {
        stage: "Semifinal",
        date: nextDate,
        championId: null,
        historyStages: prevHistory,
        matches: [
          { homeId: winners[0], awayId: winners[1], played: false, homeScore: 0, awayScore: 0, penalties: null, winnerId: null },
          { homeId: winners[2], awayId: winners[3], played: false, homeScore: 0, awayScore: 0, penalties: null, winnerId: null }
        ]
      };
    }
    if (playoffs.stage === "Semifinal") {
      return {
        stage: "Final",
        date: nextDate,
        championId: null,
        historyStages: prevHistory,
        matches: [
          { homeId: winners[0], awayId: winners[1], played: false, homeScore: 0, awayScore: 0, penalties: null, winnerId: null }
        ]
      };
    }
    return {
      ...playoffs,
      historyStages: prevHistory,
      championId: winners[0]
    };
  }

  function startSecondHalf(match) {
    if (match.half !== 1 || !match.halftimePaused) return;
    match.half = 2;
    match.tick = 0;
    match.halftimePaused = false;
    match.home.fouls = 0;
    match.away.fouls = 0;
    match.home.timeoutsLeft = 1;
    match.away.timeoutsLeft = 1;

    // Recupera fôlego no intervalo (com limite de fadiga acumulada)
    [match.home, match.away].forEach((t) => {
      const recBonus = t.trainingFocus === "rec" ? 18 : 13;
      t.players.forEach((p) => {
        const cap = Math.min(100, (p.matchMaxEnergy || 100) + 6);
        p.matchMaxEnergy = cap;
        p.energy = Math.min(cap, p.energy + recBonus);
      });
    });

    match.logs.unshift({
      type: "info",
      text: "2ºT 00:00 — Começa o 2º tempo! Faltas zeradas."
    });
  }

  function computePostMatchEnergy(mp) {
    const startE = typeof mp.startEnergy === "number" ? mp.startEnergy : 100;
    const ticks = mp.ticksPlayed || 0;
    if (ticks === 0) {
      return Math.min(100, Math.round(startE + 5));
    }
    const ageFactor =
      window.FM.Data && window.FM.Data.getAgeFatigueFactor
        ? window.FM.Data.getAgeFatigueFactor(mp.age)
        : 1.0;
    const exertion = (mp.pos === "GK" ? ticks * 0.24 : ticks * 0.84) * ageFactor;
    const byLoad = Math.max(18, Math.round(startE - exertion));
    const cap = typeof mp.matchMaxEnergy === "number" ? Math.round(mp.matchMaxEnergy) : byLoad;
    return Math.max(18, Math.min(100, Math.min(byLoad, cap)));
  }

  function quickSimulateMatch(homeTeam, awayTeam, isKnockout) {
    const m = createMatchState(homeTeam, awayTeam);
    m.isKnockout = Boolean(isKnockout);
    while (!m.finished) {
      if (m.halftimePaused) startSecondHalf(m);
      stepMatch(m, null);
    }
    // Sincroniza fadiga pós-jogo nos elencos simulados
    [
      [m.home, homeTeam],
      [m.away, awayTeam]
    ].forEach(([mTeam, realTeam]) => {
      if (!realTeam || !realTeam.players) return;
      realTeam.players.forEach((rp) => {
        const mp = mTeam.players.find((p) => p.id === rp.id);
        if (mp) rp.energy = computePostMatchEnergy(mp);
      });
    });
    const winnerId = m.penalties
      ? m.penalties.winnerId
      : m.homeScore > m.awayScore
      ? homeTeam.id
      : awayTeam.id;
    return {
      homeId: homeTeam.id,
      awayId: awayTeam.id,
      homeScore: m.homeScore,
      awayScore: m.awayScore,
      penalties: m.penalties || null,
      winnerId,
      goalScorers: [
        ...m.home.players.filter((p) => p.goals > 0).map((p) => ({ teamId: homeTeam.id, playerId: p.id, goals: p.goals })),
        ...m.away.players.filter((p) => p.goals > 0).map((p) => ({ teamId: awayTeam.id, playerId: p.id, goals: p.goals }))
      ]
    };
  }

  window.FM.Engine = {
    addDays,
    formatDateBR,
    generateTrainingCalendar,
    generateSchedule,
    createStandings,
    getSortedStandings,
    getCompetitionPrizes,
    createPreseasonBracket,
    advancePreseasonStage,
    createPlayoffBracket,
    createCupBracket,
    createCopaLnfBracket,
    advanceCopaLnfStage,
    advancePlayoffStage,
    getOnCourtPlayers,
    createMatchState,
    stepMatch,
    applyCoachDecision,
    executeDirectFreeKick,
    autoSubstituteTeam,
    startSecondHalf,
    computePostMatchEnergy,
    quickSimulateMatch,
    formatClock
  };
})();
