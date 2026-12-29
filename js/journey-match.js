window.FM = window.FM || {};

(function () {
  const MODES = {
    rapida: { id: "rapida", label: "Rápida", desc: "3 lances decisivos + simulação ágil", targetMoments: 3, allowChains: false },
    casual: { id: "casual", label: "Casual", desc: "6 momentos importantes da partida", targetMoments: 6, allowChains: true },
    imersiva: { id: "imersiva", label: "Imersiva", desc: "9 situações + jogadas encadeadas", targetMoments: 9, allowChains: true }
  };

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  const TACTICAL_MOVES = {
    approach_pivot: {
      id: "approach_pivot",
      label: "Aproximar-se do pivô",
      effect: "+Passe / Tabela",
      actions: ["pass_key", "pass_safe", "hold_protect"],
      bonus: 0.075,
      relievesPressure: false,
      staminaCost: 2
    },
    open_wing: {
      id: "open_wing",
      label: "Abrir pela ala",
      effect: "+Drible / Cruzamento",
      actions: ["dribble", "dribble_shoot", "pass_key"],
      bonus: 0.07,
      relievesPressure: true,
      staminaCost: 2
    },
    attack_second_post: {
      id: "attack_second_post",
      label: "Atacar o segundo pau",
      effect: "+Finalização",
      actions: ["shoot_placed", "shoot_power", "dribble_shoot"],
      bonus: 0.085,
      relievesPressure: false,
      staminaCost: 3
    },
    infiltrate: {
      id: "infiltrate",
      label: "Fazer infiltração",
      effect: "+Chute / Quebra de linha",
      actions: ["shoot_placed", "shoot_power", "dribble", "dribble_shoot"],
      bonus: 0.075,
      relievesPressure: false,
      staminaCost: 3
    },
    drop_defend: {
      id: "drop_defend",
      label: "Recuar na marcação",
      effect: "+Desarme / Cobertura",
      actions: ["defend_tackle", "defend_anticipate", "defend_contain", "gk_save"],
      bonus: 0.085,
      relievesPressure: true,
      staminaCost: 2
    },
    find_space: {
      id: "find_space",
      label: "Procurar espaço livre",
      effect: "-Pressão / +Controle",
      actions: ["all"],
      bonus: 0.05,
      relievesPressure: true,
      staminaCost: 1
    }
  };

  function getTacticalMovesForSituation(sit, athlete) {
    if (!sit || sit.zone === "tiro_livre") return [];
    const pos = (athlete && athlete.pos) || "ALA";
    const zone = sit.zone || "ala_ataque";

    if (pos === "GK") {
      return [TACTICAL_MOVES.drop_defend, TACTICAL_MOVES.find_space];
    }
    if (zone === "meio_defesa" || zone === "area_defesa") {
      return [TACTICAL_MOVES.drop_defend, TACTICAL_MOVES.find_space, TACTICAL_MOVES.open_wing];
    }
    if (zone === "saida_bola") {
      return [TACTICAL_MOVES.find_space, TACTICAL_MOVES.open_wing, TACTICAL_MOVES.approach_pivot];
    }
    if (pos === "PIVO") {
      return [TACTICAL_MOVES.attack_second_post, TACTICAL_MOVES.find_space, TACTICAL_MOVES.infiltrate];
    }
    if (pos === "FIXO") {
      return [TACTICAL_MOVES.approach_pivot, TACTICAL_MOVES.find_space, TACTICAL_MOVES.drop_defend];
    }
    // ALA em zonas ofensivas
    return [TACTICAL_MOVES.open_wing, TACTICAL_MOVES.approach_pivot, TACTICAL_MOVES.attack_second_post, TACTICAL_MOVES.infiltrate];
  }

  function applyTacticalMove(state, moveId) {
    const m = state.liveMatch;
    if (!m || m.finished || m.showingReplay || !m.currentSituation) return false;
    if (m.selectedMove) return false;
    const move = TACTICAL_MOVES[moveId];
    if (!move) return false;

    m.selectedMove = move.id;
    m.moveMeta = move;
    m.moveAnimPending = true;
    m.stamina = clamp(m.stamina - (move.staminaCost || 2), 12, 100);
    if (move.relievesPressure) {
      if (m.currentSituation.pressure === "alta") m.currentSituation.pressure = "media";
      else if (m.currentSituation.pressure === "media") m.currentSituation.pressure = "baixa";
    }
    m.logs.unshift(`${m.minute}' — Movimentação tática: ${move.label} (${move.effect}).`);
    return true;
  }

  const DYNAMIC_EVENTS = [
    { id: "man_marking", title: "Marcação Individual em Você!", desc: "O técnico rival colocou um marcador colado na sua cola. Busque espaço ou tabela curta!", effect: "pressure_high" },
    { id: "high_press", title: "Adversário em Pressão Alta!", desc: "O rival subiu as linhas sufocando a saída — se escapar, abre contra-ataque!", effect: "pressure_high" },
    { id: "gk_out", title: "Goleiro Rival Fora de Posição!", desc: "O goleiro adversário está adiantado participando da saída. Chutes têm bônus de precisão!", effect: "shot_boost" },
    { id: "coach_shift", title: "Ajuste Tático do Treinador!", desc: "Seu técnico pediu mais liberdade para você flutuar pelo meio e criar jogadas.", effect: "playmaker_boost" },
    { id: "teammate_injury", title: "Companheiro Sente Lesão!", desc: "Um titular precisou sair mancando. A equipe conta ainda mais com sua liderança em quadra.", effect: "momentum_down" },
    { id: "crowd_boost", title: "Arquibancada Inflamada!", desc: "A torcida canta alto e empurra o time! Fôlego extra e confiança em alta.", effect: "crowd_boost" }
  ];

  function maybeSpawnDynamicEvent(m, athlete) {
    if (!m || m.mode === "rapida") return null;
    if (m.momentsPlayed < 1 || m.momentsPlayed % 2 !== 0) return null;
    if (Math.random() > 0.58) return null;
    const used = m.usedDynamicEvents || (m.usedDynamicEvents = {});
    const pool = DYNAMIC_EVENTS.filter((ev) => !used[ev.id]);
    if (pool.length === 0) return null;
    const ev = pick(pool);
    used[ev.id] = true;
    m.activeEvent = ev;

    if (ev.effect === "pressure_high") {
      m.pressure = "alta";
    } else if (ev.effect === "momentum_down") {
      m.momentum = clamp((m.momentum || 0) - 1, -3, 3);
    } else if (ev.effect === "crowd_boost") {
      m.momentum = clamp((m.momentum || 0) + 1, -3, 3);
      m.stamina = clamp((m.stamina || 70) + 6, 15, 100);
    }
    m.logs.unshift(`${m.minute}' — EVENTO: ${ev.title} ${ev.desc}`);
    return ev;
  }

  function computePositionRating(m, athlete) {
    const pos = (athlete && athlete.pos) || "ALA";
    const st = m.stats || createInitialStats();
    let r = 6.0;

    if (pos === "GK") {
      r += (m.saves || 0) * 0.72 + (st.passesCompleted || 0) * 0.14 + (st.recoveries || 0) * 0.35 - (m.oppScore || 0) * 0.22 - (st.turnovers || 0) * 0.35;
    } else if (pos === "FIXO") {
      r += (st.tackles || 0) * 0.55 + (st.recoveries || 0) * 0.42 + (st.passesCompleted || 0) * 0.18 + (st.keyPasses || 0) * 0.38 + (m.goals || 0) * 0.9 + (m.assists || 0) * 0.75 - (st.turnovers || 0) * 0.35 - (st.foulsCommitted || 0) * 0.28;
    } else if (pos === "PIVO") {
      r += (m.goals || 0) * 0.95 + (m.assists || 0) * 0.7 + (st.shotsOnTarget || 0) * 0.22 + (st.keyPasses || 0) * 0.35 + (st.foulsWon || 0) * 0.28 + (st.dribblesWon || 0) * 0.25 - (st.turnovers || 0) * 0.28 - (st.foulsCommitted || 0) * 0.22;
    } else {
      // ALA
      r += (m.goals || 0) * 0.9 + (m.assists || 0) * 0.78 + (st.dribblesWon || 0) * 0.34 + (st.keyPasses || 0) * 0.35 + (st.passesCompleted || 0) * 0.14 + (st.tackles || 0) * 0.38 + (st.recoveries || 0) * 0.28 + (st.foulsWon || 0) * 0.22 - (st.turnovers || 0) * 0.32 - (st.foulsCommitted || 0) * 0.22;
    }

    if (m.yellowCard) r -= 0.25;
    if (m.myScore > m.oppScore) r += 0.25;
    else if (m.myScore < m.oppScore) r -= 0.15;

    return clamp(Number(r.toFixed(1)), 3.2, 10.0);
  }

  const DEFENSE_CUES = {
    attack: [
      {
        id: "gk_rushing",
        text: "Leitura: goleiro rival adiantado fechando o chute forte — colocada ou passe no 2º pau abrem o gol!",
        favors: ["shoot_placed", "pass_key"],
        punishes: ["shoot_power"]
      },
      {
        id: "marker_passing_lane",
        text: "Leitura: fixo rival antecipando a linha de passe — drible curto ou finalização surpreendem!",
        favors: ["dribble", "dribble_shoot", "shoot_power"],
        punishes: ["pass_key"]
      },
      {
        id: "double_team_wing",
        text: "Leitura: dobra de marcação fechando seu drible — tabela de primeira ou passe rápido quebram a dobra!",
        favors: ["pass_key", "pass_safe"],
        punishes: ["dribble", "dribble_shoot"]
      },
      {
        id: "deep_block",
        text: "Leitura: defesa recuada congestionando a área — chute seco de bico ou proteção pra cavar falta!",
        favors: ["shoot_power", "hold_protect", "set_piece"],
        punishes: ["dribble_shoot"]
      },
      {
        id: "marker_off_balance",
        text: "Leitura: marcador chegou desequilibrado no 1×1 — finta curta ou giro limpo deixam ele no chão!",
        favors: ["dribble", "dribble_shoot", "shoot_placed"],
        punishes: ["pass_safe"]
      }
    ],
    defense: [
      {
        id: "attacker_head_down",
        text: "Leitura: atacante rival conduz de cabeça baixa — bote firme no tempo certo rouba a bola!",
        favors: ["defend_tackle"],
        punishes: ["defend_contain"]
      },
      {
        id: "telegraphed_pass",
        text: "Leitura: rival olhou duas vezes para o pivô — antecipar a linha de passe corta o ataque!",
        favors: ["defend_anticipate"],
        punishes: ["defend_tackle"]
      },
      {
        id: "fast_winger",
        text: "Leitura: ala rival muito rápido esperando o bote seco — cercar e fechar o corredor evita o drible!",
        favors: ["defend_contain", "defend_anticipate"],
        punishes: ["defend_tackle"]
      }
    ],
    gk: [
      {
        id: "shooter_power",
        text: "Leitura: batedor armou o pé para bomba no canto — reflexo rápido ou fechar o ângulo em X!",
        favors: ["gk_save"],
        punishes: ["pass_key"]
      },
      {
        id: "rival_open_back",
        text: "Leitura: adversário subiu demais deixando espaço atrás — encaixar e ligar o contra-ataque!",
        favors: ["gk_counter", "pass_key"],
        punishes: ["pass_safe"]
      }
    ]
  };

  function pickDefenseCue(sit, athletePos) {
    if (!sit || !Array.isArray(sit.options) || sit.options.length < 2) return null;
    const pool =
      athletePos === "GK"
        ? DEFENSE_CUES.gk
        : sit.zone === "meio_defesa" || sit.zone === "area_defesa"
        ? DEFENSE_CUES.defense
        : DEFENSE_CUES.attack;
    const actions = sit.options.map((o) => o.action);
    const matching = pool.filter(
      (c) =>
        c.favors.some((f) => actions.includes(f)) &&
        actions.some((a) => !c.favors.includes(a))
    );
    return matching.length > 0 ? pick(matching) : pick(pool);
  }

  function getModeConfig(modeId) {
    return MODES[modeId] || MODES.casual;
  }

  function createInitialStats() {
    return {
      shots: 0,
      shotsOnTarget: 0,
      passesCompleted: 0,
      passesAttempted: 0,
      keyPasses: 0,
      dribblesWon: 0,
      dribblesAttempted: 0,
      turnovers: 0,
      recoveries: 0,
      tackles: 0,
      saves: 0,
      foulsWon: 0,
      foulsCommitted: 0
    };
  }

  function buildSituation(m, athlete, chainType) {
    const pos = athlete.pos || "ALA";
    const opp = m.oppName;
    const min = m.minute;
    const diff = m.myScore - m.oppScore;
    const lateGame = min >= 33;
    const pressureLabel = m.pressure === "alta" ? "alta" : m.pressure === "baixa" ? "baixa" : "média";

    // --- JOGADAS ENCADEADAS (CONSEQUÊNCIA DIRETA DO LANCE ANTERIOR) ---
    if (chainType === "after_dribble") {
      return {
        id: "chain_after_dribble",
        min,
        zone: "area_ataque",
        side: "center",
        pressure: "media",
        isChain: true,
        tag: "SEQUÊNCIA · ESPAÇO ABERTO",
        title: "Marcador batido! Cara a cara com a área!",
        desc: `Você deixou o marcador para trás e entrou na zona de perigo contra o ${opp}. O goleiro sai fechando o ângulo e o companheiro acompanha no segundo pau.`,
        options: [
          { id: "finish_placed", label: "Bater colocado no canto aberto", action: "shoot_placed", primary: "finalizacao", secondary: "controle", skill: "chute_colocado", risk: "medio" },
          { id: "finish_bico", label: "Soltar o bico rápido antes do goleiro cair", action: "shoot_power", primary: "finalizacao", secondary: "aceleracao", skill: "bico", risk: "medio" },
          { id: "square_second_post", label: "Rolar para o companheiro no segundo pau", action: "pass_key", primary: "passe", secondary: "inteligencia", skill: "passe_primeira", risk: "baixo" }
        ]
      };
    }

    if (chainType === "rebound") {
      return {
        id: "chain_rebound",
        min,
        zone: "area_ataque",
        side: "center",
        pressure: "alta",
        isChain: true,
        tag: "SEQUÊNCIA · REBOTE",
        title: "Rebote vivo na pequena área!",
        desc: `A bola espirrou após a defesa do goleiro do ${opp} e sobrou limpa no seu pé com o zagueiro chegando de carrinho!`,
        options: [
          { id: "rebound_tap", label: "Finalizar de primeira no reflexo", action: "shoot_placed", primary: "finalizacao", secondary: "posicionamento", skill: "bico", risk: "baixo" },
          { id: "rebound_cut", label: "Dar um corte seco no zagueiro e empurrar", action: "dribble_shoot", primary: "drible", secondary: "controle", skill: "drible_rapido", risk: "alto" },
          { id: "rebound_layoff", label: "Ajeitar de primeira para quem vem de trás", action: "pass_key", primary: "passe", secondary: "inteligencia", skill: "passe_primeira", risk: "baixo" }
        ]
      };
    }

    if (chainType === "corner") {
      return {
        id: "chain_corner",
        min,
        zone: "ala_ataque",
        side: "right",
        pressure: "media",
        isChain: true,
        tag: "SEQUÊNCIA · ESCANTEIO",
        title: "Escanteio ensaiado a favor!",
        desc: `Jogada treinada na semana contra o ${opp}. O marcador piscou e abriu uma janela na entrada da área.`,
        options: [
          { id: "corner_volley", label: "Chute seco de primeira na entrada da área", action: "shoot_power", primary: "finalizacao", secondary: "controle", skill: "chute_colocado", risk: "medio" },
          { id: "corner_second_post", label: "Cruzar forte para o desvio no segundo pau", action: "pass_key", primary: "passe", secondary: "posicionamento", skill: "passe_primeira", risk: "medio" },
          { id: "corner_keep", label: "Tocar curto e recomeçar a pressão", action: "pass_safe", primary: "passe", secondary: "inteligencia", skill: "visao_jogo", risk: "baixo" }
        ]
      };
    }

    if (chainType === "ten_meter_fk") {
      return {
        id: "chain_ten_meter",
        min,
        zone: "tiro_livre",
        side: "center",
        pressure: "baixa",
        isChain: true,
        tag: "TIRO LIVRE DIRETO · 10 METROS",
        title: "Estouro de faltas! Tiro livre direto sem barreira!",
        desc: `O ${opp} estourou o limite de faltas coletivas! A quadra silencia: só você e o goleiro adversário na marca dos 10 metros.`,
        options: [
          { id: "fk_placed", label: "Chapada colocada no ângulo", action: "set_piece", primary: "finalizacao", secondary: "controle", skill: "bola_parada", risk: "medio" },
          { id: "fk_bico", label: "Bomba de bico rasteira no cantinho", action: "set_piece", primary: "finalizacao", secondary: "forca", skill: "bico", risk: "medio" },
          { id: "fk_fake", label: "Fintar o goleiro e tirar do alcance", action: "set_piece", primary: "controle", secondary: "inteligencia", skill: "chute_colocado", risk: "alto" }
        ]
      };
    }

    // --- SITUAÇÕES DE GOLEIRO (GK) ---
    if (pos === "GK") {
      const gkPool = [
        {
          id: "gk_one_on_one",
          min,
          zone: "area_defesa",
          side: "center",
          pressure: "alta",
          tag: "DUELO 1x1 · DEFESA",
          title: "Pivô adversário cara a cara!",
          desc: `O atacante do ${opp} girou limpo e vem livre em velocidade na sua direção. Pressão ${pressureLabel}.`,
          options: [
            { id: "gk_rush", label: "Fechar o ângulo em X saindo rápido", action: "gk_save", primary: "posicionamento", secondary: "reflexos", skill: null, risk: "medio" },
            { id: "gk_hold", label: "Esperar o último instante no reflexo", action: "gk_save", primary: "reflexos", secondary: "inteligencia", skill: null, risk: "medio" },
            { id: "gk_dive", label: "Antecipar o canto dominante do batedor", action: "gk_save", primary: "inteligencia", secondary: "reflexos", skill: "visao_jogo", risk: "alto" }
          ]
        },
        {
          id: "gk_long_shot",
          min,
          zone: "area_defesa",
          side: "center",
          pressure: "media",
          tag: "CHUTE DE MÉDIA DISTÂNCIA",
          title: "Bomba desviada no meio da quadra!",
          desc: `O ala do ${opp} puxou para o meio e soltou uma pancada com trânsito na frente da área.`,
          options: [
            { id: "gk_reflex", label: "Espalmar no reflexo para a linha de fundo", action: "gk_save", primary: "reflexos", secondary: "forca", skill: null, risk: "baixo" },
            { id: "gk_catch", label: "Encaixar firme para ligar contra-ataque rápido", action: "gk_counter", primary: "controle", secondary: "reflexos", skill: "passe_primeira", risk: "alto" }
          ]
        },
        {
          id: "gk_build_up",
          min,
          zone: "saida_bola",
          side: "center",
          pressure: m.pressure,
          tag: "SAÍDA DE BOLA",
          title: "Reposição rápida com o rival aberto!",
          desc: `Você segurou a bola e viu seu ala disparando livre nas costas da marcação do ${opp}.`,
          options: [
            { id: "gk_throw_counter", label: "Lançamento longo com a mão na medida", action: "pass_key", primary: "passe", secondary: "inteligencia", skill: "visao_jogo", risk: "medio" },
            { id: "gk_short_safe", label: "Sair curto com o fixo sem correr risco", action: "pass_safe", primary: "passe", secondary: "controle", skill: null, risk: "baixo" },
            { id: "gk_advance", label: "Avançar como goleiro-linha para criar superioridade", action: "pass_key", primary: "controle", secondary: "passe", skill: "passe_primeira", risk: "alto" }
          ]
        },
        {
          id: "gk_crunch",
          min,
          zone: "area_defesa",
          side: "center",
          pressure: "alta",
          tag: lateGame ? "RETA FINAL · PRESSÃO TOTAL" : "BLITZ ADVERSÁRIA",
          title: lateGame ? "Goleiro-linha rival nos minutos finais!" : "Sequência de finalizações na sua área!",
          desc: `${opp} roda a bola rápido no perímetro buscando o chute no segundo pau!`,
          options: [
            { id: "gk_slide", label: "Deslocamento lateral rápido e defesa à queima-roupa", action: "gk_save", primary: "reflexos", secondary: "posicionamento", skill: null, risk: "medio" },
            { id: "gk_intercept", label: "Cortar o passe atravessado no segundo pau", action: "defend_anticipate", primary: "posicionamento", secondary: "inteligencia", skill: "visao_jogo", risk: "alto" },
            { id: "gk_empty_net", label: "Interceptar e bater de quadra a quadra!", action: "shoot_power", primary: "passe", secondary: "finalizacao", skill: "chute_colocado", risk: "alto" }
          ]
        }
      ];
      const gkSit = pick(gkPool);
      gkSit.defenseCue = pickDefenseCue(gkSit, pos);
      return gkSit;
    }

    // --- SITUAÇÕES CONTEXTUAIS DE LINHA (ALA / PIVO / FIXO) ---
    const pool = [];

    // 1. Ala direita com marcador se aproximando (pivô + segundo pau)
    pool.push({
      id: "wing_right_decision",
      min,
      zone: "ala_ataque",
      side: "right",
      pressure: "media",
      weight: pos === "ALA" ? 3 : 2,
      tag: "ALA DIREITA · ATAQUE POSICIONAL",
      title: "Bola na ala direita com marcador fechando!",
      desc: `Você recebe pela direita contra o ${opp}. O pivô se movimenta pedindo parede, o marcador encurta o espaço e um companheiro surge livre no segundo pau.`,
      options: [
        { id: "wing_dribble", label: "Tentar o drible no 1x1 para quebrar a linha", action: "dribble", primary: "drible", secondary: "aceleracao", skill: "drible_rapido", risk: "alto" },
        { id: "wing_pivot_wall", label: "Tocar no pivô e fazer tabela rápida", action: "pass_key", primary: "passe", secondary: "inteligencia", skill: "passe_primeira", risk: "medio" },
        { id: "wing_cross_second", label: "Cruzar rasteiro para o segundo pau", action: "pass_key", primary: "passe", secondary: "posicionamento", skill: "visao_jogo", risk: "medio" },
        { id: "wing_shoot", label: "Puxar pro meio e finalizar direto", action: "shoot_placed", primary: "finalizacao", secondary: "controle", skill: "chute_colocado", risk: "medio" }
      ]
    });

    // 2. De costas para o gol (especialmente forte para Pivô, mas ocorre para todos)
    pool.push({
      id: "back_to_goal",
      min,
      zone: "pivo_area",
      side: "center",
      pressure: "alta",
      weight: pos === "PIVO" ? 4 : 1,
      tag: "DE COSTAS PARA O GOL",
      title: "Recebeu de costas colado no fixo rival!",
      desc: `Passe firme no seu pé dentro da quadra de ataque do ${opp}. O fixo está colado nas suas costas e o ala passa em velocidade pela esquerda.`,
      options: [
        { id: "pivot_spin_shoot", label: "Fazer o giro rápido e bater de bico", action: "shoot_power", primary: "forca", secondary: "finalizacao", skill: "bico", risk: "alto" },
        { id: "pivot_wall_pass", label: "Fazer a parede de primeira para o ala", action: "pass_key", primary: "passe", secondary: "controle", skill: "passe_primeira", risk: "baixo" },
        { id: "pivot_protect_foul", label: "Proteger com o corpo e buscar a falta", action: "hold_protect", primary: "forca", secondary: "controle", skill: null, risk: "baixo" },
        { id: "pivot_feint", label: "Fintar o giro para um lado e sair pelo outro", action: "dribble", primary: "drible", secondary: "controle", skill: "drible_rapido", risk: "medio" }
      ]
    });

    // 3. Infiltração no espaço vazio
    pool.push({
      id: "infiltration_space",
      min,
      zone: "area_ataque",
      side: "left",
      pressure: "baixa",
      weight: pos === "ALA" || pos === "PIVO" ? 3 : 2,
      tag: "INFILTRAÇÃO · LINHA DE PASSE",
      title: "Espaço aberto nas costas da defesa!",
      desc: `A marcação do ${opp} desencaixou na troca! Você infiltra pelo corredor esquerdo e recebe passe limpo na corrida.`,
      options: [
        { id: "inf_first_time", label: "Finalizar de primeira no canto oposto", action: "shoot_placed", primary: "finalizacao", secondary: "posicionamento", skill: "chute_colocado", risk: "medio" },
        { id: "inf_control_dribble", label: "Dominar tirando do goleiro no drible", action: "dribble_shoot", primary: "controle", secondary: "drible", skill: "drible_rapido", risk: "alto" },
        { id: "inf_assist", label: "Achar o companheiro chegando livre no meio", action: "pass_key", primary: "passe", secondary: "inteligencia", skill: "visao_jogo", risk: "baixo" }
      ]
    });

    // 4. Transição / Contra-ataque em velocidade
    pool.push({
      id: "fast_counter",
      min,
      zone: "meio_ataque",
      side: "center",
      pressure: "baixa",
      weight: 3,
      tag: "CONTRA-ATAQUE 3x2",
      title: "Contra-ataque em superioridade numérica!",
      desc: `Bola recuperada! Você dispara em velocidade pelo meio com superioridade 3 contra 2 diante da defesa desorganizada do ${opp}.`,
      options: [
        { id: "cnt_drive_shoot", label: "Carregar na velocidade e soltar o chute", action: "shoot_power", primary: "velocidade", secondary: "finalizacao", skill: "bico", risk: "medio" },
        { id: "cnt_through_pass", label: "Pifar o ala na passada em profundidade", action: "pass_key", primary: "passe", secondary: "inteligencia", skill: "visao_jogo", risk: "baixo" },
        { id: "cnt_dribble_last", label: "Encarar o último defensor no drible curto", action: "dribble", primary: "drible", secondary: "aceleracao", skill: "drible_rapido", risk: "alto" }
      ]
    });

    // 5. Pressão defensiva / desarme
    pool.push({
      id: "defensive_press",
      min,
      zone: "meio_defesa",
      side: "center",
      pressure: "alta",
      weight: pos === "FIXO" ? 4 : 2,
      tag: "MARCAÇÃO · TRANSIÇÃO DEFENSIVA",
      title: "Adversário conduzindo em direção à sua área!",
      desc: `O camisa 10 do ${opp} acelera pelo corredor central tentando quebrar sua linha defensiva. Seus companheiros recompõem atrás.`,
      options: [
        { id: "def_tackle", label: "Dar o bote firme no tempo exato", action: "defend_tackle", primary: "marcacao", secondary: "forca", skill: "marcacao_ind", risk: "medio" },
        { id: "def_anticipate", label: "Cercar e antecipar a linha de passe", action: "defend_anticipate", primary: "inteligencia", secondary: "posicionamento", skill: "visao_jogo", risk: "baixo" },
        { id: "def_force_wing", label: "Direcionar para a linha lateral sem fazer falta", action: "defend_contain", primary: "posicionamento", secondary: "velocidade", skill: null, risk: "baixo" }
      ]
    });

    // 6. Saída sob pressão alta (especialmente forte para Fixo)
    pool.push({
      id: "build_under_press",
      min,
      zone: "saida_bola",
      side: "center",
      pressure: "alta",
      weight: pos === "FIXO" ? 4 : 2,
      tag: "PRESSÃO ALTA RIVAL",
      title: "Saída de bola sufocada na quadra de defesa!",
      desc: `${opp} subiu as linhas marcando pressão individual! Dois marcadores fecham suas opções perto da sua área.`,
      options: [
        { id: "build_vertical", label: "Passe vertical rasgando a pressão no pivô", action: "pass_key", primary: "passe", secondary: "inteligencia", skill: "visao_jogo", risk: "alto" },
        { id: "build_escape_dribble", label: "Sair da pressão no drible curto", action: "dribble", primary: "controle", secondary: "drible", skill: "drible_rapido", risk: "alto" },
        { id: "build_safe_reset", label: "Recuar seguro no goleiro e abrir espaço", action: "pass_safe", primary: "controle", secondary: "passe", skill: null, risk: "baixo" }
      ]
    });

    // 7. Cara a cara com o goleiro
    pool.push({
      id: "one_on_one_gk",
      min,
      zone: "area_ataque",
      side: "center",
      pressure: "media",
      weight: pos === "PIVO" || pos === "ALA" ? 3 : 1,
      tag: "CHANCE CLARA DE GOL",
      title: "Cara a cara com o goleiro rival!",
      desc: `Passe magistral do seu companheiro! Você domina livre na entrada da área do ${opp} e o goleiro avança rapidamente.`,
      options: [
        { id: "one_chip_placed", label: "Tocar colocado tirando do alcance", action: "shoot_placed", primary: "finalizacao", secondary: "controle", skill: "chute_colocado", risk: "medio" },
        { id: "one_bico", label: "Bico seco no cantinho baixo", action: "shoot_power", primary: "finalizacao", secondary: "aceleracao", skill: "bico", risk: "medio" },
        { id: "one_dribble_gk", label: "Driblar o goleiro e empurrar pro gol vazio", action: "dribble_shoot", primary: "drible", secondary: "controle", skill: "drible_rapido", risk: "alto" },
        { id: "one_pass_tapin", label: "Rolar pro lado pro companheiro livre", action: "pass_key", primary: "passe", secondary: "inteligencia", skill: "passe_primeira", risk: "baixo" }
      ]
    });

    // 8. Minutos finais com placar apertado
    if (lateGame && Math.abs(diff) <= 1) {
      pool.push({
        id: "late_crunch_time",
        min,
        zone: diff < 0 ? "area_ataque" : "meio_defesa",
        side: "center",
        pressure: "alta",
        weight: 5,
        tag: "MINUTOS FINAIS · PLACAR APERTADO",
        title: diff < 0 ? "Tudo ou nada com goleiro-linha!" : "Segurar a pressão nos segundos finais!",
        desc:
          diff < 0
            ? `Placar ${m.myScore} x ${m.oppScore} contra o ${opp}! Seu time está no 5x4 com goleiro-linha rodando a bola no limite!`
            : `Placar ${m.myScore} x ${m.oppScore}! O ${opp} vem com goleiro-linha no desespero buscando o gol no fim!`,
        options:
          diff < 0
            ? [
                { id: "crunch_shot", label: "Chamar a responsabilidade e bater pro gol!", action: "shoot_power", primary: "finalizacao", secondary: "inteligencia", skill: "bico", risk: "alto" },
                { id: "crunch_assist", label: "Achar o passe mortal no segundo pau!", action: "pass_key", primary: "passe", secondary: "inteligencia", skill: "visao_jogo", risk: "medio" },
                { id: "crunch_dribble", label: "Quebrar a marcação no 1x1!", action: "dribble", primary: "drible", secondary: "velocidade", skill: "drible_rapido", risk: "alto" }
              ]
            : [
                { id: "crunch_block", label: "Fechar o chute e travar a finalização!", action: "defend_tackle", primary: "marcacao", secondary: "posicionamento", skill: "marcacao_ind", risk: "medio" },
                { id: "crunch_steal_empty", label: "Antecipar o passe e chutar no gol vazio!", action: "defend_anticipate", primary: "inteligencia", secondary: "velocidade", skill: "visao_jogo", risk: "alto" },
                { id: "crunch_hold", label: "Recuperar e gastar o relógio com segurança", action: "hold_protect", primary: "controle", secondary: "resistencia", skill: null, risk: "baixo" }
              ]
      });
    }

    // Filtra para evitar repetir o mesmo id imediatamente
    const filtered = pool.filter((s) => s.id !== m.lastSituationId);
    const weighted = [];
    (filtered.length > 0 ? filtered : pool).forEach((item) => {
      const w = item.weight || 2;
      for (let i = 0; i < w; i++) weighted.push(item);
    });
    const chosen = pick(weighted);
    chosen.defenseCue = pickDefenseCue(chosen, pos);
    return chosen;
  }

  function computeActionScore(state, m, sit, opt) {
    const a = state.athlete;
    const attrs = a.attrs || {};
    const primaryVal = attrs[opt.primary] || 58;
    const secondaryVal = attrs[opt.secondary] || 58;
    const decisionVal = attrs.inteligencia || 58;
    const effectiveAttr = primaryVal * 0.60 + secondaryVal * 0.25 + decisionVal * 0.15;

    // Pé dominante
    let footMod = 0;
    if (sit.side === "right" && opt.action === "shoot_placed") {
      footMod = a.foot === "Esquerdo" ? 0.045 : -0.02;
    } else if (sit.side === "left" && opt.action === "shoot_placed") {
      footMod = a.foot === "Direito" ? 0.045 : -0.02;
    }

    // Fadiga em quadra
    const stamina = m.stamina;
    const fatiguePenalty = stamina < 68 ? ((68 - stamina) / 100) * (0.32 - ((attrs.resistencia || 58) / 480)) : 0;

    // Pressão dos marcadores
    const pressurePenalty = sit.pressure === "alta" ? 0.08 : sit.pressure === "media" ? 0.035 : -0.025;

    // Leitura defensiva (criatividade / explorar a brecha real da jogada)
    let readMod = 0;
    const cue = sit.defenseCue;
    if (cue) {
      if (Array.isArray(cue.favors) && cue.favors.includes(opt.action)) {
        readMod = 0.11;
      } else if (Array.isArray(cue.punishes) && cue.punishes.includes(opt.action)) {
        readMod = -0.12;
      }
    }

    // Anti-repetição / Improviso criativo: repetir a mesma ação torna você previsível
    let creativityMod = 0;
    const recent = m.recentActions || [];
    if (recent.length > 0 && recent[0] === opt.action) {
      creativityMod = recent[1] === opt.action ? -0.18 : -0.11;
    } else if (recent.length >= 1 && !recent.slice(0, 2).includes(opt.action)) {
      creativityMod = m.moveMeta ? 0.065 : 0.03; // Variar jogada + movimentação tática = combo criativo!
    }

    // Habilidade especial + fase/sequência + moral + momento + estratégia + diferença de OVR
    const skillBonus = opt.skill && Array.isArray(a.skills) && a.skills.includes(opt.skill) ? 0.11 : 0;
    const streakBonus = Math.min(0.06, (state.streak || 0) * 0.02);
    const moraleMod = ((a.morale || 65) - 65) * 0.002;
    const momentumMod = (m.momentum || 0) * 0.02;
    const oppMod = ((m.oppOvr || 72) - (a.ovr || 65)) * 0.0085;
    const riskMod = opt.risk === "alto" ? -0.065 : opt.risk === "baixo" ? 0.05 : 0;

    // Bônus da movimentação tática escolhida antes da ação
    let moveMod = 0;
    if (m.moveMeta) {
      const acts = m.moveMeta.actions || [];
      if (acts.includes("all") || acts.includes(opt.action)) {
        moveMod = m.moveMeta.bonus || 0.065;
      } else {
        moveMod = 0.01;
      }
    }

    // Bônus de evento dinâmico ativo
    let eventMod = 0;
    if (m.activeEvent) {
      if (m.activeEvent.effect === "shot_boost" && (opt.action === "shoot_placed" || opt.action === "shoot_power")) {
        eventMod = 0.11;
      } else if (m.activeEvent.effect === "playmaker_boost" && (opt.action === "pass_key" || opt.action === "dribble")) {
        eventMod = 0.06;
      }
    }

    const raw =
      0.38 +
      (effectiveAttr - 62) * 0.0095 +
      footMod +
      moveMod +
      readMod +
      creativityMod +
      eventMod +
      skillBonus +
      streakBonus +
      moraleMod +
      momentumMod -
      fatiguePenalty -
      pressurePenalty -
      oppMod +
      riskMod;

    return clamp(raw, 0.10, 0.85);
  }

  function simulateBackgroundAction(m) {
    // Acontecimentos entre os momentos do atleta para placar e faltas realistas de futsal
    const oppStrength = (m.oppOvr || 72) / 150;
    const myBonus = m.momentum * 0.03;
    const roll = Math.random();

    if (roll < 0.15 + Math.max(0, myBonus)) {
      m.myScore += 1;
      m.possession = "opp";
      m.logs.unshift(`${Math.max(1, m.minute - 1)}' — Gol do ${m.myTeamName}! Seu companheiro aproveitou a jogada coletiva.`);
    } else if (roll < 0.29 + oppStrength * 0.15) {
      m.oppScore += 1;
      m.possession = "my";
      m.logs.unshift(`${Math.max(1, m.minute - 1)}' — ${m.oppName} marca em jogada trabalhada na quadra.`);
    } else if (roll < 0.44) {
      if (Math.random() < 0.5) {
        m.oppFouls = Math.min(6, m.oppFouls + 1);
        m.logs.unshift(`${Math.max(1, m.minute - 1)}' — Falta coletiva do ${m.oppName} (${m.oppFouls}ª falta no tempo).`);
      } else {
        m.myFouls = Math.min(6, m.myFouls + 1);
        m.logs.unshift(`${Math.max(1, m.minute - 1)}' — Seu time comete falta na marcação (${m.myFouls}ª falta).`);
      }
    }
  }

  function startMatch(state, fx, isSelecao, modeId) {
    const mode = getModeConfig(modeId || state.preferredMatchMode || "casual");
    state.preferredMatchMode = mode.id;

    const a = state.athlete;
    const minutes =
      a.roleStatus === "Titular" || isSelecao
        ? randInt(28, 38)
        : a.roleStatus === "Rotação"
        ? randInt(16, 26)
        : randInt(8, 15);

    const startMinute = Math.max(2, 40 - minutes + randInt(0, 3));
    const initMy = startMinute > 8 ? randInt(0, 1) : 0;
    const initOpp = startMinute > 8 ? randInt(0, 1) : 0;

    const m = {
      engineVersion: 2,
      mode: mode.id,
      modeLabel: mode.label,
      allowChains: mode.allowChains,
      targetMoments: mode.targetMoments,
      fixtureId: fx.id,
      isSelecao: Boolean(isSelecao),
      myTeamName: isSelecao ? "Seleção Brasileira" : state.club.name,
      myTeamLogo: isSelecao ? "" : state.club.logo,
      oppName: fx.opponentName,
      oppLogo: fx.opponentLogo || "",
      oppOvr: fx.opponentOvr || 72,
      myScore: initMy,
      oppScore: initOpp,
      minute: Math.min(6, startMinute),
      half: 1,
      possession: "my",
      myFouls: 0,
      oppFouls: 0,
      stamina: clamp(a.fitness || 85, 25, 100),
      momentum: 0,
      pressure: (fx.opponentOvr || 72) >= (a.ovr || 65) + 4 ? "alta" : "media",
      minutes,
      momentIdx: 0,
      momentsPlayed: 0,
      lastSituationId: null,
      currentSituation: null,
      nextChain: null,
      selectedMove: null,
      moveMeta: null,
      moveAnimPending: false,
      lastMinigameMoment: -99,
      activeEvent: null,
      usedDynamicEvents: {},
      recentActions: [],
      yellowCard: false,
      lateGoalScored: false,
      // Compatibilidade com campos antigos + novas estatísticas detalhadas
      goals: 0,
      assists: 0,
      tackles: 0,
      saves: 0,
      fouls: 0,
      stats: createInitialStats(),
      rating: 6.0,
      showingReplay: false,
      lastPlay: null,
      pendingFinish: false,
      logs: [
        `Início de partida (${mode.label})! ${a.nickname} entra em quadra (${a.roleStatus} · ${minutes} min previstos).`
      ],
      finished: false
    };

    m.currentSituation = buildSituation(m, a, null);
    m.lastSituationId = m.currentSituation.id;
    return m;
  }

  function resolveOption(state, optionId, minigameResult) {
    const m = state.liveMatch;
    if (!m || m.finished || m.showingReplay || !m.currentSituation) return null;

    const sit = m.currentSituation;
    const opt = sit.options.find((o) => o.id === optionId) || sit.options[0];
    const a = state.athlete;
    const st = m.stats || (m.stats = createInitialStats());

    const mgBonus =
      minigameResult && typeof minigameResult.bonus === "number"
        ? clamp(minigameResult.bonus, -0.15, 0.18)
        : 0;
    if (minigameResult) {
      m.lastMinigameMoment = m.momentsPlayed;
    }

    const prob = clamp(computeActionScore(state, m, sit, opt) + mgBonus, 0.08, 0.88);
    const wasPredictable = Array.isArray(m.recentActions) && m.recentActions[0] === opt.action;
    const wasSmartRead = sit.defenseCue && Array.isArray(sit.defenseCue.favors) && sit.defenseCue.favors.includes(opt.action);
    if (!Array.isArray(m.recentActions)) m.recentActions = [];
    m.recentActions.unshift(opt.action);
    if (m.recentActions.length > 3) m.recentActions.length = 3;
    const roll = Math.random();
    const margin = prob - roll; // > 0 sucesso; quanto maior, mais limpo; < 0 erro/bloqueio

    let outcome = "pass_completed";
    let banner = "JOGADA CONCLUÍDA";
    let logText = "";
    let success = margin >= 0;
    let counterGoal = false;
    let ratingDelta = 0;
    let playKind = "safe";
    let nextChain = null;

    // --- RESOLUÇÃO RICA DE CONSEQUÊNCIAS POR TIPO DE AÇÃO ---
    if (opt.action === "shoot_placed" || opt.action === "shoot_power" || opt.action === "set_piece" || opt.action === "dribble_shoot") {
      playKind = "goal";
      st.shots += 1;
      if (opt.action === "dribble_shoot") st.dribblesAttempted += 1;

      if (margin >= 0.13) {
        outcome = "goal";
        m.myScore += 1;
        m.goals += 1;
        if (m.minute >= 34) m.lateGoalScored = true;
        st.shotsOnTarget += 1;
        if (opt.action === "dribble_shoot") st.dribblesWon += 1;
        m.momentum = clamp(m.momentum + 1, -3, 3);
        m.possession = "opp";
        ratingDelta = 1.05;
        banner = "GOOOL!";
        logText = `${m.minute}' — GOOOL! ${a.nickname} define com categoria (${opt.label})!`;
        if (window.FM.Sound) window.FM.Sound.playGoal();
      } else if (margin >= -0.05) {
        // Quase gol: defesa com rebote ou bola na trave!
        st.shotsOnTarget += 1;
        if (Math.random() < 0.45 && m.allowChains && !sit.isChain) {
          outcome = "rebound";
          success = true;
          nextChain = "rebound";
          ratingDelta = 0.25;
          banner = "DEFESA COM REBOTE!";
          logText = `${m.minute}' — O goleiro do ${m.oppName} espalma no susto e a bola sobra viva na área!`;
        } else if (Math.random() < 0.5) {
          outcome = "hit_post";
          success = false;
          m.possession = "opp";
          ratingDelta = 0.15;
          banner = "NA TRAVE!";
          logText = `${m.minute}' — EXPLODIU NA TRAVE! ${a.nickname} quase faz um golaço contra o ${m.oppName}!`;
          if (window.FM.Sound && window.FM.Sound.playPost) window.FM.Sound.playPost();
        } else {
          outcome = "corner_won";
          success = true;
          if (m.allowChains && !sit.isChain && Math.random() < 0.55) nextChain = "corner";
          m.possession = "my";
          ratingDelta = 0.2;
          banner = "ESCANTEIO A FAVOR!";
          logText = `${m.minute}' — Grande defesa do goleiro rival! Bola desviada pela linha de fundo.`;
        }
      } else if (margin >= -0.22) {
        outcome = "shot_saved";
        success = false;
        st.shotsOnTarget += 1;
        m.possession = "opp";
        ratingDelta = -0.15;
        banner = "DEFENDEU O GOLEIRO!";
        logText = `${m.minute}' — Finalização firme de ${a.nickname}, mas o goleiro do ${m.oppName} salvou!`;
        if (window.FM.Sound && window.FM.Sound.playSave) window.FM.Sound.playSave();
      } else {
        outcome = "shot_blocked_counter";
        success = false;
        st.turnovers += 1;
        m.possession = "opp";
        if (Math.random() < 0.26) {
          m.oppScore += 1;
          counterGoal = true;
          m.momentum = clamp(m.momentum - 1, -3, 3);
          ratingDelta = -0.65;
          banner = "CONTRA-ATAQUE RIVAL!";
          logText = `${m.minute}' — Chute travado! O ${m.oppName} puxou contra-ataque fulminante e marcou!`;
        } else {
          ratingDelta = -0.35;
          banner = "FINALIZAÇÃO BLOQUEADA";
          logText = `${m.minute}' — A defesa do ${m.oppName} travou o chute na hora certa.`;
        }
      }
    } else if (opt.action === "pass_key") {
      playKind = "assist";
      st.passesAttempted += 1;

      if (margin >= 0.06) {
        st.passesCompleted += 1;
        st.keyPasses += 1;
        // Companheiro pode converter em gol (assistência) ou desperdiçar!
        const mateFinishChance = clamp(0.68 - ((m.oppOvr || 72) - 70) * 0.008, 0.45, 0.82);
        if (Math.random() < mateFinishChance) {
          outcome = "assist";
          m.myScore += 1;
          m.assists += 1;
          m.momentum = clamp(m.momentum + 1, -3, 3);
          m.possession = "opp";
          ratingDelta = 0.95;
          banner = "ASSISTÊNCIA & GOL!";
          logText = `${m.minute}' — ASSISTÊNCIA DE CRAQUE! ${a.nickname} deixa o companheiro na boa para balançar a rede!`;
          if (window.FM.Sound) window.FM.Sound.playGoal();
        } else {
          outcome = "teammate_miss";
          success = true;
          if (m.allowChains && !sit.isChain && Math.random() < 0.4) nextChain = "rebound";
          ratingDelta = 0.4;
          banner = "CHANCE CRIADA (PERDEU!)";
          logText = `${m.minute}' — Passe perfeito de ${a.nickname}, mas o companheiro chutou em cima do goleiro!`;
        }
      } else if (margin >= -0.08) {
        outcome = "corner_won";
        success = true;
        st.passesCompleted += 1;
        if (m.allowChains && !sit.isChain && Math.random() < 0.5) nextChain = "corner";
        m.possession = "my";
        ratingDelta = 0.25;
        banner = "CORTE PELA LINHA DE FUNDO";
        logText = `${m.minute}' — O passe quase chega limpo; o fixo do ${m.oppName} corta para escanteio.`;
      } else {
        outcome = "pass_intercepted";
        success = false;
        st.turnovers += 1;
        m.possession = "opp";
        if (Math.random() < 0.24) {
          m.oppScore += 1;
          counterGoal = true;
          m.momentum = clamp(m.momentum - 1, -3, 3);
          ratingDelta = -0.65;
          banner = "PASSE INTERCEPTADO -> GOL!";
          logText = `${m.minute}' — Passe lido pela defesa! ${m.oppName} saiu no contra-ataque e marcou.`;
        } else {
          ratingDelta = -0.35;
          banner = "PASSE INTERCEPTADO";
          logText = `${m.minute}' — A marcação do ${m.oppName} fechou a linha e interceptou o passe de ${a.nickname}.`;
        }
      }
    } else if (opt.action === "dribble") {
      playKind = "goal";
      st.dribblesAttempted += 1;

      if (margin >= 0.04) {
        outcome = "dribble_success";
        success = true;
        st.dribblesWon += 1;
        m.momentum = clamp(m.momentum + 1, -3, 3);
        m.possession = "my";
        ratingDelta = 0.5;
        banner = "DRIBLE ESPETACULAR!";
        if (m.allowChains && !sit.isChain) {
          nextChain = "after_dribble";
          logText = `${m.minute}' — ${a.nickname} entortou o marcador no 1x1 e abriu espaço livre para decidir!`;
        } else {
          m.myScore += 1;
          m.goals += 1;
          st.shots += 1;
          st.shotsOnTarget += 1;
          ratingDelta = 1.0;
          banner = "DRIBLE E GOOOL!";
          logText = `${m.minute}' — Fila de dribles de ${a.nickname} e bola no fundo da rede!`;
          if (window.FM.Sound) window.FM.Sound.playGoal();
        }
      } else if (margin >= -0.09) {
        outcome = "foul_won";
        success = true;
        st.foulsWon += 1;
        m.oppFouls = Math.min(6, m.oppFouls + 1);
        m.possession = "my";
        ratingDelta = 0.3;
        if (m.oppFouls >= 6 && m.allowChains && !sit.isChain) {
          nextChain = "ten_meter_fk";
          banner = "6ª FALTA — TIRO LIVRE 10M!";
          logText = `${m.minute}' — O marcador apelou para a falta em ${a.nickname}! É a 6ª falta do ${m.oppName}: tiro livre direto!`;
        } else {
          banner = `FALTA SOFRIDA (${m.oppFouls}ª)`;
          logText = `${m.minute}' — ${a.nickname} driblou curto e sofreu falta dura (${m.oppFouls}ª falta coletiva do ${m.oppName}).`;
        }
      } else {
        outcome = "dribble_intercepted";
        success = false;
        st.turnovers += 1;
        m.possession = "opp";
        if (Math.random() < 0.25) {
          m.oppScore += 1;
          counterGoal = true;
          m.momentum = clamp(m.momentum - 1, -3, 3);
          ratingDelta = -0.6;
          banner = "DESARMADO -> CONTRA-ATAQUE!";
          logText = `${m.minute}' — Drible desarmado! O ${m.oppName} acelerou no contra-ataque e balançou a rede.`;
        } else {
          ratingDelta = -0.35;
          banner = "DRIBLE INTERCEPTADO";
          logText = `${m.minute}' — O defensor leu a finta de ${a.nickname} e tomou a bola limpa.`;
        }
      }
    } else if (opt.action === "pass_safe" || opt.action === "hold_protect") {
      playKind = "safe";
      if (opt.action === "pass_safe") st.passesAttempted += 1;

      if (margin >= -0.05) {
        success = true;
        m.possession = "my";
        if (opt.action === "hold_protect" && Math.random() < 0.45) {
          outcome = "foul_won";
          st.foulsWon += 1;
          m.oppFouls = Math.min(6, m.oppFouls + 1);
          ratingDelta = 0.35;
          if (m.oppFouls >= 6 && m.allowChains && !sit.isChain) {
            nextChain = "ten_meter_fk";
            banner = "6ª FALTA SOFRIDA! 10 METROS!";
            logText = `${m.minute}' — ${a.nickname} protegeu com maestria e cavou a 6ª falta do ${m.oppName}!`;
          } else {
            banner = `FALTA SOFRIDA (${m.oppFouls}ª)`;
            logText = `${m.minute}' — Boa proteção de bola de ${a.nickname}, sofrendo falta no ataque.`;
          }
        } else {
          outcome = "pass_completed";
          if (opt.action === "pass_safe") st.passesCompleted += 1;
          ratingDelta = 0.3;
          banner = "POSSE CONTROLADA";
          logText = `${m.minute}' — ${a.nickname} esfriou a pressão com inteligência e manteve a posse.`;
        }
      } else {
        outcome = "pass_intercepted";
        success = false;
        st.turnovers += 1;
        m.possession = "opp";
        ratingDelta = -0.35;
        banner = "PERDA DE POSSE";
        logText = `${m.minute}' — A pressão do ${m.oppName} apertou e ${a.nickname} perdeu a bola.`;
      }
    } else if (opt.action === "defend_tackle" || opt.action === "defend_anticipate" || opt.action === "defend_contain") {
      playKind = "tackle";
      if (margin >= 0) {
        success = true;
        m.possession = "my";
        m.momentum = clamp(m.momentum + 1, -3, 3);
        if (opt.action === "defend_tackle") {
          outcome = "tackle_won";
          m.tackles += 1;
          st.tackles += 1;
          st.recoveries += 1;
          ratingDelta = 0.65;
          banner = "DESARME LIMPO!";
          logText = `${m.minute}' — DESARME DE MANUAL! ${a.nickname} tomou a bola limpa e iniciou a transição.`;
        } else {
          outcome = "recovery";
          m.tackles += 1;
          st.recoveries += 1;
          ratingDelta = 0.55;
          banner = "BOLA RECUPERADA!";
          logText = `${m.minute}' — Leitura tática impecável de ${a.nickname}, cortando o ataque do ${m.oppName}!`;
        }
      } else if (margin >= -0.14) {
        outcome = "foul_committed";
        success = false;
        m.fouls += 1;
        st.foulsCommitted += 1;
        m.myFouls = Math.min(6, m.myFouls + 1);
        ratingDelta = -0.35;
        banner = `FALTA COMETIDA (${m.myFouls}ª)`;
        logText = `${m.minute}' — ${a.nickname} chegou atrasado no bote e cometeu falta (${m.myFouls}ª coletiva).`;
      } else {
        outcome = "goal_conceded";
        success = false;
        m.oppScore += 1;
        counterGoal = true;
        m.momentum = clamp(m.momentum - 1, -3, 3);
        ratingDelta = -0.65;
        banner = "GOL ADVERSÁRIO!";
        logText = `${m.minute}' — O atacante do ${m.oppName} escapou da marcação e bateu sem chance para o goleiro!`;
      }
    } else if (opt.action === "gk_save" || opt.action === "gk_counter") {
      playKind = "save";
      if (margin >= 0) {
        outcome = "big_save";
        success = true;
        m.saves += 1;
        st.saves += 1;
        m.possession = "my";
        m.momentum = clamp(m.momentum + 1, -3, 3);
        ratingDelta = opt.action === "gk_counter" ? 0.9 : 0.75;
        banner = "DEFESAÇA!";
        logText = `${m.minute}' — DEFESAÇA DE ${a.nickname}! Salvou o ${m.myTeamName} no reflexo!`;
        if (window.FM.Sound && window.FM.Sound.playSave) window.FM.Sound.playSave();
      } else if (margin >= -0.12) {
        outcome = "corner_won";
        success = true;
        m.saves += 1;
        st.saves += 1;
        ratingDelta = 0.35;
        banner = "DESVIO PARA ESCANTEIO!";
        logText = `${m.minute}' — ${a.nickname} toca na ponta dos dedos e manda pela linha de fundo!`;
      } else {
        outcome = "goal_conceded";
        success = false;
        m.oppScore += 1;
        counterGoal = true;
        m.momentum = clamp(m.momentum - 1, -3, 3);
        ratingDelta = -0.6;
        banner = "GOL ADVERSÁRIO!";
        logText = `${m.minute}' — Finalização indefensável do ${m.oppName} no ângulo!`;
      }
    }

    // Desgaste físico da jogada
    const exertion = opt.risk === "alto" ? 7 : opt.risk === "baixo" ? 3 : 5;
    const resMitigation = ((a.attrs && a.attrs.resistencia) || 60) / 140;
    m.stamina = clamp(Math.round(m.stamina - Math.max(2, exertion - resMitigation)), 12, 100);
    // Recalcula nota individual completa considerando a posição e todas as ações na partida
    m.rating = computePositionRating(m, a);

    if (minigameResult && minigameResult.label) {
      logText += ` [${minigameResult.label}]`;
    }
    if (wasPredictable && !success) {
      logText += " (Jogada repetida — marcador já esperava!)";
    } else if (wasSmartRead && success) {
      logText += " (Leitura criativa da defesa!)";
    }
    m.logs.unshift(logText);
    m.lastPlay = {
      kind: playKind,
      outcome,
      optId: opt.id,
      label: opt.label,
      min: m.minute,
      success,
      counterGoal,
      banner,
      minigameQuality: minigameResult ? minigameResult.quality : null,
      isGK: a.pos === "GK"
    };
    m.nextChain = nextChain;
    m.showingReplay = true;

    if (!sit.isChain) {
      m.momentsPlayed += 1;
    }
    m.pendingFinish = !nextChain && m.momentsPlayed >= m.targetMoments;
    return m.lastPlay;
  }

  function advanceMoment(state) {
    const m = state.liveMatch;
    if (!m || m.finished) return { finished: true };

    m.showingReplay = false;
    m.selectedMove = null;
    m.moveMeta = null;
    m.moveAnimPending = false;
    m.activeEvent = null;
    if (m.pendingFinish) {
      return { finished: true };
    }

    const a = state.athlete;
    if (m.nextChain) {
      const chain = m.nextChain;
      m.nextChain = null;
      m.minute = Math.min(40, m.minute + 1);
      m.currentSituation = buildSituation(m, a, chain);
      m.lastSituationId = m.currentSituation.id;
      return { finished: false };
    }

    m.momentIdx += 1;
    const remaining = Math.max(1, m.targetMoments - m.momentsPlayed);
    const stepMin = Math.max(2, Math.floor((39 - m.minute) / (remaining + 0.4)));
    m.minute = Math.min(39, m.minute + randInt(Math.max(2, stepMin - 1), stepMin + 1));

    if (m.minute >= 21 && m.half === 1) {
      m.half = 2;
      m.myFouls = 0;
      m.oppFouls = 0;
      m.stamina = clamp(m.stamina + 10, 20, 100);
      m.logs.unshift(`20' — Intervalo! Começa o 2º tempo (faltas coletivas zeradas, +10% fôlego).`);
    }

    simulateBackgroundAction(m);
    maybeSpawnDynamicEvent(m, a);

    // Ajusta pressão conforme placar e relógio
    if (m.minute >= 32 && Math.abs(m.myScore - m.oppScore) <= 1) {
      m.pressure = "alta";
    } else if (m.myScore - m.oppScore >= 2) {
      m.pressure = "alta";
    } else {
      m.pressure = (m.oppOvr || 72) >= (a.ovr || 65) + 4 ? "alta" : "media";
    }

    // Se o rival estourou 5 faltas no tempo e há chance de tiro livre direto
    const forceTenMeter = m.oppFouls >= 6 && a.pos !== "GK" && Math.random() < 0.55;
    m.currentSituation = buildSituation(m, a, forceTenMeter ? "ten_meter_fk" : null);
    m.lastSituationId = m.currentSituation.id;
    return { finished: false };
  }

  function simulateRestOfMatch(state) {
    const m = state.liveMatch;
    if (!m || m.finished) return;
    let safety = 0;
    while (!m.finished && !m.pendingFinish && safety < 25) {
      safety += 1;
      if (m.showingReplay) {
        const res = advanceMoment(state);
        if (res.finished) break;
      }
      if (m.currentSituation && m.currentSituation.options && m.currentSituation.options.length > 0) {
        // Escolhe automaticamente a opção com maior score calculado para o atleta
        const bestOpt = m.currentSituation.options
          .slice()
          .sort((x, y) => computeActionScore(state, m, m.currentSituation, y) - computeActionScore(state, m, m.currentSituation, x))[0];
        resolveOption(state, bestOpt.id);
      }
      const res2 = advanceMoment(state);
      if (res2.finished) break;
    }
  }

  window.FM.JourneyMatch = {
    MODES,
    TACTICAL_MOVES,
    getModeConfig,
    getTacticalMovesForSituation,
    applyTacticalMove,
    startMatch,
    resolveOption,
    advanceMoment,
    simulateRestOfMatch
  };
})();
