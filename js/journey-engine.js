window.FM = window.FM || {};

(function () {
  function JD() {
    return window.FM.JourneyData;
  }

  function addDays(dateStr, days) {
    return window.FM.Engine ? window.FM.Engine.addDays(dateStr, days) : dateStr;
  }

  function formatDateBR(dateStr) {
    return window.FM.Engine ? window.FM.Engine.formatDateBR(dateStr) : dateStr;
  }

  function formatMoney(v) {
    return window.FM.Data ? window.FM.Data.formatMoney(v) : `R$ ${Math.round(v)}`;
  }

  function addNews(state, category, title, body) {
    if (!Array.isArray(state.news)) state.news = [];
    state.news.unshift({
      id: `jn_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
      date: state.currentDate,
      category,
      title,
      body
    });
    if (state.news.length > 45) state.news.length = 45;
  }

  function recordFinance(state, type, label, amount) {
    state.finances.balance = Math.round(state.finances.balance + amount);
    state.finances.history.unshift({
      date: state.currentDate,
      type,
      label,
      amount: Math.round(amount)
    });
    if (state.finances.history.length > 50) state.finances.history.length = 50;
  }

  function buildClubSeasonFixtures(club, startDate) {
    const pool = JD().getBrazilianClubsPool().filter((c) => c.id !== club.id);
    const sameTier = pool.filter((c) => c.tier === club.tier);
    const source = sameTier.length >= 6 ? sameTier : pool;
    const shuffled = source.slice().sort(() => Math.random() - 0.5);
    const fixtures = [];
    let d = addDays(startDate, 5);
    const total = Math.min(12, Math.max(8, shuffled.length));
    for (let i = 0; i < total; i++) {
      const opp = shuffled[i % shuffled.length];
      fixtures.push({
        id: `jfix_${startDate}_${i + 1}`,
        round: i + 1,
        date: d,
        opponentId: opp.id,
        opponentName: opp.name,
        opponentShort: opp.short,
        opponentLogo: opp.logo,
        opponentColor: opp.color,
        opponentOvr: opp.avgOvr,
        isHome: i % 2 === 0,
        played: false,
        myScore: 0,
        oppScore: 0,
        rating: null,
        goals: 0,
        assists: 0
      });
      d = addDays(d, i % 2 === 0 ? 5 : 4);
    }
    return fixtures;
  }

  function computeExtraExposureRisk(state, tierObj, hasStream) {
    const cType = state.contract.type;
    if (cType === "amador" || state.contract.extraPermission) {
      return { pct: 0, label: "Autorizado", cls: "low" };
    }
    const base = tierObj.baseRisk + (hasStream ? 12 : 0);
    const proFactor = Math.round((state.reputation.pro || 0) * 0.25);
    const histFactor = (state.disciplinary.infractions || 0) * 8;
    const semiDiscount = cType === "semipro" ? -14 : 0;
    const pct = JD().clamp(base + proFactor + histFactor + semiDiscount, 6, 92);
    let label = "Baixo";
    let cls = "low";
    if (pct >= 70) { label = "Muito Alto"; cls = "very-high"; }
    else if (pct >= 48) { label = "Alto"; cls = "high"; }
    else if (pct >= 26) { label = "Moderado"; cls = "mod"; }
    return { pct, label, cls };
  }

  function generateExtrasInvites(state) {
    const D = JD();
    const vRep = state.reputation.varzea || 0;
    const availableTiers = D.EXTRA_TIERS.filter((t) => vRep >= t.minVarzea - 6);
    const count = 3;
    const invites = [];
    const cities = [state.athlete.city, "Quadra Central", "Ginásio Municipal", "Arena do Bairro", "Parque Esportivo"];
    for (let i = 0; i < count; i++) {
      const tier = availableTiers[D.randInt(0, availableTiers.length - 1)] || D.EXTRA_TIERS[0];
      const repMult = 1 + (vRep / 120) * 0.45 + ((state.athlete.ovr - 58) / 80) * 0.35;
      const rawFee = D.randInt(tier.minFee, tier.maxFee) * repMult;
      const fee = Math.round(rawFee / 50) * 50;
      const hasStream = tier.id === "regional" || tier.id === "especial" || tier.id === "elite_varzea" || Math.random() < 0.25;
      const risk = computeExtraExposureRisk(state, tier, hasStream);
      invites.push({
        id: `ext_${Date.now()}_${i}_${D.randInt(10, 99)}`,
        tierId: tier.id,
        title: `${tier.label} — ${cities[D.randInt(0, cities.length - 1)]}`,
        tierLabel: tier.label,
        desc: tier.desc,
        fee,
        energyCost: tier.energyCost,
        varzeaGain: tier.varzeaGain,
        hasStream,
        risk,
        expiresOn: addDays(state.currentDate, 6)
      });
    }
    state.extrasInvites = invites;
  }

  function createNewJourney(form) {
    const D = JD();
    const athlete = D.createInitialAthlete(form);
    const club = D.pickStarterClub(athlete.state);
    const startDate = "2026-03-01";
    const isSemi = club.tier >= 2;
    const startSalary = club.tier === 1 ? 450 : club.tier === 2 ? 1200 : 2800;

    const state = {
      version: 1,
      season: 2026,
      currentDate: startDate,
      lastFinanceMonth: "2026-03",
      athlete,
      club,
      contract: {
        type: club.tier === 1 ? "amador" : isSemi ? "semipro" : "profissional",
        salary: startSalary,
        monthsLeft: 10,
        buyout: startSalary * 10,
        extrasRule: club.tier === 1 ? "livre" : isSemi ? "restrito" : "proibido",
        extraPermission: false,
        isLoan: false,
        renewalNegotiatedSeason: null
      },
      agent: { ...D.AGENTS_CATALOG[0] },
      reputation: {
        pro: club.tier === 1 ? 10 : 18,
        varzea: 20
      },
      disciplinary: {
        infractions: 0,
        warnings: 0,
        history: []
      },
      finances: {
        balance: 650,
        ownedItems: ["house_1"],
        activeHousing: "house_1",
        activeCar: null,
        sponsors: [],
        history: [
          { date: startDate, type: "inicio", label: "Economias iniciais", amount: 650 }
        ]
      },
      stats: {
        seasonMatches: 0,
        seasonGoals: 0,
        seasonAssists: 0,
        seasonRatingSum: 0,
        careerMatches: 0,
        careerGoals: 0,
        careerAssists: 0,
        careerTackles: 0,
        careerSaves: 0,
        extrasPlayed: 0,
        extrasGoals: 0,
        extrasEarned: 0,
        selecaoCaps: 0,
        selecaoGoals: 0,
        titles: 0
      },
      goals: [
        { id: "g1", text: "Ganhar vaga de titular no clube", done: false },
        { id: "g2", text: "Atingir 68+ de Avaliação Geral (OVR)", done: false },
        { id: "g3", text: "Marcar 8 gols ou assistências na temporada", done: false },
        { id: "g4", text: "Chegar a um clube da LNF Silver ou LNF", done: false }
      ],
      fixtures: buildClubSeasonFixtures(club, startDate),
      transferOffers: [],
      transferWindowOpen: false,
      windowOffersSeason: null,
      streak: 0,
      extrasInvites: [],
      pendingEvent: null,
      selecaoCallup: null,
      liveMatch: null,
      lastMatchReport: null,
      trainedToday: false,
      preMatchTrained: false,
      news: [],
      careerLog: [
        { date: startDate, text: `Iniciou a carreira no ${club.name} (${club.compName}) aos ${athlete.age} anos.` }
      ]
    };

    addNews(
      state,
      "CARREIRA",
      `Jovem promessa ${athlete.nickname} (${athlete.age}) inicia trajetória no ${club.name}!`,
      `Natural de ${athlete.city} (${athlete.state}), o ${athlete.pos} assinou vínculo ${state.contract.type} e já recebe convites para jogos extras na várzea.`
    );
    generateExtrasInvites(state);
    D.saveJourney(state);
    return state;
  }

  function updateRoleAndGoals(state) {
    const a = state.athlete;
    a.ovr = JD().calcAthleteOverall(a);
    if (a.coachTrust >= 72) a.roleStatus = "Titular";
    else if (a.coachTrust >= 50) a.roleStatus = "Rotação";
    else a.roleStatus = "Reserva";

    if (state.goals) {
      state.goals.forEach((g) => {
        if (g.id === "g1" && a.roleStatus === "Titular") g.done = true;
        if (g.id === "g2" && a.ovr >= 68) g.done = true;
        if (g.id === "g3" && (state.stats.seasonGoals + state.stats.seasonAssists) >= 8) g.done = true;
        if (g.id === "g4" && state.club.tier >= 3) g.done = true;
      });
    }
  }

  function doTraining(state, drillId) {
    const D = JD();
    const a = state.athlete;
    if (a.injuredDays > 0) return { ok: false, msg: `Você está lesionado (${a.injuredDays} dias restantes). Descanse!` };
    if (state.preMatchTrained) return { ok: false, msg: "Treino pré-jogo já concluído! Agora é hora da partida." };

    if (drillId === "recuperacao") {
      const msg = doRest(state);
      state.preMatchTrained = true;
      state.trainedToday = true;
      const nextFx = state.fixtures.find((f) => !f.played);
      if (nextFx && state.currentDate < nextFx.date) {
        advanceToNextFixture(state);
      }
      D.saveJourney(state);
      return { ok: true, msg: `${msg} Partida liberada!` };
    }

    const drill = D.TRAINING_DRILLS.find((d) => d.id === drillId);
    if (!drill) return { ok: false, msg: "Treino inválido." };

    const overtrainRisk = a.fitness < 42 ? 0.42 : a.fitness < 58 ? 0.18 : 0.03;
    a.fitness = D.clamp(a.fitness - drill.energyCost, 5, 100);
    state.trainedToday = true;
    state.preMatchTrained = true;

    if (Math.random() < overtrainRisk) {
      const days = D.randInt(4, 7);
      a.injuredDays = days;
      a.morale = D.clamp(a.morale - 10, 10, 100);
      addNews(state, "LESÃO", `${a.nickname} sofre desgaste muscular no treino!`, `Excesso de carga física afastou o atleta por ${days} dias.`);
      D.saveJourney(state);
      return { ok: false, msg: `Sobrecarga! Você se lesionou no treino e ficará ${days} dias em recuperação.`};
    }

    const gains = [];
    const ageMult = a.age <= 20 ? 1.2 : a.age <= 25 ? 1.0 : 0.72;
    drill.attrs.forEach((key) => {
      if (key === "reflexos" && a.pos !== "GK") return;
      if (a.attrs[key] < a.pot && Math.random() < 0.62 * ageMult) {
        a.attrs[key] = D.clamp(a.attrs[key] + 1, 20, 99);
        const meta = D.ATTR_META.find((m) => m.key === key);
        gains.push(`+1 ${meta ? meta.short : key}`);
      }
    });

    a.xp += 25;
    a.skillPoints = (a.skillPoints || 0) + 24;
    a.coachTrust = D.clamp(a.coachTrust + 2, 0, 100);
    applyXpLevelUps(state);
    a.ovr = D.calcAthleteOverall(a);

    // Avança automaticamente para o dia do próximo jogo após o treino obrigatório
    const nextFx = state.fixtures.find((f) => !f.played);
    if (nextFx && state.currentDate < nextFx.date) {
      advanceToNextFixture(state);
    }

    updateRoleAndGoals(state);
    D.saveJourney(state);
    return {
      ok: true,
      msg: gains.length > 0 ? `Treino "${drill.name}" concluído! ${gains.join(", ")} (+24 pts) · Partida liberada!` : `Treino "${drill.name}" concluído! (+24 pts hab.) · Partida liberada!`
    };
  }

  function doRest(state) {
    const D = JD();
    const a = state.athlete;
    let bonus = 0;
    (state.finances.ownedItems || []).forEach((id) => {
      const it = D.LIFESTYLE_ITEMS.find((x) => x.id === id);
      if (it && it.recoveryBonus) bonus += it.recoveryBonus;
    });
    const rec = 22 + bonus;
    a.fitness = D.clamp(a.fitness + rec, 0, 100);
    a.morale = D.clamp(a.morale + 3, 0, 100);
    D.saveJourney(state);
    return `Sessão de recuperação concluída! Condicionamento: ${a.fitness}%.`;
  }

  function getAttrUpgradeCost(curVal) {
    const v = curVal || 50;
    if (v < 70) return 15;
    if (v < 80) return 22;
    if (v < 90) return 32;
    return 45;
  }

  function applyXpLevelUps(state) {
    const a = state && state.athlete;
    if (!a) return 0;
    if (typeof a.level !== "number" || a.level < 1) a.level = 1;
    let ups = 0;
    let need = 100 + (a.level - 1) * 40;
    while ((a.xp || 0) >= need) {
      a.xp -= need;
      a.level += 1;
      a.skillPoints = (a.skillPoints || 0) + 25;
      ups += 1;
      addNews(
        state,
        "EVOLUÇÃO",
        `${a.nickname} subiu para o Nível ${a.level}!`,
        `Evolução de carreira! Você recebeu +25 pontos de habilidade para evoluir atributos ou desbloquear habilidades especiais.`
      );
      need = 100 + (a.level - 1) * 40;
    }
    return ups;
  }

  function upgradeAttribute(state, attrKey) {
    const D = JD();
    const a = state && state.athlete;
    if (!a || !a.attrs || typeof a.attrs[attrKey] !== "number") {
      return { ok: false, msg: "Atributo inválido." };
    }
    const maxCap = Math.min(99, a.pot || 95);
    const curVal = a.attrs[attrKey];
    if (curVal >= maxCap) {
      return { ok: false, msg: `Este atributo já atingiu seu limite de potencial (${maxCap}).` };
    }
    const cost = getAttrUpgradeCost(curVal);
    if ((a.skillPoints || 0) < cost) {
      return { ok: false, msg: `Precisa de ${cost} pts de habilidade (atual: ${a.skillPoints || 0}).` };
    }
    a.skillPoints -= cost;
    a.attrs[attrKey] = curVal + 1;
    const prevOvr = a.ovr;
    a.ovr = D.calcAthleteOverall(a);
    D.saveJourney(state);
    const meta = D.ATTR_META.find((m) => m.key === attrKey);
    const lbl = meta ? meta.label : attrKey;
    const ovrNote = a.ovr > prevOvr ? ` (OVR subiu para ${a.ovr}!)` : "";
    return { ok: true, msg: `${lbl} evoluiu para ${a.attrs[attrKey]}!${ovrNote}` };
  }

  function unlockSkill(state, skillId) {
    const D = JD();
    const a = state.athlete;
    const sk = D.SPECIAL_SKILLS.find((s) => s.id === skillId);
    if (!sk) return { ok: false, msg: "Habilidade inválida." };
    if (a.skills.includes(sk.id)) return { ok: false, msg: "Você já possui esta habilidade." };
    if ((a.attrs[sk.reqAttr] || 0) < sk.reqVal) {
      return { ok: false, msg: `Precisa de ${sk.reqVal} em ${sk.reqAttr.toUpperCase()} (atual: ${a.attrs[sk.reqAttr] || 0}).` };
    }
    if ((a.skillPoints || 0) < sk.xpCost) {
      return { ok: false, msg: `Precisa de ${sk.xpCost} pontos de habilidade (você tem ${a.skillPoints || 0}).` };
    }
    a.skillPoints -= sk.xpCost;
    a.skills.push(sk.id);
    a.morale = D.clamp(a.morale + 6, 0, 100);
    if (window.FM.Sound && window.FM.Sound.playLevelUp) window.FM.Sound.playLevelUp();
    addNews(state, "EVOLUÇÃO", `${a.nickname} desbloqueia habilidade especial: ${sk.name}!`, sk.desc);
    D.saveJourney(state);
    return { ok: true, msg: `Habilidade "${sk.name}" desbloqueada!` };
  }

  function buildMatchMoments(athlete, oppName, isSelecao) {
    const pos = athlete.pos;
    if (pos === "GK") {
      const gkPool = [
        { min: 5, title: "Bomba de média distância!", desc: `O ala do ${oppName} puxa pro meio e solta uma pancada no ângulo!`, options: [
          { id: "save_reflex", label: "Saltar no reflexo", attr: "reflexos", skill: null, kind: "save" },
          { id: "save_pos", label: "Fechar o ângulo adiantando", attr: "posicionamento", skill: null, kind: "save" }
        ]},
        { min: 11, title: "Contra-ataque 1 contra 1!", desc: `O pivô do ${oppName} sai cara a cara com você!`, options: [
          { id: "save_x", label: "Fazer o 'X' na saída", attr: "posicionamento", skill: null, kind: "save" },
          { id: "save_dive", label: "Esperar o canto no reflexo", attr: "reflexos", skill: null, kind: "save" }
        ]},
        { min: 17, title: "Reposição rápida de ataque!", desc: `Você segura a bola e vê seu ala disparando livre na quadra adversária!`, options: [
          { id: "pass_long", label: "Lançamento longo na medida", attr: "passe", skill: "passe_primeira", kind: "assist" },
          { id: "pass_safe", label: "Sair jogando curto seguro", attr: "inteligencia", skill: "visao_jogo", kind: "safe" }
        ]},
        { min: 24, title: "Chute desviado na área!", desc: `A bola desvia na zaga e muda de direção em cima da linha!`, options: [
          { id: "save_inst", label: "Esticar a perna no reflexo", attr: "reflexos", skill: null, kind: "save" },
          { id: "save_body", label: "Se jogar bloqueando o canto", attr: "forca", skill: null, kind: "save" }
        ]},
        { min: 31, title: "Tiro Livre Direto (10m)!", desc: `6ª falta acumulada! O batedor do ${oppName} parte para a cobrança!`, options: [
          { id: "save_fk", label: "Ler o batedor e fechar o canto", attr: "reflexos", skill: null, kind: "save" },
          { id: "save_step", label: "Avançar p/ diminuir o ângulo", attr: "posicionamento", skill: null, kind: "save" }
        ]},
        { min: 38, title: "Goleiro-linha no desespero!", desc: `${oppName} pressiona com 5 na linha nos segundos finais!`, options: [
          { id: "save_final", label: "Defesa milagrosa à queima-roupa", attr: "reflexos", skill: null, kind: "save" },
          { id: "shot_empty", label: "Chutar de quadra a quadra pro gol vazio!", attr: "passe", skill: "chute_colocado", kind: "goal" }
        ]}
      ];
      return gkPool;
    }

    const linePool = [
      { min: 4, title: isSelecao ? "Jogada elétrica da Seleção!" : "Contra-ataque 2 contra 1!", desc: `Você dispara em velocidade pela ala com companheiro livre no meio.`, options: [
        { id: "dribble_shot", label: "Cortar no drible e bater colocado", attr: "drible", skill: "drible_rapido", kind: "goal" },
        { id: "pass_first", label: "Tocar de primeira no segundo pau", attr: "passe", skill: "passe_primeira", kind: "assist" },
        { id: "bico", label: "Soltar o bico rápido surpreendendo", attr: "finalizacao", skill: "bico", kind: "goal" }
      ]},
      { min: 10, title: "Pressão na saída do adversário!", desc: `O fixo do ${oppName} vacila no domínio perto da área deles.`, options: [
        { id: "tackle_high", label: "Dar o bote limpo e roubar a bola", attr: "marcacao", skill: "marcacao_ind", kind: "tackle" },
        { id: "close_line", label: "Fechar a linha de passe", attr: "inteligencia", skill: "visao_jogo", kind: "tackle" }
      ]},
      { min: 15, title: "Duelo 1x1 na linha de fundo!", desc: `Arquibancada vibra! Você encara o marcador no mano a mano.`, options: [
        { id: "elastic", label: "Pedalada + chute cruzado", attr: "drible", skill: "drible_rapido", kind: "goal" },
        { id: "cutback", label: "Rolar pra trás na entrada da área", attr: "passe", skill: "passe_primeira", kind: "assist" },
        { id: "protect", label: "Proteger a bola e ganhar falta", attr: "controle", skill: null, kind: "safe" }
      ]},
      { min: 19, title: "5ª Falta — Tiro Livre Direto (10m)!", desc: `Sem barreira! Só você e o goleiro do ${oppName} a 10 metros!`, options: [
        { id: "fk_corner", label: "Chapada colocada no ângulo", attr: "finalizacao", skill: "bola_parada", kind: "goal" },
        { id: "fk_bico", label: "Bomba de bico no cantinho", attr: "finalizacao", skill: "bico", kind: "goal" }
      ]},
      { min: 25, title: "Tabela rápida com o Pivô!", desc: `O pivô faz a parede de costas e a bola sobra limpa para você.`, options: [
        { id: "chapa", label: "Finalizar colocado de primeira", attr: "finalizacao", skill: "chute_colocado", kind: "goal" },
        { id: "assist_back", label: "Achar o ala entrando livre atrás", attr: "passe", skill: "visao_jogo", kind: "assist" },
        { id: "hold_ball", label: "Girar em cima do marcador", attr: "forca", skill: null, kind: "safe" }
      ]},
      { min: 30, title: "Contra-ataque perigoso do rival!", desc: `${oppName} puxa transição rápida 3x2 — você volta no gás!`, options: [
        { id: "sprint_tackle", label: "Arrancada e desarme no carrinho limpo", attr: "velocidade", skill: "marcacao_ind", kind: "tackle" },
        { id: "read_pass", label: "Antecipar o passe no meio", attr: "posicionamento", skill: "visao_jogo", kind: "tackle" }
      ]},
      { min: 34, title: "Escanteio ensaiado!", desc: `Jogada treinada na semana: você aparece livre na entrada da área.`, options: [
        { id: "volley", label: "Soltar o chute seco de primeira", attr: "finalizacao", skill: "chute_colocado", kind: "goal" },
        { id: "fake_pass", label: "Fintar o chute e pifar o pivô", attr: "inteligencia", skill: "passe_primeira", kind: "assist" }
      ]},
      { min: 38, title: "Minutos finais — Goleiro-linha!", desc: `Última posse quente do jogo contra o ${oppName}! Tudo ou nada!`, options: [
        { id: "hero_bico", label: "Bico no ângulo! Decidir o jogo!", attr: "finalizacao", skill: "bico", kind: "goal" },
        { id: "hero_dribble", label: "Fila de dribles e chute cruzado", attr: "drible", skill: "drible_rapido", kind: "goal" },
        { id: "hero_pass", label: "Passe açucarado para o gol", attr: "inteligencia", skill: "visao_jogo", kind: "assist" }
      ]}
    ];

    // Seleciona 6 cenários variados ordenados por minuto
    return linePool
      .slice()
      .sort(() => Math.random() - 0.5)
      .slice(0, 6)
      .sort((a, b) => a.min - b.min);
  }

  function startOfficialMatch(state, isSelecao, modeId) {
    const D = JD();
    if (state.athlete.injuredDays > 0) {
      return { ok: false, msg: `Você está lesionado (${state.athlete.injuredDays} dias) e não pode atuar.` };
    }
    if (state.athlete.suspendedMatches > 0) {
      state.athlete.suspendedMatches -= 1;
      const fx = state.fixtures.find((f) => !f.played);
      if (fx) {
        fx.played = true;
        fx.myScore = D.randInt(1, 4);
        fx.oppScore = D.randInt(1, 4);
        fx.rating = null;
        state.currentDate = addDays(fx.date, 1);
      }
      D.saveJourney(state);
      return { ok: false, msg: "Você cumpriu afastamento/suspensão nesta partida. O jogo foi simulado." };
    }

    if (!isSelecao && !state.preMatchTrained) {
      return { ok: false, msg: "Faça primeiro o treino pré-jogo obrigatório antes de entrar em quadra!" };
    }

    let fx;
    if (isSelecao && state.selecaoCallup) {
      fx = {
        id: `sel_${Date.now()}`,
        opponentName: state.selecaoCallup.opponent,
        opponentShort: "ADV",
        opponentLogo: "",
        opponentColor: "#ef4444",
        opponentOvr: 84,
        isHome: true,
        isSelecao: true
      };
    } else {
      fx = state.fixtures.find((f) => !f.played);
      if (!fx) return { ok: false, msg: "Não há partidas restantes nesta temporada." };
    }

    if (window.FM.JourneyMatch && window.FM.JourneyMatch.startMatch) {
      state.liveMatch = window.FM.JourneyMatch.startMatch(state, fx, Boolean(isSelecao), modeId);
      D.saveJourney(state);
      return { ok: true };
    }

    const minutes =
      state.athlete.roleStatus === "Titular" || isSelecao
        ? D.randInt(28, 38)
        : state.athlete.roleStatus === "Rotação"
        ? D.randInt(16, 25)
        : D.randInt(7, 14);

    const moments = buildMatchMoments(state.athlete, fx.opponentName, Boolean(isSelecao));
    state.liveMatch = {
      fixtureId: fx.id,
      isSelecao: Boolean(isSelecao),
      myTeamName: isSelecao ? "Seleção Brasileira" : state.club.name,
      myTeamLogo: isSelecao ? "" : state.club.logo,
      oppName: fx.opponentName,
      oppLogo: fx.opponentLogo || "",
      oppOvr: fx.opponentOvr || 72,
      myScore: D.randInt(0, 1),
      oppScore: D.randInt(0, 2),
      minutes,
      momentIdx: 0,
      moments,
      goals: 0,
      assists: 0,
      tackles: 0,
      saves: 0,
      fouls: 0,
      rating: 5.6,
      showingReplay: false,
      lastPlay: null,
      pendingFinish: false,
      logs: [`Início de jogo! Você entra em quadra (${state.athlete.roleStatus} · ${minutes} min previstos).`],
      finished: false
    };
    D.saveJourney(state);
    return { ok: true };
  }

  function resolveMatchMoment(state, optionId, minigameResult) {
    const D = JD();
    const m = state.liveMatch;
    if (!m || m.finished || m.showingReplay) return;
    if (m.engineVersion === 2 && window.FM.JourneyMatch && window.FM.JourneyMatch.resolveOption) {
      window.FM.JourneyMatch.resolveOption(state, optionId, minigameResult);
      D.saveJourney(state);
      return;
    }
    const mom = m.moments[m.momentIdx];
    const opt = mom.options.find((o) => o.id === optionId) || mom.options[0];
    const a = state.athlete;

    // Dificuldade equilibrada + bônus de sequência "Embalado "
    const attrVal = a.attrs[opt.attr] || 58;
    const skillBonus = opt.skill && a.skills.includes(opt.skill) ? 0.14 : 0;
    const streakBonus = Math.min(0.10, (state.streak || 0) * 0.035);
    const fitBonus = (a.fitness - 70) * 0.004;
    const moraleBonus = (a.morale - 62) * 0.0025;
    const diffPenalty = ((m.oppOvr || 74) - a.ovr) * 0.008;
    const prob = D.clamp(0.35 + (attrVal - 60) * 0.011 + skillBonus + streakBonus + fitBonus + moraleBonus - diffPenalty, 0.15, 0.86);

    // Gols dinâmicos dos companheiros/rivais entre os lances para placares realistas de futsal
    if (m.momentIdx > 0 && Math.random() < 0.24) {
      if (Math.random() < 0.5) {
        m.myScore += 1;
        m.logs.unshift(`${Math.max(1, mom.min - 2)}' — Gol do seu time! Companheiro balança a rede!`);
      } else {
        m.oppScore += 1;
        m.logs.unshift(`${Math.max(1, mom.min - 2)}' — ${m.oppName} marca em jogada trabalhada.`);
      }
    }

    const success = Math.random() < prob;
    let banner = "";
    let counterGoal = false;

    if (success) {
      if (opt.kind === "goal") {
        m.myScore += 1;
        m.goals += 1;
        m.rating = Math.min(10, Number((m.rating + 1.05).toFixed(1)));
        banner = "GOOOL!";
        m.logs.unshift(`${mom.min}' — GOOOL! ${a.nickname} executa com perfeição (${opt.label})!`);
        if (window.FM.Sound) window.FM.Sound.playGoal();
      } else if (opt.kind === "assist") {
        m.myScore += 1;
        m.assists += 1;
        m.rating = Math.min(10, Number((m.rating + 0.9).toFixed(1)));
        banner = "ASSISTÊNCIA & GOL!";
        m.logs.unshift(`${mom.min}' — ASSISTÊNCIA DE CRAQUE! ${a.nickname} serve o companheiro para marcar!`);
        if (window.FM.Sound) window.FM.Sound.playGoal();
      } else if (opt.kind === "save") {
        m.saves += 1;
        m.rating = Math.min(10, Number((m.rating + 0.8).toFixed(1)));
        banner = "DEFESAÇA!";
        m.logs.unshift(`${mom.min}' — DEFESAÇA! ${a.nickname} salva no reflexo!`);
      } else if (opt.kind === "tackle") {
        m.tackles += 1;
        m.rating = Math.min(10, Number((m.rating + 0.65).toFixed(1)));
        banner = "DESARME LIMPO!";
        m.logs.unshift(`${mom.min}' — DESARME LIMPO! ${a.nickname} rouba a bola e arma o contra-ataque.`);
      } else {
        m.rating = Math.min(10, Number((m.rating + 0.45).toFixed(1)));
        banner = "POSSE MANTIDA!";
        m.logs.unshift(`${mom.min}' — Bela jogada de ${a.nickname}, segurando a pressão.`);
      }
    } else {
      if (opt.kind === "save" || opt.kind === "tackle") {
        if (Math.random() < 0.68) {
          m.oppScore += 1;
          counterGoal = true;
          banner = "GOL ADVERSÁRIO!";
          m.logs.unshift(`${mom.min}' — Gol do ${m.oppName}! A defesa não conseguiu segurar.`);
        } else {
          m.fouls += 1;
          banner = "FALTA COMETIDA!";
          m.logs.unshift(`${mom.min}' — Falta dura de ${a.nickname} na tentativa de desarme.`);
        }
        m.rating = Math.max(3.0, Number((m.rating - 0.7).toFixed(1)));
      } else {
        if (Math.random() < 0.28) {
          m.oppScore += 1;
          counterGoal = true;
          banner = "CONTRA-ATAQUE LETAL!";
          m.logs.unshift(`${mom.min}' — Perdeu a bola e o ${m.oppName} puniu no contra-ataque! Gol deles!`);
        } else {
          banner = opt.kind === "goal" ? "DEFENDEU / PRA FORA!" : "INTERCEPTADO!";
          m.logs.unshift(`${mom.min}' — Não entrou! ${a.nickname} tentou (${opt.label}), mas a defesa bloqueou.`);
        }
        m.rating = Math.max(3.2, Number((m.rating - 0.55).toFixed(1)));
      }
    }

    m.lastPlay = {
      kind: opt.kind,
      optId: opt.id,
      label: opt.label,
      min: mom.min,
      success,
      counterGoal,
      banner,
      isGK: a.pos === "GK"
    };
    m.showingReplay = true;
    m.pendingFinish = m.momentIdx + 1 >= m.moments.length;
    D.saveJourney(state);
  }

  function advanceMatchMoment(state) {
    const m = state.liveMatch;
    if (!m || m.finished) return;
    if (m.engineVersion === 2 && window.FM.JourneyMatch && window.FM.JourneyMatch.advanceMoment) {
      const res = window.FM.JourneyMatch.advanceMoment(state);
      if (res && res.finished) {
        finishOfficialMatch(state);
      } else {
        JD().saveJourney(state);
      }
      return;
    }
    m.showingReplay = false;
    m.momentIdx += 1;
    if (m.pendingFinish || m.momentIdx >= m.moments.length) {
      finishOfficialMatch(state);
    } else {
      JD().saveJourney(state);
    }
  }

  function applyMatchTacticalMove(state, moveId) {
    const m = state.liveMatch;
    if (!m || m.finished || m.showingReplay) return false;
    if (m.engineVersion === 2 && window.FM.JourneyMatch && window.FM.JourneyMatch.applyTacticalMove) {
      const ok = window.FM.JourneyMatch.applyTacticalMove(state, moveId);
      if (ok) JD().saveJourney(state);
      return ok;
    }
    return false;
  }

  function simulateRestOfOfficialMatch(state) {
    const m = state.liveMatch;
    if (!m || m.finished) return;
    if (m.engineVersion === 2 && window.FM.JourneyMatch && window.FM.JourneyMatch.simulateRestOfMatch) {
      window.FM.JourneyMatch.simulateRestOfMatch(state);
    }
    finishOfficialMatch(state);
  }

  function addMilestone(state, key, title, detail, unique) {
    if (!Array.isArray(state.milestones)) state.milestones = [];
    if (unique && state.milestones.some((ms) => ms.key === key)) return;
    state.milestones.unshift({
      id: `ms_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      key,
      date: state.currentDate || "",
      season: state.season || 2026,
      club: (state.club && state.club.name) || "",
      title,
      detail
    });
    if (state.milestones.length > 30) state.milestones.length = 30;
  }

  function finishOfficialMatch(state) {
    const D = JD();
    const m = state.liveMatch;
    const a = state.athlete;
    m.finished = true;

    const rating = D.clamp(Number(m.rating.toFixed(1)), 3.0, 10.0);
    const won = m.myScore > m.oppScore;
    const drew = m.myScore === m.oppScore;

    // Atualiza estatísticas
    if (m.isSelecao) {
      state.stats.selecaoCaps += 1;
      state.stats.selecaoGoals += m.goals;
      state.selecaoCallup = null;
      state.reputation.pro = D.clamp(state.reputation.pro + (rating >= 7.5 ? 8 : 4), 0, 100);
      addNews(
        state,
        "SELEÇÃO",
        `${a.nickname} atua pela Seleção Brasileira contra ${m.oppName}!`,
        `Placar: Brasil ${m.myScore} x ${m.oppScore} ${m.oppName}. Nota ${rating.toFixed(1)} (${m.goals} gol(s), ${m.assists} assist.).`
      );
    } else {
      const fx = state.fixtures.find((f) => f.id === m.fixtureId);
      if (fx) {
        fx.played = true;
        fx.myScore = m.myScore;
        fx.oppScore = m.oppScore;
        fx.rating = rating;
        fx.goals = m.goals;
        fx.assists = m.assists;
        if (fx.date && state.currentDate <= fx.date) {
          state.currentDate = addDays(fx.date, 1);
        }
      }
      state.stats.seasonMatches += 1;
      state.stats.seasonGoals += m.goals;
      state.stats.seasonAssists += m.assists;
      state.stats.seasonRatingSum += rating;
      state.stats.careerMatches += 1;
      state.stats.careerGoals += m.goals;
      state.stats.careerAssists += m.assists;
      state.stats.careerTackles += m.tackles;
      state.stats.careerSaves += m.saves;
    }

    // Desgaste físico + evolução por desempenho
    a.fitness = D.clamp(a.fitness - Math.round(m.minutes * 0.72), 10, 100);
    const trustDelta = rating >= 8.2 ? 7 : rating >= 7.0 ? 4 : rating >= 6.0 ? 1 : -5;
    a.coachTrust = D.clamp(a.coachTrust + trustDelta, 0, 100);
    a.morale = D.clamp(a.morale + (won ? 5 : drew ? 1 : -4) + (rating >= 7.5 ? 3 : 0), 10, 100);
    a.xp += Math.round(rating * 6);
    a.skillPoints = (a.skillPoints || 0) + Math.round(rating * 3.5);
    applyXpLevelUps(state);

    if (rating >= 7.2) {
      state.streak = (state.streak || 0) + 1;
      state.reputation.pro = D.clamp(state.reputation.pro + (rating >= 8.4 ? 4 : 2), 0, 100);
      // Bônus de evolução natural de 1 atributo relevante para a posição
      const posKeys =
        a.pos === "GK"
          ? ["reflexos", "posicionamento", "passe"]
          : a.pos === "FIXO"
          ? ["marcacao", "passe", "inteligencia", "forca"]
          : a.pos === "PIVO"
          ? ["finalizacao", "forca", "controle", "posicionamento"]
          : ["drible", "velocidade", "aceleracao", "finalizacao", "passe"];
      const k = posKeys[D.randInt(0, posKeys.length - 1)];
      if (a.attrs[k] < a.pot) a.attrs[k] += 1;
      a.ovr = D.calcAthleteOverall(a);
    } else if (rating < 6.0) {
      state.streak = 0;
    }

    if (won && state.contract.type !== "amador") {
      const winBonus = state.club.tier * 250;
      recordFinance(state, "premio", `Bicho por vitória vs ${m.oppName}`, winBonus);
    }

    const coachEval =
      rating >= 8.5
        ? "Atuação espetacular! Você decidiu o jogo e virou referência no vestiário."
        : rating >= 7.2
        ? "Ótima partida! O treinador elogiou sua entrega e inteligência em quadra."
        : rating >= 6.0
        ? "Partida regular. Cumpriu o papel tático, mas pode ser mais decisivo."
        : "Dia difícil em quadra. O técnico cobrou mais intensidade nos treinos.";

    state.lastMatchReport = {
      myTeamName: m.myTeamName,
      oppName: m.oppName,
      myScore: m.myScore,
      oppScore: m.oppScore,
      minutes: m.minutes,
      goals: m.goals,
      assists: m.assists,
      tackles: m.tackles,
      saves: m.saves,
      stats: m.stats ? Object.assign({}, m.stats) : null,
      modeLabel: m.modeLabel || "Casual",
      rating,
      coachEval,
      trustDelta
    };

    if (m.goals >= 2 || rating >= 8.5) {
      addNews(
        state,
        "DESTAQUE",
        `${a.nickname} brilha com nota ${rating.toFixed(1)} pelo ${state.club.name}!`,
        `Com ${m.goals} gol(s) e ${m.assists} assistência(s) contra o ${m.oppName}, o jovem ${a.pos} desperta olhares de clubes brasileiros.`
      );
    }

    // Momentos marcantes da carreira (Linha do Tempo)
    if (m.isSelecao && state.stats.selecaoCaps === 1) {
      addMilestone(state, "selecao_debut", "Estreia pela Seleção Brasileira!", `Vestiu a Amarelinha contra ${m.oppName} (${m.myScore} x ${m.oppScore}, nota ${rating.toFixed(1)}).`, true);
    } else if (!m.isSelecao) {
      if (state.stats.careerMatches === 1) {
        addMilestone(state, "debut", `Estreia Oficial pelo ${state.club.name}`, `Primeiro jogo oficial contra ${m.oppName} (${m.myScore} x ${m.oppScore}, nota ${rating.toFixed(1)}).`, true);
      }
      if (m.goals > 0 && state.stats.careerGoals === m.goals) {
        addMilestone(state, "first_goal", "Primeiro Gol Oficial na Carreira!", `Balançou a rede pela primeira vez contra ${m.oppName} pelo ${state.club.short}.`, true);
      }
      if (m.goals >= 3) {
        addMilestone(state, `hat_trick_${state.season}_${state.stats.careerMatches}`, "Hat-Trick Histórico!", `Marcou ${m.goals} gols diante do ${m.oppName} (${m.myScore} x ${m.oppScore})!`, false);
      }
      if (m.lateGoalScored && m.myScore >= m.oppScore) {
        addMilestone(state, `late_goal_${state.season}_${state.stats.careerMatches}`, "Gol Decisivo nos Minutos Finais!", `Chamou a responsabilidade no fim contra ${m.oppName} (${m.myScore} x ${m.oppScore}).`, false);
      }
      if (rating >= 9.0) {
        addMilestone(state, `historic_${state.season}_${state.stats.careerMatches}`, `Partida Histórica (Nota ${rating.toFixed(1)})`, `Atuação inesquecível contra ${m.oppName} pelo ${state.club.name}.`, false);
      }
      if (state.returningFromInjury) {
        state.returningFromInjury = false;
        addMilestone(state, `injury_return_${state.season}_${state.stats.careerMatches}`, "Retorno de Lesão!", `Voltou às quadras contra ${m.oppName} com nota ${rating.toFixed(1)}.`, false);
      }
      if (m.goals > 0 && Array.isArray(state.formerClubs) && state.formerClubs.includes(m.oppName)) {
        addMilestone(state, `ex_club_${m.oppName}_${state.season}`, `Lei do Ex contra ${m.oppName}!`, `Marcou gol enfrentando sua ex-equipe (${m.myScore} x ${m.oppScore}).`, false);
      }
    }

    state.contract.extraPermission = false;
    state.trainedToday = false;
    state.preMatchTrained = false;
    updateRoleAndGoals(state);
    checkSelecaoCallup(state);
    generateExtrasInvites(state);
    // Se terminou a última rodada oficial, abre a Janela de Transferências de Fim de Temporada (3 clubes travados!)
    if (!m.isSelecao && state.fixtures.every((f) => f.played) && !state.transferWindowOpen) {
      openEndOfSeasonWindow(state);
    }
    if (Math.random() < 0.32) maybeSpawnLifeEvent(state);
    D.saveJourney(state);
  }

  function openEndOfSeasonWindow(state) {
    const D = JD();
    const a = state.athlete;
    const ag = state.agent;
    state.transferWindowOpen = true;

    // Gera EXATAMENTE 3 clubes brasileiros interessados e TRAVA até a próxima janela
    if (state.windowOffersSeason !== state.season || !Array.isArray(state.transferOffers) || state.transferOffers.length === 0) {
      const pool = D.getBrazilianClubsPool().filter((c) => c.id !== state.club.id);
      const maxTier = a.ovr >= 78 && state.reputation.pro >= 55 ? 4 : a.ovr >= 68 && state.reputation.pro >= 35 ? 3 : 2;
      let eligible = pool.filter((c) => c.tier <= maxTier && c.tier >= Math.max(1, state.club.tier - 1));
      if (eligible.length < 3) eligible = pool;
      const picked = eligible.sort(() => Math.random() - 0.5).slice(0, 3);

      state.transferOffers = picked.map((c) => {
        const baseSal =
          c.tier === 4
            ? D.randInt(9000, 22000)
            : c.tier === 3
            ? D.randInt(4200, 9500)
            : c.tier === 2
            ? D.randInt(1600, 3800)
            : D.randInt(600, 1400);
        const salary = Math.round((baseSal * (1 + (ag.quality || 35) / 260)) / 100) * 100;
        const isLoan = c.tier > state.club.tier && Math.random() < 0.22;
        return {
          id: `toff_${state.season}_${c.id}`,
          club: c,
          contractType: c.tier >= 3 ? "profissional" : c.tier === 2 ? "semipro" : "amador",
          salary,
          months: D.randInt(12, 24),
          isLoan,
          extrasRule: c.tier >= 3 ? "proibido" : c.tier === 2 ? "restrito" : "livre"
        };
      });
      state.windowOffersSeason = state.season;

      addNews(
        state,
        "JANELA",
        `FIM DE TEMPORADA ${state.season}! 3 clubes brasileiros querem contratar ${a.nickname}!`,
        `Clubes interessados nesta janela: ${state.transferOffers.map((o) => o.club.name).join(", ")}. Escolha um destino ou renove para a próxima temporada!`
      );
    }
  }

  function stayAtClubAndStartNewSeason(state) {
    const D = JD();
    state.season += 1;
    state.athlete.age += 1;
    state.transferWindowOpen = false;
    state.transferOffers = [];
    state.windowOffersSeason = null;
    state.contract.renewalNegotiatedSeason = null;
    state.stats.seasonMatches = 0;
    state.stats.seasonGoals = 0;
    state.stats.seasonAssists = 0;
    state.stats.seasonRatingSum = 0;
    state.preMatchTrained = false;
    state.fixtures = buildClubSeasonFixtures(state.club, state.currentDate);
    addNews(
      state,
      "CARREIRA",
      `${state.athlete.nickname} permanece no ${state.club.name} para a temporada ${state.season}!`,
      `Aos ${state.athlete.age} anos, o atleta inicia nova temporada com foco total nas quadras do Brasil.`
    );
    D.saveJourney(state);
    return `Temporada ${state.season} iniciada no ${state.club.name}!`;
  }

  function playExtraMatch(state, inviteId) {
    const D = JD();
    const a = state.athlete;
    if (a.injuredDays > 0) return { ok: false, msg: "Você está lesionado e não pode jogar extras." };
    const idx = (state.extrasInvites || []).findIndex((e) => e.id === inviteId);
    if (idx < 0) return { ok: false, msg: "Convite expirado." };
    const inv = state.extrasInvites[idx];
    state.extrasInvites.splice(idx, 1);

    // Desempenho na várzea
    const extraGoals = D.randInt(a.pos === "GK" ? 0 : 1, a.pos === "GK" ? 1 : 4);
    a.fitness = D.clamp(a.fitness - inv.energyCost, 5, 100);
    state.stats.extrasPlayed += 1;
    state.stats.extrasGoals += extraGoals;
    state.stats.extrasEarned += inv.fee;
    recordFinance(state, "extra", `Cachê: ${inv.title}`, inv.fee);
    state.reputation.varzea = D.clamp(state.reputation.varzea + inv.varzeaGain, 0, 100);
    a.morale = D.clamp(a.morale + 4, 0, 100);
    a.skillPoints = (a.skillPoints || 0) + 12;

    // Risco de lesão se jogar cansado
    let injuryNote = "";
    if (a.fitness < 32 && Math.random() < 0.28) {
      const days = D.randInt(4, 8);
      a.injuredDays = days;
      injuryNote = `Você sentiu o desgaste e se lesionou (${days} dias fora)!`;
    }

    // Verifica descoberta probabilística se for escondido
    const isHidden = state.contract.type !== "amador" && !state.contract.extraPermission;
    const risk = inv.risk || { pct: 0 };
    let caughtMsg = "";
    if (isHidden && Math.random() * 100 < risk.pct) {
      state.disciplinary.infractions += 1;
      const inf = state.disciplinary.infractions;
      const important = a.roleStatus === "Titular" && a.ovr >= 74;
      let penaltyText = "";

      if (inf === 1 && (important || risk.pct < 45)) {
        state.disciplinary.warnings += 1;
        a.coachTrust = D.clamp(a.coachTrust - 8, 0, 100);
        a.morale = D.clamp(a.morale - 6, 0, 100);
        penaltyText = "Advertência verbal da diretoria (-8 confiança).";
      } else if (inf <= 2) {
        const fine = Math.round(state.contract.salary * 0.25);
        recordFinance(state, "multa", `Multa disciplinar (${state.club.short})`, -fine);
        a.coachTrust = D.clamp(a.coachTrust - 15, 0, 100);
        a.morale = D.clamp(a.morale - 10, 0, 100);
        penaltyText = `Advertência formal + multa de ${formatMoney(fine)} e queda forte na confiança.`;
      } else if (inf === 3 || important) {
        const fine = Math.round(state.contract.salary * 0.45);
        recordFinance(state, "multa", `Multa grave por extra não autorizado`, -fine);
        a.coachTrust = D.clamp(a.coachTrust - 25, 0, 100);
        a.suspendedMatches += 2;
        penaltyText = `Afastado por 2 jogos + multa de ${formatMoney(fine)} e perda de titularidade!`;
      } else {
        // Rescisão contratual em caso extremo/reincidente
        const fallbackClub = D.pickStarterClub(a.state);
        addNews(
          state,
          "ESCÂNDALO",
          `${state.club.name} rescinde contrato de ${a.nickname} após extra não autorizado!`,
          `Reincidente em jogos de várzea sem autorização, o atleta teve o vínculo encerrado e recomeça no ${fallbackClub.name}.`
        );
        state.club = fallbackClub;
        state.contract = { type: "amador", salary: 450, monthsLeft: 10, buyout: 4500, extrasRule: "livre", extraPermission: false, isLoan: false };
        state.fixtures = buildClubSeasonFixtures(fallbackClub, state.currentDate);
        a.coachTrust = 35;
        state.reputation.pro = D.clamp(state.reputation.pro - 14, 0, 100);
        penaltyText = `RESCISÃO CONTRATUAL! O clube encerrou seu contrato e você recomeça no ${fallbackClub.name}.`;
      }

      state.disciplinary.history.unshift({ date: state.currentDate, reason: inv.title, penalty: penaltyText });
      addNews(
        state,
        "DISCIPLINA",
        `Atleta profissional ${a.nickname} é flagrado em jogo extra não autorizado!`,
        `Fotos de ${inv.title} chegaram à diretoria do ${state.club.name}. Punição: ${penaltyText}`
      );
      caughtMsg = `DESCOBERTO! ${penaltyText}`;
    } else {
      addNews(
        state,
        "VÁRZEA",
        `${a.nickname} brilha em ${inv.tierLabel} e fatura ${formatMoney(inv.fee)}!`,
        `Com ${extraGoals} gol(s) em ${inv.title}, sua fama na várzea subiu para ${state.reputation.varzea}.`
      );
    }

    state.contract.extraPermission = false;
    updateRoleAndGoals(state);
    D.saveJourney(state);
    return {
      ok: true,
      caught: Boolean(caughtMsg),
      msg: `Você jogou ${inv.title}, marcou ${extraGoals} gol(s) e recebeu ${formatMoney(inv.fee)}!${injuryNote}${caughtMsg}`
    };
  }

  function requestAgentSearch(state, action) {
    const D = JD();
    const ag = state.agent;
    const a = state.athlete;

    if (action === "clubs") {
      if (!state.transferWindowOpen) {
        return "A janela de transferências só abre no fim da temporada! Termine os jogos do ano para receber propostas.";
      }
      if (state.windowOffersSeason === state.season && (state.transferOffers || []).length > 0) {
        return `Os 3 clubes interessados desta janela já estão definidos (${state.transferOffers.map((o) => o.club.short).join(", ")}). Novos clubes só na próxima janela!`;
      }
      openEndOfSeasonWindow(state);
      D.saveJourney(state);
      return `3 clubes brasileiros interessados liberados em Transferências!`;
    }

    if (action === "permission") {
      if (state.contract.type === "amador") return "Seu contrato amador já libera jogos extras livremente!";
      const chance = 0.28 + ag.quality * 0.005 + (a.coachTrust - 50) * 0.004;
      if (Math.random() < chance) {
        state.contract.extraPermission = true;
        generateExtrasInvites(state);
        D.saveJourney(state);
        return `${ag.name} convenceu a diretoria! Seu próximo jogo extra está AUTORIZADO sem risco de punição.`;
      }
      D.saveJourney(state);
      return `O clube recusou a liberação para jogos externos. Se jogar, será escondido.`;
    }

    if (action === "sponsor") {
      const rep = Math.max(state.reputation.pro, Math.round(state.reputation.varzea * 0.7));
      const avail = D.SPONSORS_CATALOG.filter(
        (sp) => !state.finances.sponsors.some((s) => s.id === sp.id) && rep >= sp.minRep - Math.round(ag.quality * 0.08)
      );
      if (avail.length === 0) return "Nenhum patrocinador novo disponível ainda. Aumente sua reputação!";
      const sp = avail[avail.length - 1];
      state.finances.sponsors.push({ ...sp });
      addNews(state, "PATROCÍNIO", `${a.nickname} fecha patrocínio com ${sp.name}!`, `Novo acordo rende ${formatMoney(sp.monthlyPay)}/mês.`);
      D.saveJourney(state);
      return `Novo patrocínio fechado com ${sp.name} (${formatMoney(sp.monthlyPay)}/mês)!`;
    }

    if (action === "extras") {
      generateExtrasInvites(state);
      D.saveJourney(state);
      return `${ag.name} conseguiu novos convites de jogos extras na várzea!`;
    }
    return "";
  }

  function acceptTransferOffer(state, offerId) {
    const D = JD();
    if (!state.transferWindowOpen) {
      return { ok: false, msg: "Transferências só são permitidas na janela de fim de temporada!"};
    }
    const idx = (state.transferOffers || []).findIndex((o) => o.id === offerId);
    if (idx < 0) return { ok: false, msg: "Proposta não encontrada." };
    const off = state.transferOffers[idx];

    state.season += 1;
    state.athlete.age += 1;
    state.club = off.club;
    state.contract = {
      type: off.contractType,
      salary: off.salary,
      monthsLeft: off.months,
      buyout: off.salary * 12,
      extrasRule: off.extrasRule,
      extraPermission: false,
      isLoan: Boolean(off.isLoan),
      renewalNegotiatedSeason: null
    };
    state.transferOffers = [];
    state.transferWindowOpen = false;
    state.windowOffersSeason = null;
    state.stats.seasonMatches = 0;
    state.stats.seasonGoals = 0;
    state.stats.seasonAssists = 0;
    state.stats.seasonRatingSum = 0;
    state.preMatchTrained = false;
    state.fixtures = buildClubSeasonFixtures(off.club, state.currentDate);
    state.athlete.coachTrust = 52;
    state.athlete.morale = D.clamp(state.athlete.morale + 12, 0, 100);
    state.reputation.pro = D.clamp(state.reputation.pro + off.club.tier * 3, 0, 100);
    state.careerLog.unshift({
      date: state.currentDate,
      text: `${off.isLoan ? "Emprestado ao" : "Contratado pelo"} ${off.club.name} (${off.club.compName}) — ${formatMoney(off.salary)}/mês.`
    });
    addNews(
      state,
      "TRANSFERÊNCIA",
      `OFICIAL! ${state.athlete.nickname} é o novo reforço do ${off.club.name}!`,
      `Contrato ${off.contractType} de ${off.months} meses com salário de ${formatMoney(off.salary)}/mês.`
    );
    generateExtrasInvites(state);
    updateRoleAndGoals(state);
    D.saveJourney(state);
    if (window.FM.UI && window.FM.UI.showEventScreen) {
      window.FM.UI.showEventScreen({
        kind: "new-club",
        kicker: off.isLoan ? "EMPRÉSTIMO NACIONAL" : "NOVA CASA NO BRASIL",
        club: off.club,
        title: off.club.name,
        subtitle: `${state.athlete.nickname} assinou contrato ${off.contractType} para jogar a ${off.club.compName}!`,
        highlight: `${formatMoney(off.salary)} / mês`,
        stats: [
          { label: "Duração", value: `${off.months} meses` },
          { label: "Extras", value: off.extrasRule.toUpperCase() },
          { label: "Seu OVR", value: String(state.athlete.ovr) }
        ],
        cta: "Vestir a Camisa!"
      });
    }
    return { ok: true, msg: `Bem-vindo ao ${off.club.name}!` };
  }

  function negotiateRenewal(state) {
    const D = JD();
    if (state.contract.renewalNegotiatedSeason === state.season) {
      return "Você já negociou aumento salarial nesta temporada. Aguarde a próxima temporada!";
    }
    if ((state.stats.seasonMatches || 0) < 4) {
      return "A diretoria exige pelo menos 4 jogos disputados na temporada antes de discutir aumento.";
    }
    const avgRating = state.stats.seasonMatches > 0 ? state.stats.seasonRatingSum / state.stats.seasonMatches : 0;
    const tierCap =
      state.club.tier === 4 ? 28000 : state.club.tier === 3 ? 11000 : state.club.tier === 2 ? 4500 : 1600;

    state.contract.renewalNegotiatedSeason = state.season;

    if (state.contract.salary >= tierCap) {
      D.saveJourney(state);
      return `Diretoria recusou: você já recebe o teto salarial do ${state.club.short} (${formatMoney(tierCap)}/mês).`;
    }

    const approvalChance =
      0.22 +
      (state.athlete.coachTrust >= 65 ? 0.30 : state.athlete.coachTrust >= 52 ? 0.14 : -0.15) +
      (avgRating >= 7.2 ? 0.25 : avgRating >= 6.6 ? 0.10 : -0.15) +
      ((state.agent && state.agent.quality) || 35) * 0.002;

    if (Math.random() > approvalChance) {
      state.athlete.morale = D.clamp(state.athlete.morale - 4, 10, 100);
      addNews(
        state,
        "CONTRATO",
        `${state.club.name} recusa pedido de aumento de ${state.athlete.nickname}.`,
        `A diretoria avaliou os números (nota média ${avgRating.toFixed(1)}) e manteve o salário atual.`
      );
      D.saveJourney(state);
      return `Pedido recusado pela diretoria! Melhore sua nota média (${avgRating.toFixed(1)}) e confiança para tentar na próxima temporada.`;
    }

    const rawRaise = Math.round((state.contract.salary * (0.14 + Math.min(0.16, (avgRating - 6.0) * 0.06))) / 50) * 50;
    const newSalary = Math.min(tierCap, state.contract.salary + Math.max(100, rawRaise));
    state.contract.salary = newSalary;
    state.contract.monthsLeft = 18;
    state.contract.buyout = newSalary * 12;
    state.athlete.morale = D.clamp(state.athlete.morale + 6, 0, 100);
    addNews(
      state,
      "CONTRATO",
      `${state.athlete.nickname} renova contrato com aumento no ${state.club.name}!`,
      `Após boa temporada (nota média ${avgRating.toFixed(1)}), novo salário definido em ${formatMoney(newSalary)}/mês.`
    );
    D.saveJourney(state);
    return `Aumento aprovado! Novo salário: ${formatMoney(newSalary)}/mês (próxima negociação só na próxima temporada).`;
  }

  function hireAgent(state, agentId) {
    const D = JD();
    const ag = D.AGENTS_CATALOG.find((x) => x.id === agentId);
    if (!ag) return "Empresário inválido.";
    if (state.finances.balance < ag.monthlyCost) return "Saldo insuficiente para a 1ª mensalidade deste empresário.";
    state.agent = { ...ag };
    recordFinance(state, "empresario", `Contratação do empresário ${ag.name}`, -ag.monthlyCost);
    addNews(state, "CARREIRA", `${state.athlete.nickname} fecha com empresário ${ag.name}!`, ag.desc);
    D.saveJourney(state);
    return `Empresário ${ag.name} contratado!`;
  }

  function buyLifestyleItem(state, itemId) {
    const D = JD();
    const it = D.LIFESTYLE_ITEMS.find((x) => x.id === itemId);
    if (!it) return "Item inválido.";
    if (state.finances.ownedItems.includes(it.id)) return "Você já possui este item.";
    if (state.finances.balance < it.price) return "Saldo insuficiente.";
    recordFinance(state, "compra", `Compra: ${it.name}`, -it.price);
    state.finances.ownedItems.push(it.id);
    if (it.category === "moradia") state.finances.activeHousing = it.id;
    if (it.category === "veiculo") state.finances.activeCar = it.id;
    state.athlete.morale = D.clamp(state.athlete.morale + it.moraleBonus, 0, 100);
    D.saveJourney(state);
    return `Você adquiriu: ${it.name}! (+${it.moraleBonus} Moral)`;
  }

  function helpFamily(state) {
    const D = JD();
    const amt = Math.min(2000, Math.max(400, Math.round(state.finances.balance * 0.2)));
    if (state.finances.balance < 400) return "Saldo insuficiente para enviar ajuda financeira agora.";
    recordFinance(state, "familia", "Ajuda financeira para a família", -amt);
    state.athlete.morale = D.clamp(state.athlete.morale + 10, 0, 100);
    state.reputation.varzea = D.clamp(state.reputation.varzea + 2, 0, 100);
    D.saveJourney(state);
    return `Você enviou ${formatMoney(amt)} para sua família! (+10 Moral)`;
  }

  function maybeSpawnLifeEvent(state) {
    if (state.pendingEvent) return;
    const events = [
      {
        id: "ev_interview",
        title: "Entrevista para TV local",
        desc: "Um repórter esportivo pergunta qual é seu grande sonho no futsal brasileiro.",
        choices: [
          { id: "c1", label: "Focar no clube atual e agradecer à torcida (+Confiança, +Rep. Pro)", eff: { trust: 5, pro: 3, morale: 3 } },
          { id: "c2", label: "Falar das raízes na várzea e dos amigos do bairro (+Rep. Várzea, +Moral)", eff: { varzea: 5, morale: 5 } }
        ]
      },
      {
        id: "ev_coach",
        title: "Conversa com o Treinador",
        desc: "O treinador chama você após o treino e pede mais comprometimento na marcação.",
        choices: [
          { id: "c1", label: "Aceitar o desafio e treinar dobrado (+Confiança, -Energia)", eff: { trust: 7, fitness: -10, pro: 2 } },
          { id: "c2", label: "Argumentar que rende mais solto no ataque (-Confiança, +Moral)", eff: { trust: -4, morale: 4 } }
        ]
      },
      {
        id: "ev_locker",
        title: "Clima no Vestiário",
        desc: "Um veterano do elenco convida o grupo para um churrasco de integração após o jogo.",
        choices: [
          { id: "c1", label: "Comparecer e fortalecer o grupo (R$ 150, +Moral, +Confiança)", eff: { money: -150, morale: 8, trust: 3 } },
          { id: "c2", label: "Ficar em casa descansando (+Energia)", eff: { fitness: 12 } }
        ]
      }
    ];
    state.pendingEvent = events[JD().randInt(0, events.length - 1)];
  }

  function resolveLifeEvent(state, choiceId) {
    const D = JD();
    if (!state.pendingEvent) return "";
    const ch = state.pendingEvent.choices.find((c) => c.id === choiceId);
    if (!ch) return "";
    const e = ch.eff || {};
    if (e.trust) state.athlete.coachTrust = D.clamp(state.athlete.coachTrust + e.trust, 0, 100);
    if (e.morale) state.athlete.morale = D.clamp(state.athlete.morale + e.morale, 0, 100);
    if (e.fitness) state.athlete.fitness = D.clamp(state.athlete.fitness + e.fitness, 5, 100);
    if (e.pro) state.reputation.pro = D.clamp(state.reputation.pro + e.pro, 0, 100);
    if (e.varzea) state.reputation.varzea = D.clamp(state.reputation.varzea + e.varzea, 0, 100);
    if (e.money) recordFinance(state, "social", state.pendingEvent.title, e.money);
    state.pendingEvent = null;
    updateRoleAndGoals(state);
    D.saveJourney(state);
    return `Escolha registrada: ${ch.label}`;
  }

  function checkSelecaoCallup(state) {
    if (state.selecaoCallup) return;
    const a = state.athlete;
    if (a.ovr >= 83 && state.reputation.pro >= 72 && Math.random() < 0.30) {
      const opps = ["Seleção Sul-Americana", "Combinado Nacional", "Desafio Verde e Amarelo"];
      state.selecaoCallup = {
        date: addDays(state.currentDate, 3),
        opponent: opps[JD().randInt(0, opps.length - 1)]
      };
      addNews(
        state,
        "SELEÇÃO",
        `CONVOCADO! ${a.nickname} é chamado para a Seleção Brasileira de Futsal!`,
        `Pelo grande momento no ${state.club.name}, o atleta defenderá a Amarelinha em amistoso nacional!`
      );
      if (window.FM.UI && window.FM.UI.showEventScreen) {
        window.FM.UI.showEventScreen({
          kind: "award",
          kicker: "SELEÇÃO BRASILEIRA DE FUTSAL",
          club: state.club,
          title: `${a.nickname} CONVOCADO!`,
          subtitle: `Você foi chamado para vestir a camisa da Seleção Brasileira de Futsal!`,
          highlight: `OVR ${a.ovr} · Rep. Pro ${state.reputation.pro}`,
          cta: "Orgulho Nacional!"
        });
      }
    }
  }

  function processMonthlyFinances(state) {
    const D = JD();
    const ym = (state.currentDate || "2026-03-01").slice(0, 7);
    if (state.lastFinanceMonth === ym) return;
    state.lastFinanceMonth = ym;

    // Salário mensal
    if (state.contract.salary > 0) {
      recordFinance(state, "salario", `Salário mensal (${state.club.short})`, state.contract.salary);
    }
    // Patrocínios
    (state.finances.sponsors || []).forEach((sp) => {
      recordFinance(state, "patrocinio", `Patrocínio: ${sp.name}`, sp.monthlyPay);
    });
    // Despesas fixas (moradia + alimentação + transporte + empresário + preparo)
    let fixedCost = 550; // Alimentação e transporte básico
    (state.finances.ownedItems || []).forEach((id) => {
      const it = D.LIFESTYLE_ITEMS.find((x) => x.id === id);
      if (it && (it.id === state.finances.activeHousing || it.id === state.finances.activeCar || it.category === "preparo")) {
        fixedCost += it.monthlyCost;
      }
    });
    fixedCost += state.agent.monthlyCost || 0;
    recordFinance(state, "despesas", "Despesas mensais (moradia, alimentação, empresário)", -fixedCost);

    if (state.contract.monthsLeft > 0) state.contract.monthsLeft -= 1;
  }

  function advanceDay(state) {
    const D = JD();
    state.currentDate = addDays(state.currentDate, 1);
    state.trainedToday = false;
    const a = state.athlete;
    if (a.injuredDays > 0) a.injuredDays -= 1;
    let rec = 11;
    (state.finances.ownedItems || []).forEach((id) => {
      const it = D.LIFESTYLE_ITEMS.find((x) => x.id === id);
      if (it && it.recoveryBonus) rec += Math.round(it.recoveryBonus * 0.4);
    });
    a.fitness = D.clamp(a.fitness + rec, 0, 100);
    processMonthlyFinances(state);

    // Se todas as partidas terminaram, mantém na Janela de Transferências até o jogador escolher clube ou ficar
    const nextFx = state.fixtures.find((f) => !f.played);
    if (!nextFx && !state.transferWindowOpen) {
      openEndOfSeasonWindow(state);
    }

    if (Math.random() < 0.16) maybeSpawnLifeEvent(state);
    if ((state.extrasInvites || []).length === 0) generateExtrasInvites(state);
    D.saveJourney(state);
  }

  function advanceToNextFixture(state) {
    const nextFx = state.fixtures.find((f) => !f.played);
    if (!nextFx) {
      advanceDay(state);
      return;
    }
    let guard = 0;
    while (state.currentDate < nextFx.date && guard < 20) {
      advanceDay(state);
      guard++;
    }
  }

  window.FM.JourneyEngine = {
    createNewJourney,
    doTraining,
    doRest,
    getAttrUpgradeCost,
    upgradeAttribute,
    unlockSkill,
    startOfficialMatch,
    applyMatchTacticalMove,
    resolveMatchMoment,
    advanceMatchMoment,
    simulateRestOfOfficialMatch,
    playExtraMatch,
    requestAgentSearch,
    acceptTransferOffer,
    stayAtClubAndStartNewSeason,
    negotiateRenewal,
    hireAgent,
    buyLifestyleItem,
    helpFamily,
    resolveLifeEvent,
    advanceDay,
    advanceToNextFixture,
    formatDateBR,
    formatMoney
  };
})();
