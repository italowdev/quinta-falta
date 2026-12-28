window.FM = window.FM || {};

(function () {
  const STORAGE_KEY = "quinta_falta_minha_jornada_v1";

  const BR_STATES = [
    { uf: "AC", name: "Acre", capital: "Rio Branco" },
    { uf: "AL", name: "Alagoas", capital: "Maceió" },
    { uf: "AP", name: "Amapá", capital: "Macapá" },
    { uf: "AM", name: "Amazonas", capital: "Manaus" },
    { uf: "BA", name: "Bahia", capital: "Salvador" },
    { uf: "CE", name: "Ceará", capital: "Fortaleza" },
    { uf: "DF", name: "Distrito Federal", capital: "Brasília" },
    { uf: "ES", name: "Espírito Santo", capital: "Vitória" },
    { uf: "GO", name: "Goiás", capital: "Goiânia" },
    { uf: "MA", name: "Maranhão", capital: "São Luís" },
    { uf: "MT", name: "Mato Grosso", capital: "Cuiabá" },
    { uf: "MS", name: "Mato Grosso do Sul", capital: "Campo Grande" },
    { uf: "MG", name: "Minas Gerais", capital: "Belo Horizonte" },
    { uf: "PA", name: "Pará", capital: "Belém" },
    { uf: "PB", name: "Paraíba", capital: "João Pessoa" },
    { uf: "PR", name: "Paraná", capital: "Curitiba" },
    { uf: "PE", name: "Pernambuco", capital: "Recife" },
    { uf: "PI", name: "Piauí", capital: "Teresina" },
    { uf: "RJ", name: "Rio de Janeiro", capital: "Rio de Janeiro" },
    { uf: "RN", name: "Rio Grande do Norte", capital: "Natal" },
    { uf: "RS", name: "Rio Grande do Sul", capital: "Porto Alegre" },
    { uf: "RO", name: "Rondônia", capital: "Porto Velho" },
    { uf: "RR", name: "Roraima", capital: "Boa Vista" },
    { uf: "SC", name: "Santa Catarina", capital: "Florianópolis" },
    { uf: "SP", name: "São Paulo", capital: "São Paulo" },
    { uf: "SE", name: "Sergipe", capital: "Aracaju" },
    { uf: "TO", name: "Tocantins", capital: "Palmas" }
  ];

  const PLAY_STYLES = {
    GK: [
      { id: "paredao", name: "Paredão de Reflexo", bonus: { reflexos: 6, posicionamento: 4 } },
      { id: "gk_linha", name: "Goleiro-Linha Técnico", bonus: { passe: 5, controle: 5, reflexos: 3 } }
    ],
    FIXO: [
      { id: "xerife", name: "Xerife da Quadra", bonus: { marcacao: 6, forca: 4, inteligencia: 3 } },
      { id: "armador_fixo", name: "Fixo Construtor", bonus: { passe: 6, controle: 4, marcacao: 3 } }
    ],
    ALA: [
      { id: "liso", name: "Ala Liso / Driblador", bonus: { drible: 6, aceleracao: 5, velocidade: 4 } },
      { id: "motorzinho", name: "Ala Incansável", bonus: { resistencia: 6, velocidade: 4, marcacao: 4 } },
      { id: "artilheiro", name: "Ala Finalizador", bonus: { finalizacao: 6, passe: 4, controle: 3 } }
    ],
    PIVO: [
      { id: "pivo_referencia", name: "Pivô de Referência", bonus: { forca: 6, finalizacao: 5, controle: 4 } },
      { id: "pivo_movel", name: "Pivô Móvel", bonus: { aceleracao: 5, drible: 5, finalizacao: 4 } }
    ]
  };

  const ATTR_META = [
    { key: "finalizacao", label: "Finalização", short: "FIN" },
    { key: "passe", label: "Passe", short: "PAS" },
    { key: "drible", label: "Drible", short: "DRI" },
    { key: "velocidade", label: "Velocidade", short: "VEL" },
    { key: "aceleracao", label: "Aceleração", short: "ACE" },
    { key: "marcacao", label: "Marcação", short: "MAR" },
    { key: "resistencia", label: "Resistência", short: "RES" },
    { key: "forca", label: "Força Física", short: "FOR" },
    { key: "controle", label: "Controle de Bola", short: "CON" },
    { key: "inteligencia", label: "Inteligência Tática", short: "INT" },
    { key: "posicionamento", label: "Posicionamento", short: "POS" },
    { key: "reflexos", label: "Reflexos (Goleiro)", short: "REF" }
  ];

  const SPECIAL_SKILLS = [
    { id: "chute_colocado", name: "Chute Colocado", desc: "+12% precisão em finalizações colocadas", reqAttr: "finalizacao", reqVal: 72, xpCost: 120 },
    { id: "bico", name: "Finalização de Bico", desc: "+14% surpresa em chutes rápidos de bico", reqAttr: "finalizacao", reqVal: 75, xpCost: 140 },
    { id: "drible_rapido", name: "Drible Rápido", desc: "+14% sucesso no 1x1 em espaço curto", reqAttr: "drible", reqVal: 74, xpCost: 130 },
    { id: "passe_primeira", name: "Passe de Primeira", desc: "+13% precisão em tabelas e assistências", reqAttr: "passe", reqVal: 73, xpCost: 125 },
    { id: "bola_parada", name: "Especialista em Bola Parada", desc: "+16% em tiros livres de 10m e faltas", reqAttr: "controle", reqVal: 74, xpCost: 145 },
    { id: "visao_jogo", name: "Visão de Jogo", desc: "+12% em passes decisivos e leitura tática", reqAttr: "inteligencia", reqVal: 74, xpCost: 140 },
    { id: "marcacao_ind", name: "Marcação Individual", desc: "+15% em desarmes e bloqueios defensivos", reqAttr: "marcacao", reqVal: 73, xpCost: 130 }
  ];

  const TRAINING_DRILLS = [
    { id: "tecnica", name: "Técnica & Domínio", energyCost: 14, attrs: ["controle", "drible"], desc: "Melhora domínio orientado e toque curto." },
    { id: "finalizacao", name: "Finalização", energyCost: 16, attrs: ["finalizacao", "posicionamento"], desc: "Chutes de bico, chapa e definição cara a cara." },
    { id: "passe", name: "Passe & Tabela", energyCost: 13, attrs: ["passe", "inteligencia"], desc: "Passes de primeira e visão de quadra." },
    { id: "drible", name: "Drible & 1x1", energyCost: 16, attrs: ["drible", "aceleracao"], desc: "Fintas curtas e mudança de direção." },
    { id: "defesa", name: "Defesa & Cobertura", energyCost: 17, attrs: ["marcacao", "posicionamento"], desc: "Encaixe de marcação e desarme limpo." },
    { id: "velocidade", name: "Velocidade & Explosão", energyCost: 19, attrs: ["velocidade", "aceleracao"], desc: "Arrancadas curtas de 15m e contra-ataque." },
    { id: "fisico", name: "Preparação Física", energyCost: 20, attrs: ["resistencia", "forca"], desc: "Aumenta fôlego e força nos duelos." },
    { id: "tatica", name: "Tática & Leitura", energyCost: 11, attrs: ["inteligencia", "posicionamento", "reflexos"], desc: "Posicionamento tático (e reflexos para goleiros)." }
  ];

  const AGENTS_CATALOG = [
    { id: "ag_local", name: "Zé do Bairro", tier: 1, quality: 35, feePct: 5, monthlyCost: 200, desc: "Conhece todos os torneios de várzea e clubes regionais." },
    { id: "ag_regional", name: "Marcos Silva Sports", tier: 2, quality: 62, feePct: 8, monthlyCost: 900, desc: "Boa entrada em clubes da Taça Brasil e LNF Silver." },
    { id: "ag_nacional", name: "Arena Brasil Gestão", tier: 3, quality: 82, feePct: 10, monthlyCost: 2400, desc: "Negocia com clubes da LNF e grandes patrocinadores." },
    { id: "ag_elite", name: "Imperium Futsal Agency", tier: 4, quality: 96, feePct: 12, monthlyCost: 5200, desc: "Top do país: abre portas nos gigantes da LNF e na Seleção." }
  ];

  const LIFESTYLE_ITEMS = [
    { id: "house_1", category: "moradia", name: "Quarto/Kitnet Simples", price: 0, monthlyCost: 750, moraleBonus: 0, ownedDefault: true },
    { id: "house_2", category: "moradia", name: "Apartamento Confortável", price: 18000, monthlyCost: 1400, moraleBonus: 6, ownedDefault: false },
    { id: "house_3", category: "moradia", name: "Casa Própria de Condomínio", price: 140000, monthlyCost: 1100, moraleBonus: 14, ownedDefault: false },
    { id: "house_4", category: "moradia", name: "Cobertura de Alto Padrão", price: 420000, monthlyCost: 2400, moraleBonus: 22, ownedDefault: false },
    { id: "car_1", category: "veiculo", name: "Moto 160cc", price: 12000, monthlyCost: 220, moraleBonus: 4, ownedDefault: false },
    { id: "car_2", category: "veiculo", name: "Hatch Popular", price: 48000, monthlyCost: 550, moraleBonus: 9, ownedDefault: false },
    { id: "car_3", category: "veiculo", name: "SUV Esportivo", price: 165000, monthlyCost: 1350, moraleBonus: 16, ownedDefault: false },
    { id: "prep_1", category: "preparo", name: "Nutricionista & Personal Particular", price: 4500, monthlyCost: 1100, moraleBonus: 5, recoveryBonus: 6, ownedDefault: false },
    { id: "prep_2", category: "preparo", name: "Fisioterapia & Recovery Completo", price: 12000, monthlyCost: 2200, moraleBonus: 8, recoveryBonus: 12, ownedDefault: false }
  ];

  const SPONSORS_CATALOG = [
    { id: "sp_bairro", name: "Açaí da Quadra", minRep: 10, monthlyPay: 650, varzeaOk: true },
    { id: "sp_tenis_br", name: "Chuteira Raiz Brasil", minRep: 28, monthlyPay: 1800, varzeaOk: true },
    { id: "sp_suplemento", name: "PowerQuadra Nutrição", minRep: 48, monthlyPay: 4200, varzeaOk: false },
    { id: "sp_esporte", name: "Penalty / Topper Futsal Pro", minRep: 68, monthlyPay: 9500, varzeaOk: false },
    { id: "sp_banco", name: "Banco Nacional do Esporte", minRep: 85, monthlyPay: 22000, varzeaOk: false }
  ];

  const EXTRA_TIERS = [
    { id: "bairro", label: "Extra de Bairro", minFee: 300, maxFee: 700, minVarzea: 0, baseRisk: 14, energyCost: 18, varzeaGain: 4, desc: "Torneio na quadra da comunidade com arquibancada lotada." },
    { id: "municipal", label: "Extra Municipal", minFee: 500, maxFee: 1500, minVarzea: 12, baseRisk: 28, energyCost: 22, varzeaGain: 6, desc: "Copa da prefeitura valendo troféu e premiação em dinheiro." },
    { id: "regional", label: "Extra Regional", minFee: 1000, maxFee: 3000, minVarzea: 28, baseRisk: 46, energyCost: 25, varzeaGain: 9, desc: "Desafio intermunicipal com transmissão ao vivo no YouTube." },
    { id: "especial", label: "Torneio Especial", minFee: 2000, maxFee: 5000, minVarzea: 48, baseRisk: 64, energyCost: 28, varzeaGain: 12, desc: "Torneio tradicional de fim de semana com os maiores nomes da várzea." },
    { id: "elite_varzea", label: "Super Desafio das Estrelas", minFee: 5500, maxFee: 11000, minVarzea: 70, baseRisk: 78, energyCost: 30, varzeaGain: 16, desc: "Evento particular de altíssimo nível com mídia local e fotos por todo lado." }
  ];

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function calcAthleteOverall(athlete) {
    const a = athlete.attrs || {};
    const pos = athlete.pos || "ALA";
    let val;
    if (pos === "GK") {
      val = (a.reflexos || 50) * 0.44 + (a.posicionamento || 50) * 0.24 + (a.passe || 50) * 0.14 + (a.inteligencia || 50) * 0.10 + (a.forca || 50) * 0.08;
    } else if (pos === "FIXO") {
      val = (a.marcacao || 50) * 0.28 + (a.passe || 50) * 0.18 + (a.inteligencia || 50) * 0.16 + (a.posicionamento || 50) * 0.14 + (a.forca || 50) * 0.10 + (a.resistencia || 50) * 0.08 + (a.controle || 50) * 0.06;
    } else if (pos === "PIVO") {
      val = (a.finalizacao || 50) * 0.30 + (a.forca || 50) * 0.18 + (a.controle || 50) * 0.16 + (a.posicionamento || 50) * 0.14 + (a.drible || 50) * 0.12 + (a.passe || 50) * 0.10;
    } else {
      val = (a.drible || 50) * 0.20 + (a.velocidade || 50) * 0.16 + (a.aceleracao || 50) * 0.14 + (a.finalizacao || 50) * 0.16 + (a.passe || 50) * 0.14 + (a.controle || 50) * 0.10 + (a.resistencia || 50) * 0.10;
    }
    return clamp(Math.round(val), 40, 99);
  }

  function getBrazilianClubsPool() {
    const db = window.FM.DB || {};
    const list = [];
    const seen = new Set();
    const pushLeague = (leagueObj, tier, compName, contractType) => {
      if (!leagueObj || !Array.isArray(leagueObj.teams)) return;
      leagueObj.teams.forEach((t) => {
        const key = String(t.id || t.name);
        if (seen.has(key)) return;
        seen.add(key);
        const avgOvr =
          t.players && t.players.length > 0 && window.FM.Data
            ? Math.round(t.players.reduce((s, p) => s + window.FM.Data.calcOverall(p), 0) / t.players.length)
            : 72;
        list.push({
          id: t.id,
          name: t.name,
          short: t.short || t.name.slice(0, 3).toUpperCase(),
          city: t.city || "Brasil",
          color: t.color || "#3b82f6",
          logo: t.logo || "",
          tier, // 1 = Regional/Taça Brasil, 2 = Brasileiro/Semipro, 3 = LNF Silver, 4 = LNF Elite
          compName,
          contractType,
          avgOvr
        });
      });
    };

    pushLeague(db.tacaBrasil2026, 1, "Taça Brasil / Regional", "amador");
    pushLeague(db.brasileiro2026, 2, "Campeonato Brasileiro de Futsal", "semipro");
    pushLeague(db.silver2026, 3, "LNF Silver", "profissional");
    pushLeague(db.lnf2026, 4, "LNF (Liga Nacional)", "profissional");
    return list;
  }

  function pickStarterClub(originUf) {
    const pool = getBrazilianClubsPool();
    // Começa em um clube pequeno/regional (Tier 1 ou 2) compatível com 16-18 anos
    const tier1 = pool.filter((c) => c.tier === 1 || c.tier === 2);
    const sameState = tier1.filter((c) => (c.city || "").toUpperCase().includes(`- ${originUf}`));
    if (sameState.length > 0) return sameState[randInt(0, sameState.length - 1)];
    if (tier1.length > 0) return tier1[randInt(0, tier1.length - 1)];
    return pool[pool.length - 1];
  }

  function createInitialAthlete(form) {
    const pos = form.pos || "ALA";
    const age = clamp(Number(form.age) || 17, 16, 18);
    const base = age === 18 ? 60 : age === 17 ? 58 : 56;
    const attrs = {
      finalizacao: base + (pos === "PIVO" ? 6 : pos === "ALA" ? 3 : pos === "GK" ? -18 : 0),
      passe: base + (pos === "FIXO" ? 4 : pos === "ALA" ? 3 : 0),
      drible: base + (pos === "ALA" ? 6 : pos === "PIVO" ? 2 : pos === "GK" ? -18 : -2),
      velocidade: base + (pos === "ALA" ? 5 : pos === "GK" ? -8 : 1),
      aceleracao: base + (pos === "ALA" ? 5 : pos === "GK" ? -6 : 1),
      marcacao: base + (pos === "FIXO" ? 7 : pos === "PIVO" ? -5 : pos === "GK" ? -10 : 1),
      resistencia: base + 4,
      forca: base + (pos === "PIVO" ? 5 : pos === "FIXO" ? 4 : -1),
      controle: base + 3,
      inteligencia: base + 2,
      posicionamento: base + 3,
      reflexos: pos === "GK" ? base + 10 : 25
    };

    const styles = PLAY_STYLES[pos] || [];
    const chosenStyle = styles.find((s) => s.id === form.style) || styles[0];
    if (chosenStyle && chosenStyle.bonus) {
      Object.entries(chosenStyle.bonus).forEach(([k, v]) => {
        if (typeof attrs[k] === "number") attrs[k] = clamp(attrs[k] + v, 20, 99);
      });
    }

    const athlete = {
      firstName: (form.firstName || "Lucas").trim(),
      lastName: (form.lastName || "Silva").trim(),
      nickname: (form.nickname || form.firstName || "Luquinhas").trim(),
      age,
      nationality: "Brasil",
      state: form.state || "PE",
      city: (form.city || "Recife").trim(),
      pos,
      foot: form.foot || "Direito",
      shirtNumber: clamp(Number(form.shirtNumber) || 10, 1, 99),
      style: chosenStyle ? chosenStyle.id : "",
      styleName: chosenStyle ? chosenStyle.name : "Equilibrado",
      appearance: {
        skin: form.skin || "#d69e74",
        hair: form.hair || "#1c1917",
        hairStyle: form.hairStyle || "curto"
      },
      attrs,
      pot: randInt(86, 94),
      xp: 0,
      skillPoints: 60,
      skills: [],
      morale: 76,
      fitness: 96,
      coachTrust: 48,
      injuredDays: 0,
      suspendedMatches: 0,
      roleStatus: "Reserva" // Reserva | Rotação | Titular
    };
    athlete.ovr = calcAthleteOverall(athlete);
    return athlete;
  }

  function renderAvatarSVG(athlete, clubColor, size) {
    const s = size || 84;
    const ap = (athlete && athlete.appearance) || { skin: "#d69e74", hair: "#1c1917", hairStyle: "curto" };
    const jersey = clubColor || "#22c55e";
    const num = (athlete && athlete.shirtNumber) || 10;
    let hairPath = `<path d="M26 36 C26 18, 74 18, 74 36 C68 27, 32 27, 26 36 Z" fill="${ap.hair}" />`;
    if (ap.hairStyle === "raspado") {
      hairPath = `<path d="M29 33 C30 22, 70 22, 71 33 C64 27, 36 27, 29 33 Z" fill="${ap.hair}" opacity="0.7" />`;
    } else if (ap.hairStyle === "cacheado") {
      hairPath = `<circle cx="34" cy="24" r="9" fill="${ap.hair}"/><circle cx="50" cy="20" r="10" fill="${ap.hair}"/><circle cx="66" cy="24" r="9" fill="${ap.hair}"/><circle cx="28" cy="31" r="6" fill="${ap.hair}"/><circle cx="72" cy="31" r="6" fill="${ap.hair}"/>`;
    } else if (ap.hairStyle === "moicano") {
      hairPath = `<path d="M43 13 L57 13 L54 31 L46 31 Z" fill="${ap.hair}"/>`;
    }
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" class="journey-avatar-svg">
        <defs>
          <linearGradient id="avBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#0f1d3a"/>
            <stop offset="100%" stop-color="#070c18"/>
          </linearGradient>
        </defs>
        <rect width="100" height="100" rx="22" fill="url(#avBg)" stroke="${jersey}" stroke-width="2.5"/>
        <path d="M18 98 C20 73, 35 66, 50 66 C65 66, 80 73, 82 98 Z" fill="${jersey}"/>
        <text x="50" y="90" text-anchor="middle" fill="#ffffff" font-family="Chakra Petch, sans-serif" font-weight="700" font-size="14">${num}</text>
        <rect x="44" y="56" width="12" height="13" rx="5" fill="${ap.skin}"/>
        <circle cx="50" cy="40" r="20" fill="${ap.skin}"/>
        ${hairPath}
        <circle cx="43" cy="41" r="2.2" fill="#0f172a"/>
        <circle cx="57" cy="41" r="2.2" fill="#0f172a"/>
        <path d="M44 50 Q50 54 56 50" stroke="#7c2d12" stroke-width="2" fill="none" stroke-linecap="round"/>
      </svg>
    `;
  }

  function saveJourney(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadJourney() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function deleteJourney() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
  }

  window.FM.JourneyData = {
    STORAGE_KEY,
    BR_STATES,
    PLAY_STYLES,
    ATTR_META,
    SPECIAL_SKILLS,
    TRAINING_DRILLS,
    AGENTS_CATALOG,
    LIFESTYLE_ITEMS,
    SPONSORS_CATALOG,
    EXTRA_TIERS,
    clamp,
    randInt,
    calcAthleteOverall,
    getBrazilianClubsPool,
    pickStarterClub,
    createInitialAthlete,
    renderAvatarSVG,
    saveJourney,
    loadJourney,
    deleteJourney
  };
})();
