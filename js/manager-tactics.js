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

  const WATCH_MODES = {
    rapida: { id: "rapida", label: "Rápida", speed: 4, maxDecisions: 0, desc: "Simulação ágil com resumo completo" },
    normal: { id: "normal", label: "Normal", speed: 2, maxDecisions: 2, desc: "Ritmo equilibrado com momentos-chave" },
    detalhada: { id: "detalhada", label: "Detalhada", speed: 1, maxDecisions: 4, desc: "Controle total, tática e mais intervenções" }
  };

  function getWatchMode(modeId) {
    return WATCH_MODES[modeId] || WATCH_MODES.normal;
  }

  function maybeCreateCoachDecision(match, userTeamId, getOnCourtPlayers) {
    if (!match || !userTeamId || match.finished || match.halftimePaused || match.pendingFreeKick || match.pendingCoachDecision) {
      return null;
    }
    const mode = getWatchMode(match.watchMode || "normal");
    if (mode.maxDecisions <= 0) return null;
    if ((match.coachDecisionsCount || 0) >= mode.maxDecisions) return null;
    const totalTick = (match.half - 1) * match.maxTicksPerHalf + match.tick;
    if (totalTick < 8 || totalTick - (match.lastDecisionTotalTick || -20) < 12) return null;

    const isHome = match.home.id === userTeamId;
    const myTeam = isHome ? match.home : match.away;
    const oppTeam = isHome ? match.away : match.home;
    const myScore = isHome ? match.homeScore : match.awayScore;
    const oppScore = isHome ? match.awayScore : match.homeScore;
    const diff = myScore - oppScore;
    const used = match.usedDecisionKinds || (match.usedDecisionKinds = {});

    const onCourt = getOnCourtPlayers(myTeam);
    const exhausted = onCourt.find((p) => p.pos !== "GK" && p.energy < 34);
    const yellowed = onCourt.find((p) => p.pos !== "GK" && p.yellows === 1 && !p.redCard);
    const totalPoss = (myTeam.possessionTicks || 0) + (oppTeam.possessionTicks || 0);
    const myPossPct = totalPoss >= 10 ? Math.round((myTeam.possessionTicks / totalPoss) * 100) : 50;

    let decision = null;

    // 1. Perdendo por 1 gol no 2º tempo
    if (match.half === 2 && match.tick >= 20 && diff === -1 && !used.trailing_late) {
      used.trailing_late = true;
      decision = {
        kind: "trailing_late",
        kicker: "DECISÃO DO TREINADOR · PLACAR ADVERSO",
        title: `Perdendo por 1 gol (${myScore} x ${oppScore}) na reta final!`,
        desc: `O tempo está correndo contra o ${myTeam.short}. Como você orienta a equipe agora?`,
        options: [
          { id: "press_high", label: "Aumentar a pressão (Pressão Alta + Agressiva)", effect: "Mais roubadas no ataque, maior desgaste" },
          { id: "go_offensive", label: "Postura ofensiva (4-0 + Chutar de média distância)", effect: "Mais volume de finalizações" },
          { id: "activate_flygk", label: "Ativar Goleiro-Linha (5x4)", effect: "Ataque muito forte, gol vulnerável" },
          { id: "keep_plan", label: "Manter o plano atual com calma", effect: "Sem desgaste extra" }
        ]
      };
    }
    // 2. Vencendo na reta final
    else if (match.half === 2 && match.tick >= 24 && diff >= 1 && !used.protect_lead) {
      used.protect_lead = true;
      decision = {
        kind: "protect_lead",
        kicker: "DECISÃO DO TREINADOR · GESTÃO DE VANTAGEM",
        title: `Seu time vence (${myScore} x ${oppScore}) nos minutos finais!`,
        desc: `${oppTeam.short} começa a se lançar ao ataque. Qual será sua postura?`,
        options: [
          { id: "slow_down", label: "Diminuir o ritmo (Cadenciar + Conservadora)", effect: "Valoriza a posse e evita faltas" },
          { id: "park_bus", label: "Reforçar a defesa (Bloco Baixo + 2-2 + Zona)", effect: "Fecha espaços no meio" },
          { id: "keep_press", label: "Manter pressão para matar no contra-ataque", effect: "Risco médio, chance de ampliar" },
          { id: "sub_tired", label: "Administrar desgaste (Rodízio automático já)", effect: "Coloca pernas frescas em quadra" }
        ]
      };
    }
    // 3. Jogador em quadra esgotado
    else if (exhausted && !used.exhausted_player) {
      used.exhausted_player = true;
      decision = {
        kind: "exhausted_player",
        kicker: "ALERTA FÍSICO · DESGASTE ELEVADO",
        title: `${exhausted.name} está esgotado (${Math.round(exhausted.energy)}%)!`,
        desc: `O rendimento do atleta caiu e o risco de cometer falta ou erro de passe aumentou.`,
        targetPlayerId: exhausted.id,
        options: [
          { id: "sub_tired", label: "Substituir imediatamente pelo banco", effect: "Recupera intensidade da equipe" },
          { id: "lower_intensity", label: "Reduzir intensidade do time (Conservadora)", effect: "Economiza fôlego coletivo" },
          { id: "keep_plan", label: "Manter em quadra por necessidade tática", effect: "Risco de erro e fadiga" }
        ]
      };
    }
    // 4. Adversário dominando a posse
    else if (myPossPct <= 39 && totalPoss >= 12 && !used.opp_dominating) {
      used.opp_dominating = true;
      decision = {
        kind: "opp_dominating",
        kicker: "LEITURA TÁTICA · RIVAL DOMINANDO A POSSE",
        title: `${oppTeam.short} domina a posse (${100 - myPossPct}% x ${myPossPct}%)!`,
        desc: `Sua equipe está correndo atrás da bola. Como ajustar o comportamento tático?`,
        options: [
          { id: "press_high", label: "Subir marcação (Pressão Alta + Individual)", effect: "Força erros na saída rival" },
          { id: "counter_trap", label: "Fechar espaços e apostar no Contra-Ataque (2-2)", effect: "Protege a área e sai em velocidade" },
          { id: "switch_40", label: "Mudar para 4-0 e Posse de Bola", effect: "Aumenta linhas de passe" },
          { id: "keep_plan", label: "Manter estratégia atual", effect: "Sem alterações" }
        ]
      };
    }
    // 5. Jogador pendurado com cartão amarelo
    else if (yellowed && myTeam.fouls >= 3 && !used.yellow_risk) {
      used.yellow_risk = true;
      decision = {
        kind: "yellow_risk",
        kicker: "GESTÃO DISCIPLINAR · RISCO DE EXPULSÃO",
        title: `${yellowed.name} tem cartão amarelo e o jogo está pegado!`,
        desc: `Seu time já soma ${myTeam.fouls} falta(s) neste tempo. Uma nova entrada pode gerar expulsão.`,
        targetPlayerId: yellowed.id,
        options: [
          { id: "sub_tired", label: "Preservar atleta (fazer rodízio no banco)", effect: "Evita risco de 2º amarelo" },
          { id: "lower_intensity", label: "Mudar para Marcação por Zona + Conservadora", effect: "Reduz chance de faltas" },
          { id: "keep_plan", label: "Manter em quadra com atenção", effect: "Mantém força tática atual" }
        ]
      };
    }

    if (decision) {
      match.pendingCoachDecision = decision;
      match.coachDecisionsCount = (match.coachDecisionsCount || 0) + 1;
      match.lastDecisionTotalTick = totalTick;
    }
    return decision;
  }

  function applyCoachDecision(match, userTeamId, optionId, autoSubFn, clock) {
    if (!match || !match.pendingCoachDecision) return "";
    const isHome = match.home.id === userTeamId;
    const team = isHome ? match.home : match.away;
    let note = "Plano tático mantido.";

    if (optionId === "press_high") {
      team.playStyle = "high_press";
      team.marking = "man";
      team.intensity = "aggressive";
      team.mentality = "high";
      note = "Pressão Alta + Marcação Individual + Intensidade Agressiva ativadas!";
    } else if (optionId === "go_offensive") {
      team.formation = "4-0";
      team.playStyle = "direct";
      team.instruction = "shoot_on_sight";
      team.intensity = "aggressive";
      note = "Formação 4-0 + Jogo Direto + Chutar de Média Distância!";
    } else if (optionId === "activate_flygk") {
      team.flyGK = true;
      team.formation = "4-0";
      team.playStyle = "possession";
      note = "Goleiro-Linha ativado (5x4)!";
    } else if (optionId === "slow_down") {
      team.intensity = "conservative";
      team.instruction = "slow_tempo";
      team.playStyle = "possession";
      note = "Ritmo cadenciado e intensidade conservadora para administrar o placar!";
    } else if (optionId === "park_bus") {
      team.formation = "2-2";
      team.playStyle = "low_block";
      team.marking = "zone";
      team.intensity = "conservative";
      team.mentality = "low";
      note = "Bloco Baixo + 2-2 + Marcação por Zona para fechar a casinha!";
    } else if (optionId === "counter_trap") {
      team.formation = "2-2";
      team.playStyle = "counter";
      team.marking = "zone";
      note = "Espaços fechados para explorar o Contra-Ataque no 2-2!";
    } else if (optionId === "switch_40") {
      team.formation = "4-0";
      team.playStyle = "possession";
      note = "Formação 4-0 com foco em Posse de Bola ativada!";
    } else if (optionId === "lower_intensity") {
      team.intensity = "conservative";
      team.marking = "zone";
      team.mentality = "low";
      note = "Intensidade reduzida (Conservadora) e Marcação por Zona!";
    } else if (optionId === "sub_tired") {
      const swaps = typeof autoSubFn === "function" ? autoSubFn(team, match.logs, clock, false) : [];
      note = swaps.length > 0 ? `${swaps.length} substituição(ões) realizada(s) para renovar o fôlego!` : "Banco avaliado — sem troca mais descansada disponível.";
    } else if (optionId === "keep_press") {
      team.playStyle = "counter";
      team.intensity = "balanced";
      note = "Postura equilibrada mantendo agressividade na transição!";
    }

    match.pendingCoachDecision = null;
    match.logs.unshift({
      type: "info",
      text: `${clock} — Decisão do Técnico (${team.short}): ${note}`
    });
    return note;
  }

  function generatePostMatchAnalysis(match, userTeamId) {
    if (!match) return null;
    const isHome = match.home.id === userTeamId;
    const my = isHome ? match.home : match.away;
    const opp = isHome ? match.away : match.home;
    const myScore = isHome ? match.homeScore : match.awayScore;
    const oppScore = isHome ? match.awayScore : match.homeScore;

    const totalPoss = Math.max(1, (my.possessionTicks || 0) + (opp.possessionTicks || 0));
    const myPoss = Math.round(((my.possessionTicks || 0) / totalPoss) * 100);
    const passPct = my.passesAttempted ? Math.round((my.passesCompleted / my.passesAttempted) * 100) : 0;
    const offEff = my.shots ? Math.round((myScore / my.shots) * 100) : 0;
    const defEff = opp.shots ? Math.round(((opp.shots - oppScore) / opp.shots) * 100) : 100;

    const insights = [];
    if ((my.turnovers || 0) >= 16 && oppScore >= myScore) {
      insights.push(`Seu time teve dificuldade para sair da pressão adversária, acumulou ${my.turnovers} perdas de bola e cedeu contra-ataques.`);
    } else if ((my.recoveries || 0) >= (opp.recoveries || 0) + 4) {
      insights.push(`Excelente organização defensiva: ${my.recoveries} recuperações/desarmes que quebraram o ritmo do ${opp.short}.`);
    }

    if (myPoss >= 56) {
      insights.push(`Domínio da posse de bola (${myPoss}%) com ${passPct}% de acerto nos passes.`);
    } else if (myPoss <= 43 && myScore > oppScore) {
      insights.push(`Vitória cirúrgica mesmo com menos posse (${myPoss}%): transições rápidas e eficiência ofensiva de ${offEff}%.`);
    } else if (myPoss <= 43) {
      insights.push(`O ${opp.short} controlou a quadra (${100 - myPoss}% de posse), dificultando a criação do seu time.`);
    }

    if (my.shots >= opp.shots + 4 && myScore <= oppScore) {
      insights.push(`Seu time criou mais chances (${my.shots} finalizações), mas pecou na pontaria ou parou no goleiro rival (${opp.saves} defesas).`);
    } else if (offEff >= 28 && myScore > oppScore) {
      insights.push(`Alta letalidade no ataque: ${myScore} gol(s) em ${my.shots} finalizações (${offEff}% de conversão).`);
    }

    const avgEndEnergy = Math.round(my.players.reduce((s, p) => s + (p.energy || 0), 0) / Math.max(1, my.players.length));
    if (avgEndEnergy < 50) {
      insights.push(`Elenco terminou muito desgastado (média ${avgEndEnergy}%). Mais rodízio ou intensidade moderada ajudaria na reta final.`);
    }

    const bestPlayer = my.players
      .slice()
      .filter((p) => (p.ticksPlayed || 0) > 0)
      .sort((a, b) => (b.matchRating || 6) - (a.matchRating || 6))[0] || my.players[0];

    const verdict =
      myScore > oppScore
        ? "Vitória merecida da prancheta!"
        : myScore === oppScore
        ? "Equilíbrio total em quadra!"
        : "Lições táticas para ajustar no próximo jogo.";

    return {
      verdict,
      myPoss,
      passPct,
      offEff,
      defEff,
      insights: insights.slice(0, 3),
      bestPlayer: bestPlayer
        ? { name: bestPlayer.name, pos: bestPlayer.pos, rating: bestPlayer.matchRating || 6.5, goals: (bestPlayer.mStats && bestPlayer.mStats.goals) || 0, saves: (bestPlayer.mStats && bestPlayer.mStats.saves) || 0 }
        : null
    };
  }

  window.FM.ManagerTactics = {
    PLAY_STYLES,
    MARKING_TYPES,
    INTENSITIES,
    INSTRUCTIONS,
    WATCH_MODES,
    getWatchMode,
    ensureTeamTactics,
    ensurePlayerMatchStats,
    computePlayerRating,
    getTacticalProfile,
    pickInitialAiTactics,
    adaptAiTactics,
    maybeCreateCoachDecision,
    applyCoachDecision,
    generatePostMatchAnalysis
  };
})();
