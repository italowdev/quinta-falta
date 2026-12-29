window.FM = window.FM || {};

(function () {
  const PLAY_STYLES = {
    possession: {
      id: "possession",
      label: "Posse de Bola",
      short: "Posse",
      atkMod: 2,
      defMod: 1,
      possMod: 9,
      counterMod: -3,
      pressMod: 0,
      foulMod: -0.015,
      drainMult: 1.04
    },
    direct: {
      id: "direct",
      label: "Jogo Direto",
      short: "Direto",
      atkMod: 4,
      defMod: -1,
      possMod: -5,
      counterMod: 4,
      pressMod: 1,
      foulMod: 0.005,
      drainMult: 1.02
    },
    counter: {
      id: "counter",
      label: "Contra-Ataque",
      short: "Contra-Atq",
      atkMod: 1,
      defMod: 4,
      possMod: -7,
      counterMod: 9,
      pressMod: -2,
      foulMod: -0.01,
      drainMult: 0.94
    },
    high_press: {
      id: "high_press",
      label: "Pressão Alta",
      short: "Pressão Alta",
      atkMod: 5,
      defMod: -4,
      possMod: 4,
      counterMod: -6,
      pressMod: 9,
      foulMod: 0.04,
      drainMult: 1.34
    },
    low_block: {
      id: "low_block",
      label: "Marcação Baixa",
      short: "Bloco Baixo",
      atkMod: -4,
      defMod: 6,
      possMod: -8,
      counterMod: 4,
      pressMod: -5,
      foulMod: -0.03,
      drainMult: 0.80
    }
  };

  const MARKING_TYPES = {
    zone: { id: "zone", label: "Por Zona", defMod: 2, pressMod: -1, foulMod: -0.015, drainMult: 0.96 },
    man: { id: "man", label: "Individual", defMod: 1, pressMod: 5, foulMod: 0.025, drainMult: 1.14 }
  };

  const INTENSITIES = {
    conservative: { id: "conservative", label: "Conservadora", atkMod: -2, defMod: 2, pressMod: -3, foulMod: -0.025, drainMult: 0.78 },
    balanced: { id: "balanced", label: "Equilibrada", atkMod: 0, defMod: 0, pressMod: 0, foulMod: 0, drainMult: 1.0 },
    aggressive: { id: "aggressive", label: "Agressiva", atkMod: 3, defMod: -1, pressMod: 5, foulMod: 0.035, drainMult: 1.26 }
  };

  const INSTRUCTIONS = {
    none: { id: "none", label: "Padrão da Equipe", atkMod: 0, defMod: 0, possMod: 0, shotMod: 0 },
    pivot_play: { id: "pivot_play", label: "Acionar o Pivô", atkMod: 3, defMod: 0, possMod: 2, shotMod: 0.03 },
    wing_overload: { id: "wing_overload", label: "Forçar as Alas", atkMod: 2, defMod: -1, possMod: 3, shotMod: 0.02 },
    shoot_on_sight: { id: "shoot_on_sight", label: "Chutar de Média Distância", atkMod: 1, defMod: 0, possMod: -2, shotMod: 0.07 },
    slow_tempo: { id: "slow_tempo", label: "Cadenciar o Ritmo", atkMod: -2, defMod: 3, possMod: 5, shotMod: -0.05 }
  };

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function ensureTeamTactics(team) {
    if (!team) return;
    if (!team.playStyle || !PLAY_STYLES[team.playStyle]) {
      team.playStyle =
        team.mentality === "high" ? "high_press" : team.mentality === "low" ? "low_block" : "possession";
    }
    if (!team.marking || !MARKING_TYPES[team.marking]) {
      team.marking = team.playStyle === "high_press" ? "man" : "zone";
    }
    if (!team.intensity || !INTENSITIES[team.intensity]) {
      team.intensity =
        team.mentality === "high" ? "aggressive" : team.mentality === "low" ? "conservative" : "balanced";
    }
    if (!team.instruction || !INSTRUCTIONS[team.instruction]) {
      team.instruction = "none";
    }
    if (typeof team.shotsOnTarget !== "number") team.shotsOnTarget = 0;
    if (typeof team.passesCompleted !== "number") team.passesCompleted = 0;
    if (typeof team.passesAttempted !== "number") team.passesAttempted = 0;
    if (typeof team.tackles !== "number") team.tackles = 0;
    if (typeof team.recoveries !== "number") team.recoveries = 0;
    if (typeof team.turnovers !== "number") team.turnovers = 0;
    if (typeof team.corners !== "number") team.corners = 0;
  }

  function ensurePlayerMatchStats(p) {
    if (!p.mStats) {
      p.mStats = {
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
      };
    }
    if (typeof p.matchRating !== "number") p.matchRating = 6.3;
    return p.mStats;
  }

  function computePlayerRating(p) {
    const s = ensurePlayerMatchStats(p);
    let r = 6.3;
    if (p.pos === "GK") {
      r += s.saves * 0.42 + s.passesOk * 0.06 - s.turnovers * 0.35 - s.fouls * 0.25;
    } else if (p.pos === "FIXO") {
      r += s.tackles * 0.34 + s.recoveries * 0.22 + s.passesOk * 0.07 + s.goals * 0.85 + s.assists * 0.65 - s.turnovers * 0.28 - s.fouls * 0.22;
    } else if (p.pos === "PIVO") {
      r += s.goals * 0.95 + s.assists * 0.65 + s.shotsOnTarget * 0.22 + s.passesOk * 0.05 + s.recoveries * 0.14 - s.turnovers * 0.22 - s.fouls * 0.18;
    } else {
      // ALA
      r += s.goals * 0.88 + s.assists * 0.7 + s.tackles * 0.24 + s.recoveries * 0.18 + s.passesOk * 0.06 + s.shotsOnTarget * 0.15 - s.turnovers * 0.25 - s.fouls * 0.2;
    }
    if (p.redCard) r -= 1.4;
    else if (p.yellows > 0) r -= 0.2;
    p.matchRating = clamp(Number(r.toFixed(1)), 3.5, 10.0);
    return p.matchRating;
  }

  function calcTeamChemistry(team, onCourt) {
    // Entrosamento baseado em jogadores na posição natural e energia coletiva
    const list = onCourt || [];
    if (list.length === 0) return 0;
    const expected = ["GK", "FIXO", "ALA", "ALA", "PIVO"];
    let naturalCount = 0;
    list.forEach((p, idx) => {
      if (p.pos === expected[idx]) naturalCount += 1;
    });
    return (naturalCount - 3) * 1.4; // -4.2 .. +2.8
  }

  function getTacticalProfile(team, oppTeam, onCourt) {
    ensureTeamTactics(team);
    if (oppTeam) ensureTeamTactics(oppTeam);

    const style = PLAY_STYLES[team.playStyle] || PLAY_STYLES.possession;
    const mark = MARKING_TYPES[team.marking] || MARKING_TYPES.zone;
    const inten = INTENSITIES[team.intensity] || INTENSITIES.balanced;
    const instr = INSTRUCTIONS[team.instruction] || INSTRUCTIONS.none;
    const chem = calcTeamChemistry(team, onCourt);

    // Matchup tático real (vantagens e desvantagens)
    let matchupAtk = 0;
    let matchupDef = 0;
    if (oppTeam) {
      // Contra-ataque e Jogo Direto punem Pressão Alta rival
      if ((team.playStyle === "counter" || team.playStyle === "direct") && oppTeam.playStyle === "high_press") {
        matchupAtk += 4.5;
      }
      // Posse de bola + 4-0 desorganiza Marcação Baixa
      if (team.playStyle === "possession" && oppTeam.playStyle === "low_block") {
        matchupAtk += team.formation === "4-0" ? 4.0 : 2.5;
      }
      // Marcação individual dificulta Posse de Bola
      if (team.marking === "man" && oppTeam.playStyle === "possession") {
        matchupDef += 3.0;
      }
      // Pressão alta sufoca Jogo Direto se rival estiver em 2-2
      if (team.playStyle === "high_press" && oppTeam.playStyle === "low_block") {
        matchupAtk += 2.0;
      }
    }

    return {
      style,
      mark,
      inten,
      instr,
      chem,
      atkMod: style.atkMod + inten.atkMod + instr.atkMod + chem * 0.6 + matchupAtk,
      defMod: style.defMod + mark.defMod + inten.defMod + instr.defMod + chem * 0.6 + matchupDef,
      possMod: style.possMod + instr.possMod + chem * 0.5,
      pressMod: style.pressMod + mark.pressMod + inten.pressMod,
      counterMod: style.counterMod,
      foulMod: style.foulMod + mark.foulMod + inten.foulMod,
      shotMod: instr.shotMod,
      drainMult: clamp(style.drainMult * mark.drainMult * inten.drainMult, 0.65, 1.85)
    };
  }

  function pickInitialAiTactics(team) {
    ensureTeamTactics(team);
    const players = team.players || [];
    if (players.length === 0) return;
    const avgPas = players.reduce((s, p) => s + ((p.attrs && p.attrs.pas) || 70), 0) / players.length;
    const avgDri = players.reduce((s, p) => s + ((p.attrs && p.attrs.dri) || 70), 0) / players.length;
    const avgMar = players.reduce((s, p) => s + ((p.attrs && p.attrs.mar) || 70), 0) / players.length;

    if (avgPas >= avgMar + 3) {
      team.playStyle = "possession";
      team.formation = "4-0";
    } else if (avgDri >= avgPas + 2) {
      team.playStyle = "counter";
      team.formation = "2-2";
    } else if (avgMar >= avgPas + 3) {
      team.playStyle = "high_press";
      team.marking = "man";
      team.formation = "3-1";
    } else {
      team.playStyle = "direct";
      team.formation = "3-1";
    }
    team.intensity = "balanced";
    team.instruction = "none";
  }

  function adaptAiTactics(team, oppTeam, myScore, oppScore, half, tick, logs, clock) {
    ensureTeamTactics(team);
    const prevStyle = team.playStyle;
    const prevFly = team.flyGK;
    const diff = myScore - oppScore;

    // Goleiro-linha nos últimos 4 minutos se estiver perdendo
    if (half === 2 && tick >= 32 && diff < 0) {
      team.flyGK = true;
      team.playStyle = "high_press";
      team.intensity = "aggressive";
      team.mentality = "high";
      team.formation = "4-0";
    } else if (diff >= 0 && team.flyGK) {
      team.flyGK = false;
    }

    // Adaptações táticas inteligentes a cada ~6 ticks
    if (tick % 6 === 0 && !team.flyGK) {
      const totalPoss = (team.possessionTicks || 0) + (oppTeam.possessionTicks || 0);
      const myPossPct = totalPoss > 4 ? (team.possessionTicks / totalPoss) * 100 : 50;

      if (half === 2 && tick >= 24 && diff < 0) {
        team.playStyle = "high_press";
        team.marking = "man";
        team.intensity = "aggressive";
        team.mentality = "high";
        team.instruction = "shoot_on_sight";
      } else if (half === 2 && tick >= 26 && diff >= 1) {
        team.playStyle = diff >= 2 ? "low_block" : "counter";
        team.marking = "zone";
        team.intensity = "conservative";
        team.mentality = "low";
        team.instruction = "slow_tempo";
      } else if (myPossPct < 41 && diff <= 0) {
        team.playStyle = "high_press";
        team.marking = "man";
        team.intensity = "balanced";
        team.mentality = "high";
      } else if (team.fouls >= 5) {
        team.intensity = "conservative";
        team.marking = "zone";
        if (team.playStyle === "high_press") team.playStyle = "counter";
      }
    }

    if (Array.isArray(logs) && clock) {
      if (!prevFly && team.flyGK) {
        logs.unshift({
          type: "foul",
          text: `${clock} — Tática rival: ${team.short} ativa GOLEIRO-LINHA e vai para o tudo ou nada!`
        });
      } else if (prevStyle !== team.playStyle) {
        const stLabel = (PLAY_STYLES[team.playStyle] || {}).label || team.playStyle;
        logs.unshift({
          type: "info",
          text: `${clock} — Técnico do ${team.short} muda a tática para ${stLabel} (${team.formation}).`
        });
      }
    }
  }

  window.FM.ManagerTactics = {
    PLAY_STYLES,
    MARKING_TYPES,
    INTENSITIES,
    INSTRUCTIONS,
    ensureTeamTactics,
    ensurePlayerMatchStats,
    computePlayerRating,
    getTacticalProfile,
    pickInitialAiTactics,
    adaptAiTactics
  };
})();
