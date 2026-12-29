window.FM = window.FM || {};

(function () {
  const { Data, Storage, Engine, Court, UI, News } = window.FM;

  function cloneCompetition(src, defaultBudget) {
    if (!src) return Data.createDefaultLeague();
    const league = JSON.parse(JSON.stringify(src));
    league.teams.forEach((t) => {
      if (typeof t.budget !== "number") t.budget = defaultBudget || 500000;
      t.players.forEach((p) => {
        p.energy = 100;
        p.goals = 0;
      });
    });
    return league;
  }

  function getDB() {
    return window.FM.DB || {};
  }

  function cloneLnf() {
    return cloneCompetition(getDB().lnf2026, 550000);
  }

  function cloneSilver() {
    return cloneCompetition(getDB().silver2026, 400000);
  }

  function cloneBrasileiro() {
    return cloneCompetition(getDB().brasileiro2026, 420000);
  }

  function cloneTacaBrasil() {
    return cloneCompetition(getDB().tacaBrasil2026, 450000);
  }

  function buildCopaQuintaFalta() {
    const db = getDB();
    const pools = [db.lnf2026, db.silver2026, db.brasileiro2026, db.tacaBrasil2026].filter(Boolean);

    const findClub = (id) => {
      for (const p of pools) {
        const found = p.teams.find((t) => t.id === id);
        if (found) return JSON.parse(JSON.stringify(found));
      }
      return null;
    };

    // 4 Sul + 4 Sudeste + 4 Nordeste + 4 Norte/Centro-Oeste = 16 clubes
    const selectedIds = [
      "acbf", "joinville", "jaragua", "pato",
      "magnus", "corinthians", "praia", "vasco",
      "atletico_pi", "traipu", "sao_joao_jag", "sport",
      "sorriso", "juventude", "esmac", "sao_jose_ap"
    ];

    const teams = selectedIds.map(findClub).filter(Boolean);
    teams.forEach((t) => {
      if (typeof t.budget !== "number") t.budget = 500000;
      t.players.forEach((p) => {
        p.energy = 100;
        p.goals = 0;
      });
    });

    return {
      leagueName: "Copa Quinta Falta 2026",
      season: 2026,
      teams
    };
  }

  const STATE_FED_META = [
    { uf: "SC", name: "Seleção de Santa Catarina", color: "#dc2626" },
    { uf: "PR", name: "Seleção do Paraná", color: "#16a34a" },
    { uf: "RS", name: "Seleção do Rio Grande do Sul", color: "#15803d" },
    { uf: "SP", name: "Seleção de São Paulo", color: "#ef4444" },
    { uf: "MG", name: "Seleção de Minas Gerais", color: "#0284c7" },
    { uf: "RJ", name: "Seleção do Rio de Janeiro", color: "#2563eb" },
    { uf: "PE", name: "Seleção de Pernambuco", color: "#eab308" },
    { uf: "CE", name: "Seleção do Ceará", color: "#10b981" },
    { uf: "PI", name: "Seleção do Piauí", color: "#ca8a04" },
    { uf: "AL", name: "Seleção de Alagoas", color: "#0ea5e9" },
    { uf: "RN", name: "Seleção do Rio Grande do Norte", color: "#f97316" },
    { uf: "MA", name: "Seleção do Maranhão", color: "#6366f1" },
    { uf: "MT", name: "Seleção do Mato Grosso", color: "#0d9488" },
    { uf: "MS", name: "Seleção do Mato Grosso do Sul", color: "#22c55e" },
    { uf: "PA", name: "Seleção do Pará", color: "#b91c1c" },
    { uf: "AP", name: "Seleção do Amapá", color: "#f59e0b" }
  ];

  function extractUF(cityStr) {
    if (!cityStr) return null;
    const m = cityStr.match(/-\s*([A-Z]{2})\s*$/i);
    return m ? m[1].toUpperCase() : null;
  }

  function buildDesafioEstados() {
    const db = getDB();
    const allLeagues = [db.lnf2026, db.silver2026, db.brasileiro2026, db.tacaBrasil2026].filter(Boolean);
    const poolByUF = {};
    STATE_FED_META.forEach((s) => {
      poolByUF[s.uf] = [];
    });

    // Coleta jogadores dos clubes por estado (sem duplicar nome no mesmo estado)
    const seenByUF = {};
    STATE_FED_META.forEach((s) => (seenByUF[s.uf] = new Set()));

    allLeagues.forEach((lg) => {
      lg.teams.forEach((t) => {
        const uf = extractUF(t.city);
        if (!uf || !poolByUF[uf]) return;
        t.players.forEach((p) => {
          const key = p.name.toLowerCase().trim();
          if (seenByUF[uf].has(key)) return;
          seenByUF[uf].add(key);
          poolByUF[uf].push(JSON.parse(JSON.stringify(p)));
        });
      });
    });

    // Inclui também os Agentes Livres (Extras) de cada estado
    (window.FM.FREE_AGENTS || []).forEach((p) => {
      const uf = (p.state || "").toUpperCase();
      if (!uf || !poolByUF[uf]) return;
      const key = p.name.toLowerCase().trim();
      if (seenByUF[uf].has(key)) return;
      seenByUF[uf].add(key);
      poolByUF[uf].push(JSON.parse(JSON.stringify(p)));
    });

    const teams = STATE_FED_META.map((meta) => {
      const pool = poolByUF[meta.uf].slice().sort((a, b) => Data.calcOverall(b) - Data.calcOverall(a));
      const picked = [];
      const used = new Set();

      const takeByPos = (pos, count) => {
        for (const p of pool) {
          if (picked.length >= 10) break;
          if (p.pos === pos && !used.has(p.name)) {
            picked.push(p);
            used.add(p.name);
            count--;
            if (count <= 0) break;
          }
        }
      };

      // Convocação balanceada de 10 jogadores: 2 GK, 2 FIXO, 4 ALA, 2 PIVO
      takeByPos("GK", 2);
      takeByPos("FIXO", 2);
      takeByPos("ALA", 4);
      takeByPos("PIVO", 2);

      // Completa até 10 com os melhores restantes do estado
      for (const p of pool) {
        if (picked.length >= 10) break;
        if (!used.has(p.name)) {
          picked.push(p);
          used.add(p.name);
        }
      }

      // Caso algum estado tenha menos de 10 no banco (ex: PA), completa jovens da base estadual
      const fallbackPos = ["GK", "FIXO", "ALA", "PIVO"];
      while (picked.length < 10) {
        const pos = fallbackPos[picked.length % fallbackPos.length];
        picked.push(Data.generatePlayer(`est_${meta.uf}_sub_${picked.length}`, pos, 3));
      }

      // Normaliza IDs e energia
      const players = picked.map((p, idx) => ({
        ...p,
        id: `est_${meta.uf.toLowerCase()}_p${idx + 1}`,
        energy: 100,
        goals: 0
      }));

      const gk = players.find((p) => p.pos === "GK");
      const fixo = players.find((p) => p.pos === "FIXO");
      const alas = players.filter((p) => p.pos === "ALA").slice(0, 2);
      const pivo = players.find((p) => p.pos === "PIVO");
      const starters = [gk, fixo, ...alas, pivo].filter(Boolean).map((p) => p.id);
      while (starters.length < 5) {
        const next = players.find((p) => !starters.includes(p.id));
        if (next) starters.push(next.id);
        else break;
      }

      return {
        id: `est_${meta.uf.toLowerCase()}`,
        name: meta.name,
        short: meta.uf,
        city: `Federação Estadual (${meta.uf})`,
        color: meta.color,
        logo: `assets/logos/fed_${meta.uf.toLowerCase()}.png`,
        budget: 500000,
        formation: "3-1",
        mentality: "balanced",
        starters,
        players
      };
    });

    return {
      leagueName: "Desafio dos Estados 2026",
      season: 2026,
      teams
    };
  }

  function cloneFreeAgents() {
    if (!Array.isArray(window.FM.FREE_AGENTS)) return [];
    return JSON.parse(JSON.stringify(window.FM.FREE_AGENTS));
  }

  function buildPreseasonGuests(excludeTeam) {
    const db = getDB();
    // Todos os clubes do jogo (LNF + LNF Silver + Brasileiro + Taça Brasil), MENOS Seleções Estaduais
    const sources = [
      db.lnf2026 ? db.lnf2026.teams : [],
      db.silver2026 ? db.silver2026.teams : [],
      db.brasileiro2026 ? db.brasileiro2026.teams : [],
      db.tacaBrasil2026 ? db.tacaBrasil2026.teams : []
    ];
    const seenNames = new Set();
    const excludeId = excludeTeam ? excludeTeam.id : "";
    const excludeName = excludeTeam ? String(excludeTeam.name || "").toLowerCase().trim() : "";
    if (excludeName) seenNames.add(excludeName);

    const pool = [];
    sources.forEach((list) => {
      list.forEach((t) => {
        const norm = String(t.name || "").toLowerCase().trim();
        if (!t.id || t.id === excludeId || !norm || seenNames.has(norm)) return;
        seenNames.add(norm);
        pool.push(t);
      });
    });

    const shuffled = pool.sort(() => Math.random() - 0.5).slice(0, 7);
    return shuffled.map((t) => {
      const clone = JSON.parse(JSON.stringify(t));
      clone.formation = clone.formation || "3-1";
      clone.mentality = clone.mentality || "balanced";
      clone.budget = typeof clone.budget === "number" ? clone.budget : 450000;
      (clone.players || []).forEach((p) => {
        p.energy = 100;
        p.goals = 0;
      });
      if (!Array.isArray(clone.starters) || clone.starters.length < 5) {
        clone.starters = (clone.players || []).slice(0, 5).map((p) => p.id);
      }
      return clone;
    });
  }

  function createFreshState(leagueData, userTeamId, division) {
    const league = leagueData || cloneLnf();
    league.teams.forEach((t) => {
      if (typeof t.budget !== "number") t.budget = 450000;
    });
    const chosenId =
      userTeamId && league.teams.some((t) => t.id === userTeamId)
        ? userTeamId
        : league.teams[0].id;
    const chosenTeam = league.teams.find((t) => t.id === chosenId) || league.teams[0];

    const div = division !== undefined ? division : "lnf";
    let sisterTeams = null;
    if (div === "lnf") {
      sisterTeams = cloneSilver().teams;
    } else if (div === "silver") {
      sisterTeams = cloneLnf().teams;
    }

    const startDate = `${league.season || 2026}-03-01`;
    const schedule = Engine.generateSchedule(league.teams, startDate);
    const preseason = Engine.createPreseasonBracket(chosenTeam, buildPreseasonGuests(chosenTeam), startDate);
    return {
      league,
      division: div,
      sisterTeams,
      userTeamId: chosenId,
      currentDate: startDate,
      schedule,
      trainingDays: Engine.generateTrainingCalendar(startDate, schedule),
      standings: Engine.createStandings(league.teams),
      currentRoundIdx: 0,
      playoffs: null,
      copaLnf: null,
      preseason,
      history: [],
      freeAgents: cloneFreeAgents(),
      news: [
        {
          id: "n_welcome",
          date: startDate,
          category: "LIGA",
          title: `Começa a temporada ${league.season || 2026} de ${league.leagueName}!`,
          body: "Torneio de Pré-Temporada confirmado antes da 1ª rodada (premiação de R$ 180 mil)! Janela de transferências aberta até 31/03."
        }
      ],
      offers: [],
      jobOffers: []
    };
  }

  const app = {
    state: null,
    activeSlot: 1,
    selectedNewCareerSlot: null,
    showStartScreen: true,
    selectedCompetition: "lnf2026",
    selectedStartClubId: null,
    activeTab: "home",
    standingsView: "league",
    selectedSwapStarter: null,
    liveMatch: null,
    matchTimer: null,
    matchSpeed: 1,
    liveSubOutId: null,
    editorTeamId: null,
    marketPosFilter: "ALL",
    marketStateFilter: "ALL",
    marketClubFilter: "ALL",
    marketDivFilter: "ALL",
    marketAgeFilter: "ALL",
    marketMinOvr: 0,
    marketSortBy: "ovr",
    marketAffordableOnly: false,
    marketSearchQuery: "",
    calendarYear: null,
    calendarMonth: null,
    selectedCalendarDate: null,

    getPreviewTeamsForComp(comp) {
      const db = getDB();
      if (comp === "silver2026" && db.silver2026) return db.silver2026.teams;
      if (comp === "brasileiro2026" && db.brasileiro2026) return db.brasileiro2026.teams;
      if (comp === "tacabrasil2026" && db.tacaBrasil2026) return db.tacaBrasil2026.teams;
      if (comp === "copa") return buildCopaQuintaFalta().teams;
      if (comp === "estados") return buildDesafioEstados().teams;
      return db.lnf2026 ? db.lnf2026.teams : Data.createDefaultLeague().teams;
    },

    startCompetition(comp, clubId, slotNum) {
      this.stopTimer();
      this.liveMatch = null;
      if (slotNum) this.activeSlot = Number(slotNum);
      if (comp === "silver2026") {
        this.state = createFreshState(cloneSilver(), clubId, "silver");
      } else if (comp === "brasileiro2026") {
        this.state = createFreshState(cloneBrasileiro(), clubId, null);
      } else if (comp === "tacabrasil2026") {
        this.state = createFreshState(cloneTacaBrasil(), clubId, null);
      } else if (comp === "copa") {
        const league = buildCopaQuintaFalta();
        const st = createFreshState(league, clubId, null);
        st.schedule = [];
        st.preseason = null;
        st.currentRoundIdx = 0;
        st.playoffs = Engine.createCupBracket(league.teams, st.currentDate);
        this.state = st;
      } else if (comp === "estados") {
        const league = buildDesafioEstados();
        const st = createFreshState(league, clubId, null);
        st.isNationalMode = true;
        st.schedule = [];
        st.preseason = null;
        st.currentRoundIdx = 0;
        st.playoffs = Engine.createCupBracket(league.teams, st.currentDate);
        st.news = [
          {
            id: "n_welcome_est",
            date: st.currentDate,
            category: "LIGA",
            title: "Começa o Desafio dos Estados 2026!",
            body: "As 16 seleções estaduais entram em quadra em mata-mata direto. Mercado desativado — vença com os 10 convocados do seu estado!"
          }
        ];
        this.state = st;
      } else {
        this.state = createFreshState(cloneLnf(), clubId, "lnf");
      }
      this.editorTeamId = this.state.userTeamId;
      this.showStartScreen = false;
      this.activeTab = "home";
      this.save();
      UI.showToast(`Carreira salva no Slot ${this.activeSlot} (${this.state.league.leagueName})!`);
      this.render();
      const startedClub = this.getUserTeam();
      if (startedClub) {
        const avgOvr = Math.round(
          startedClub.players.reduce((s, p) => s + Data.calcOverall(p), 0) / Math.max(1, startedClub.players.length)
        );
        UI.showEventScreen({
          kind: "new-club",
          kicker: "APRESENTAÇÃO OFICIAL",
          club: startedClub,
          title: startedClub.name,
          subtitle: `Você assumiu o comando técnico do ${startedClub.name} para a temporada ${this.state.league.season}!`,
          highlight: this.state.league.leagueName,
          stats: [
            { label: "Elenco", value: `${startedClub.players.length} atletas` },
            { label: "Força Média", value: `${avgOvr} OVR` },
            { label: "Caixa", value: this.state.isNationalMode ? "Seleção" : Data.formatMoney(startedClub.budget || 0) }
          ],
          cta: "Assumir Comando"
        });
      }
    },

    hydrateLoadedState(saved) {
      this.state = saved || createFreshState();
      if (!Array.isArray(this.state.history)) this.state.history = [];
      if (!Array.isArray(this.state.news)) this.state.news = [];
      if (!Array.isArray(this.state.offers)) this.state.offers = [];
      if (!Array.isArray(this.state.jobOffers)) this.state.jobOffers = [];
      if (this.state.isNationalMode === undefined) {
        this.state.isNationalMode = (this.state.league.leagueName || "").toLowerCase().includes("desafio dos estados");
      }
      if (this.state.isNationalMode) {
        this.state.offers = [];
        this.state.jobOffers = [];
      }
      if (this.state.division === undefined) {
        const ln = (this.state.league.leagueName || "").toLowerCase();
        if (ln.includes("silver")) {
          this.state.division = "silver";
          this.state.sisterTeams = cloneLnf().teams;
        } else if (ln.includes("lnf")) {
          this.state.division = "lnf";
          this.state.sisterTeams = cloneSilver().teams;
        } else {
          this.state.division = null;
          this.state.sisterTeams = null;
        }
      }
      if (!this.state.currentDate) this.state.currentDate = `${this.state.league.season || 2026}-03-01`;
      let dCursor = Engine.addDays(this.state.currentDate, 6);
      (this.state.schedule || []).forEach((r, idx) => {
        if (!r.date) {
          r.date = dCursor;
          dCursor = Engine.addDays(dCursor, idx % 2 === 0 ? 4 : 3);
        }
      });
      if (this.state.playoffs && !this.state.playoffs.date) {
        this.state.playoffs.date = Engine.addDays(this.state.currentDate, 5);
      }
      if (!this.state.trainingDays) {
        this.state.trainingDays = Engine.generateTrainingCalendar(
          `${this.state.league.season || 2026}-03-01`,
          this.state.schedule
        );
      }
      if (!Array.isArray(this.state.freeAgents)) {
        this.state.freeAgents = cloneFreeAgents();
      } else if (Array.isArray(window.FM.FREE_AGENTS)) {
        const validFaIds = new Set(window.FM.FREE_AGENTS.map((fa) => fa.id));
        this.state.freeAgents = this.state.freeAgents.filter((p) => validFaIds.has(p.id));
        const inTeamsIds = new Set(this.state.league.teams.flatMap((t) => t.players.map((p) => p.id)));
        window.FM.FREE_AGENTS.forEach((fa) => {
          if (inTeamsIds.has(fa.id)) return;
          const idx = this.state.freeAgents.findIndex((p) => p.id === fa.id);
          if (idx < 0) {
            this.state.freeAgents.push(JSON.parse(JSON.stringify(fa)));
          } else {
            this.state.freeAgents[idx].age = fa.age;
            this.state.freeAgents[idx].attrs = { ...fa.attrs };
            if (typeof fa.pot === "number") this.state.freeAgents[idx].pot = fa.pot;
          }
        });
      }
      this.state.league.teams.forEach((t) => {
        if (typeof t.budget !== "number") t.budget = 450000;
        if (!t.logo && getDB().lnf2026) {
          const match = getDB().lnf2026.teams.find((lt) => lt.id === t.id);
          if (match && match.logo) {
            t.logo = match.logo;
            if (this.state.standings[t.id]) this.state.standings[t.id].logo = match.logo;
          }
        }
      });
      this.editorTeamId = this.state.userTeamId;
      this.maybeCreateCopaLnf(true);
    },

    init() {
      const saved = Storage.loadSlot(1);
      this.hydrateLoadedState(saved);
      this.bindNav();
      this.render();
    },

    getTeamById(id) {
      return (
        this.state.league.teams.find((t) => t.id === id) ||
        (Array.isArray(this.state.sisterTeams) ? this.state.sisterTeams.find((t) => t.id === id) : null) ||
        (this.state.preseason && Array.isArray(this.state.preseason.guestTeams)
          ? this.state.preseason.guestTeams.find((t) => t.id === id)
          : null)
      );
    },

    getUserPreseasonFixture() {
      const pre = this.state && this.state.preseason;
      if (!pre || pre.championId) return null;
      return pre.matches.find(
        (m) => !m.played && (m.homeId === this.state.userTeamId || m.awayId === this.state.userTeamId)
      ) || null;
    },

    startPreseasonMatch() {
      const fx = this.getUserPreseasonFixture();
      if (!fx) return;
      const home = this.getTeamById(fx.homeId);
      const away = this.getTeamById(fx.awayId);
      if (!home || !away) return;
      this.liveMatch = Engine.createMatchState(home, away);
      this.liveMatch.isKnockout = true;
      this.liveMatch.isPreseason = true;
      this.liveSubOutId = null;
      this.activeTab = "match";
      this.render();
    },

    simulatePreseasonStage(silent) {
      const pre = this.state && this.state.preseason;
      if (!pre || pre.championId) return;
      pre.matches.forEach((fx) => {
        if (!fx.played) {
          const home = this.getTeamById(fx.homeId);
          const away = this.getTeamById(fx.awayId);
          if (!home || !away) return;
          const res = Engine.quickSimulateMatch(home, away, true);
          fx.played = true;
          fx.homeScore = res.homeScore;
          fx.awayScore = res.awayScore;
          fx.penalties = res.penalties;
          fx.winnerId = res.winnerId;
          const winnerTeam = this.getTeamById(res.winnerId);
          if (winnerTeam) winnerTeam.budget = (winnerTeam.budget || 450000) + 30000;
        }
      });

      this.state.preseason = Engine.advancePreseasonStage(pre);
      if (this.state.preseason.championId) {
        const champ = this.getTeamById(this.state.preseason.championId);
        const runner = this.state.preseason.runnerUpId ? this.getTeamById(this.state.preseason.runnerUpId) : null;
        if (champ) champ.budget = (champ.budget || 450000) + 180000;
        if (runner) runner.budget = (runner.budget || 450000) + 90000;

        // Recupera um pouco do elenco do usuário após a pré-temporada para a estreia na liga
        const ut = this.getUserTeam();
        if (ut) {
          ut.players.forEach((p) => {
            p.energy = Math.min(100, Math.round((p.energy || 100) + 18));
          });
        }

        if (champ && News) {
          News.addNews(this.state, {
            category: "LIGA",
            title: `${champ.name} conquista o Torneio de Pré-Temporada ${this.state.league.season}!`,
            body: `Título de preparação garantido com R$ 180 mil de premiação! ${runner ? `Vice-campeão: ${runner.name} (R$ 90 mil).` : ""}`
          });
        }
        if (champ && !silent) {
          UI.showToast(`${champ.name} é campeão do Torneio de Pré-Temporada!`);
          if (window.FM.Sound) window.FM.Sound.playGoal();
          UI.showEventScreen({
            kind: "champion",
            kicker: champ.id === this.state.userTeamId ? "CAMPEÃO DA PRÉ-TEMPORADA!" : "FIM DA PRÉ-TEMPORADA",
            club: champ,
            title: champ.name,
            subtitle: `Venceu o Torneio Rápido de Pré-Temporada ${this.state.league.season} (Clubes do Brasil)!`,
            highlight: "+ R$ 180 mil em Caixa",
            stats: [
              { label: "Campeão", value: champ.short },
              { label: "Vice", value: runner ? runner.short : "-" },
              { label: "Prêmio Vice", value: "R$ 90 mil" }
            ],
            cta: "Partiu Temporada!"
          });
        }
      } else if (!silent) {
        UI.showToast(`Pré-Temporada avançou para: ${this.state.preseason.stage}!`);
      }
    },

    getOccupiedLeagueDates() {
      return new Set((this.state.schedule || []).map((r) => r.date).filter(Boolean));
    },

    maybeCreateCopaLnf(silent) {
      if (
        (this.state.division !== "lnf" && this.state.division !== "silver") ||
        !Array.isArray(this.state.sisterTeams) ||
        this.state.sisterTeams.length < 8 ||
        this.state.copaLnf ||
        this.state.currentRoundIdx < 5
      ) {
        return;
      }

      const mySorted = Engine.getSortedStandings(this.state.standings)
        .slice(0, 8)
        .map((r) => this.getTeamById(r.teamId))
        .filter(Boolean);

      const sisterSorted = this.state.sisterTeams
        .slice()
        .sort((a, b) => {
          const avgA = a.players.reduce((s, p) => s + Data.calcOverall(p), 0) / Math.max(1, a.players.length);
          const avgB = b.players.reduce((s, p) => s + Data.calcOverall(p), 0) / Math.max(1, b.players.length);
          return avgB - avgA;
        })
        .slice(0, 8);

      const lnfTop8 = this.state.division === "lnf" ? mySorted : sisterSorted;
      const silverTop8 = this.state.division === "silver" ? mySorted : sisterSorted;
      const baseDate = this.state.currentDate || "2026-03-21";

      this.state.copaLnf = Engine.createCopaLnfBracket(lnfTop8, silverTop8, baseDate, this.getOccupiedLeagueDates());
      if (!this.state.copaLnf) return;

      const userIn = Boolean(this.getUserCopaLnfFixture());
      if (News) {
        News.addNews(this.state, {
          category: "LIGA",
          title: "Copa LNF definida! G-8 da LNF x G-8 da LNF Silver",
          body: userIn
            ? `Seu clube garantiu vaga na Copa LNF! As Oitavas de Final começam em ${Engine.formatDateBR(this.state.copaLnf.date)}.`
            : `Os 16 classificados da Copa LNF (8 da LNF + 8 da Silver) foram definidos. Seu clube ficou fora do G-8 nesta edição.`
        });
      }
      if (!silent) {
        UI.showToast(
          userIn
            ? "Você se classificou para a Copa LNF! Confira o chaveamento em Tabela & Jogos."
            : "Copa LNF sorteada (G-8 LNF x G-8 Silver). Você ficou fora do G-8."
        );
      }
    },

    getUserCopaLnfFixture() {
      const copa = this.state && this.state.copaLnf;
      if (!copa || copa.championId) return null;
      return copa.matches.find(
        (m) => !m.played && (m.homeId === this.state.userTeamId || m.awayId === this.state.userTeamId)
      ) || null;
    },

    startCopaLnfMatch() {
      const fx = this.getUserCopaLnfFixture();
      if (!fx) return;
      const home = this.getTeamById(fx.homeId);
      const away = this.getTeamById(fx.awayId);
      if (!home || !away) return;
      this.liveMatch = Engine.createMatchState(home, away);
      this.liveMatch.isKnockout = true;
      this.liveMatch.isCopaLnf = true;
      this.liveSubOutId = null;
      this.activeTab = "match";
      this.render();
    },

    simulateCopaLnfStage(silent) {
      const copa = this.state && this.state.copaLnf;
      if (!copa || copa.championId) return;
      copa.matches.forEach((fx) => {
        if (!fx.played) {
          const home = this.getTeamById(fx.homeId);
          const away = this.getTeamById(fx.awayId);
          if (!home || !away) return;
          const res = Engine.quickSimulateMatch(home, away, true);
          fx.played = true;
          fx.homeScore = res.homeScore;
          fx.awayScore = res.awayScore;
          fx.penalties = res.penalties;
          fx.winnerId = res.winnerId;
          res.goalScorers.forEach((gs) => {
            const team = this.getTeamById(gs.teamId);
            const player = team && team.players.find((p) => p.id === gs.playerId);
            if (player) player.goals = (player.goals || 0) + gs.goals;
          });
          const winnerTeam = this.getTeamById(res.winnerId);
          if (winnerTeam) winnerTeam.budget = (winnerTeam.budget || 450000) + 55000;
        }
      });

      const finalMatch = copa.stage === "Final" ? copa.matches[0] : null;
      this.state.copaLnf = Engine.advanceCopaLnfStage(copa, this.getOccupiedLeagueDates());
      if (this.state.copaLnf.championId) {
        const champ = this.getTeamById(this.state.copaLnf.championId);
        const runnerId = finalMatch
          ? finalMatch.winnerId === finalMatch.homeId
            ? finalMatch.awayId
            : finalMatch.homeId
          : null;
        const runner = runnerId ? this.getTeamById(runnerId) : null;
        if (champ) {
          champ.budget = (champ.budget || 450000) + 350000;
          if (runner) runner.budget = (runner.budget || 450000) + 140000;
          this.state.history.unshift({
            season: this.state.league.season,
            championName: `${champ.name} ( Copa LNF)`,
            topScorer: "Copa LNF"
          });
          if (News) {
            News.addNews(this.state, {
              category: "LIGA",
              title: `CAMPEÃO DA COPA LNF! ${champ.name} conquista o título!`,
              body: `${champ.name} venceu a grande final da Copa LNF e faturou R$ 350 mil! ${runner ? `Vice: ${runner.name} (+R$ 140 mil).` : ""}`
            });
          }
          if (!silent) {
            UI.showToast(`${champ.name} é CAMPEÃO da Copa LNF!`);
            if (window.FM.Sound) window.FM.Sound.playGoal();
            UI.showEventScreen({
              kind: "champion",
              kicker: champ.id === this.state.userTeamId ? "VOCÊ É CAMPEÃO!" : "FIM DA COPA LNF",
              club: champ,
              title: `${champ.name}`,
              subtitle: `Campeão da Copa LNF ${this.state.league.season} (G-8 LNF x G-8 Silver)!`,
              highlight: "+ R$ 350 mil em Caixa",
              stats: [
                { label: "Torneio", value: "Copa LNF" },
                { label: "Vice", value: runner ? runner.short : "-" },
                { label: "Prêmio Vice", value: "R$ 140 mil" }
              ],
              cta: "Levantar a Taça!"
            });
          }
        }
      } else if (!silent) {
        UI.showToast(`Copa LNF avançou para: ${this.state.copaLnf.stage}!`);
      }
    },

    getUserTeam() {
      return this.getTeamById(this.state.userTeamId) || this.state.league.teams[0];
    },

    save() {
      Storage.saveSlot(this.activeSlot, this.state);
    },

    stopTimer() {
      if (this.matchTimer) {
        clearInterval(this.matchTimer);
        this.matchTimer = null;
      }
    },

    startTimer() {
      this.stopTimer();
      const delay = this.matchSpeed === 4 ? 180 : this.matchSpeed === 2 ? 360 : 700;
      this.matchTimer = setInterval(() => {
        if (!this.liveMatch || this.liveMatch.finished || this.liveMatch.halftimePaused || this.liveMatch.pendingFreeKick || this.liveMatch.pendingCoachDecision) {
          this.stopTimer();
          this.render();
          return;
        }
        Engine.stepMatch(this.liveMatch, this.state.userTeamId);
        if (this.liveMatch.pendingFreeKick || this.liveMatch.pendingCoachDecision) {
          this.stopTimer();
        }
        this.render();
      }, delay);
    },

    applyResultToStandings(homeId, awayId, homeScore, awayScore, goalScorers) {
      const h = this.state.standings[homeId];
      const a = this.state.standings[awayId];
      if (!h || !a) return;

      h.played += 1;
      a.played += 1;
      h.gf += homeScore;
      h.ga += awayScore;
      a.gf += awayScore;
      a.ga += homeScore;

      if (homeScore > awayScore) {
        h.wins += 1;
        h.pts += 3;
        a.losses += 1;
      } else if (awayScore > homeScore) {
        a.wins += 1;
        a.pts += 3;
        h.losses += 1;
      } else {
        h.draws += 1;
        a.draws += 1;
        h.pts += 1;
        a.pts += 1;
      }

      if (goalScorers) {
        goalScorers.forEach((gs) => {
          const team = this.getTeamById(gs.teamId);
          const player = team && team.players.find((p) => p.id === gs.playerId);
          if (player) {
            player.goals = (player.goals || 0) + gs.goals;
          }
        });
      }
    },

    startLiveRoundMatch() {
      const round = this.state.schedule[this.state.currentRoundIdx];
      if (!round) return;
      const fx = round.matches.find(
        (m) => m.homeId === this.state.userTeamId || m.awayId === this.state.userTeamId
      );
      if (!fx) return;

      const home = this.getTeamById(fx.homeId);
      const away = this.getTeamById(fx.awayId);
      this.liveMatch = Engine.createMatchState(home, away);
      this.liveSubOutId = null;
      this.activeTab = "match";
      this.render();
    },

    applyRoundFinances(homeId, awayId, homeScore, awayScore) {
      if (this.state.isNationalMode) return;
      const prizes = Engine.getCompetitionPrizes(
        this.state.division,
        this.state.league.leagueName,
        this.state.isNationalMode
      );
      const updateTeam = (team, gf, ga) => {
        if (!team) return;
        const prize = gf > ga ? prizes.matchWin : gf === ga ? prizes.matchDraw : prizes.matchLoss;
        const payroll = team.players.reduce((s, p) => s + Data.calcSalary(p), 0);
        team.budget = Math.max(0, (team.budget || 450000) + prize - Math.round(payroll * 0.4));
      };
      updateTeam(this.getTeamById(homeId), homeScore, awayScore);
      updateTeam(this.getTeamById(awayId), awayScore, homeScore);
    },

    startPlayoffMatch() {
      const playoffs = this.state.playoffs;
      if (!playoffs || playoffs.championId) return;
      const fx = playoffs.matches.find(
        (m) => !m.played && (m.homeId === this.state.userTeamId || m.awayId === this.state.userTeamId)
      );
      if (!fx) return;
      const home = this.getTeamById(fx.homeId);
      const away = this.getTeamById(fx.awayId);
      this.liveMatch = Engine.createMatchState(home, away);
      this.liveMatch.isKnockout = true;
      this.liveSubOutId = null;
      this.activeTab = "match";
      this.render();
    },

    crownBestPlayerOfYear(championId, showScreen) {
      const candidates = [];
      (this.state.league.teams || []).forEach((t) => {
        (t.players || []).forEach((p) => {
          const ovr = Data.calcOverall(p);
          const goals = p.goals || 0;
          const score =
            ovr * 1.15 +
            goals * 3.2 +
            (t.id === championId ? 8 : 0) +
            (p.pos === "GK" ? 6 : 0);
          candidates.push({ player: p, team: t, ovr, goals, score });
        });
      });
      if (candidates.length === 0) return null;
      candidates.sort((a, b) => b.score - a.score || b.goals - a.goals || b.ovr - a.ovr);
      const top3 = candidates.slice(0, 3);
      const best = top3[0];
      const season = this.state.league.season || 2026;

      if (News) {
        const podiumTxt = top3
          .map((c, idx) => `${idx + 1}º ${c.player.name} (${c.team.short} · ${c.ovr} OVR · ${c.goals} gols)`)
          .join(" | ");
        News.addNews(this.state, {
          category: "PRÊMIO",
          title: `MELHOR JOGADOR DO ANO ${season}: ${best.player.name} (${best.team.name})!`,
          body: `Premiação oficial de fim de temporada de ${this.state.league.leagueName}! Pódio: ${podiumTxt}.`
        });
      }

      if (showScreen) {
        UI.showEventScreen({
          kind: "award",
          kicker: `MELHOR JOGADOR DO ANO ${season}`,
          club: best.team,
          title: best.player.name,
          subtitle: `Eleito o Craque da Temporada de ${this.state.league.leagueName} pelo ${best.team.name}!`,
          highlight: `${best.player.pos} · ${best.ovr} OVR · ${best.goals} Gols`,
          podium: top3.map((c) => ({
            name: c.player.name,
            clubShort: c.team.short,
            meta: `${c.ovr} OVR · ${c.goals}G`
          })),
          cta: "Aplaudir o Craque!"
        });
      }
      this.applyEndOfSeasonSponsorshipBonuses(championId);
      return best;
    },

    applyEndOfSeasonSponsorshipBonuses(championId) {
      if (this.state.isNationalMode) return null;
      const season = this.state.league.season || 2026;
      if (this.state.lastSponsorshipSeason === season) return null;
      this.state.lastSponsorshipSeason = season;

      const sorted = Engine.getSortedStandings(this.state.standings || {});
      const rankMap = {};
      sorted.forEach((row, idx) => {
        rankMap[row.teamId] = idx + 1;
      });

      const baseByDiv = this.state.division === "silver" ? 180000 : 260000;
      let userBonus = 0;
      let userClubName = "";

      (this.state.league.teams || []).forEach((team) => {
        const rank = rankMap[team.id] || 10;
        const posBonus = rank <= 4 ? 140000 : rank <= 8 ? 90000 : rank <= 12 ? 50000 : 25000;
        const champBonus = championId && team.id === championId ? 80000 : 0;
        const total = baseByDiv + posBonus + champBonus;
        team.budget = (team.budget || 0) + total;
        if (team.id === this.state.userTeamId) {
          userBonus = total;
          userClubName = team.name;
        }
      });

      if (Array.isArray(this.state.sisterTeams)) {
        const sisterBase = this.state.division === "silver" ? 260000 : 180000;
        this.state.sisterTeams.forEach((team, idx) => {
          const posBonus = idx < 4 ? 120000 : idx < 8 ? 80000 : 40000;
          team.budget = (team.budget || 0) + sisterBase + posBonus;
        });
      }

      if (News) {
        News.addNews(this.state, {
          category: "MERCADO",
          title: `Bônus de Patrocínios ${season}: todos os clubes recebem reforço no caixa!`,
          body: `Os patrocinadores repassaram a cota anual para todas as equipes entrarem fortes no mercado de transferências. O ${userClubName || "seu clube"} recebeu +${Data.formatMoney(userBonus)}!`
        });
      }

      if (userBonus > 0) {
        UI.showToast(`Bônus de patrocínios recebido: +${Data.formatMoney(userBonus)}! Todos os clubes receberam verba.`);
      }
      return userBonus;
    },

    openProposalModal(fromTeamId, playerId) {
      if (!this.isTransferWindowOpen()) {
        UI.showToast("Janela de transferências fechada! Aguarde o fim da temporada ou Março.");
        return;
      }
      const userTeam = this.getUserTeam();
      const fromTeam = this.getTeamById(fromTeamId);
      if (!userTeam || !fromTeam) return;
      const player = (fromTeam.players || []).find((p) => p.id === playerId);
      if (!player) return;
      if (fromTeam.players.length <= 6) {
        UI.showToast(`${fromTeam.short} está no limite mínimo de elenco (6 atletas).`);
        return;
      }

      const existing = (this.state.outgoingOffers || []).find(
        (o) => o.playerId === player.id && (o.status === "pending" || o.status === "counter" || o.status === "accepted")
      );
      if (existing) {
        UI.showToast(`Já existe uma negociação em andamento por ${player.name}.`);
        return;
      }

      const old = document.getElementById("fm-proposal-overlay");
      if (old) old.remove();

      const basePrice = Data.calcBuyPrice(player);
      const ovr = Data.calcOverall(player);
      const pot = Data.calcPotential ? Data.calcPotential(player) : ovr;
      const budget = userTeam.budget || 0;
      const isStar = News && News.isClubStar ? News.isClubStar(fromTeam, player, Data) : false;
      const cmp = News && News.isSellingClubBetter ? News.isSellingClubBetter(this.state, userTeam, fromTeam, Engine, Data) : { better: false };

      const defaultOffer = Math.min(budget, basePrice);
      const overlay = document.createElement("div");
      overlay.id = "fm-proposal-overlay";
      overlay.className = "event-overlay";
      overlay.innerHTML = `
        <div class="event-card" style="max-width:480px;text-align:left">
          <div class="event-kicker">ENVIAR PROPOSTA DE TRANSFERÊNCIA</div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin:10px 0 12px">
            <div>
              <h2 style="margin:0;font-size:1.3rem">${player.name}</h2>
              <p class="muted" style="margin:3px 0 0;font-size:0.84rem">${fromTeam.name} · ${player.pos} · ${player.age} anos · OVR ${ovr} · POT ${pot}</p>
            </div>
            <span class="pos-badge pos-${player.pos}">${player.pos} ${ovr}</span>
          </div>

          ${
            isStar && cmp.better
              ? `<div class="fatigue-alert-banner" style="margin-bottom:12px;font-size:0.8rem">
                  Atenção: <strong>${player.name}</strong> é estrela do ${fromTeam.short} e o clube dele está melhor que o seu. Mesmo se o clube aceitar, o jogador pode recusar a transferência!
                </div>`
              : isStar
              ? `<div style="background:rgba(250,204,21,0.12);border:1px solid rgba(250,204,21,0.35);border-radius:10px;padding:8px 10px;margin-bottom:12px;font-size:0.8rem;color:#fde68a">
                  Estrela do ${fromTeam.short}: a diretoria pode pedir acima do valor de mercado.
                </div>`
              : ""
          }

          <div class="sub-row" style="margin-bottom:10px">
            <span class="muted">Valor estimado de mercado</span>
            <strong>${Data.formatMoney(basePrice)}</strong>
          </div>
          <div class="sub-row" style="margin-bottom:12px">
            <span class="muted">Seu saldo disponível</span>
            <strong style="color:var(--accent)">${Data.formatMoney(budget)}</strong>
          </div>

          <div class="field" style="margin-bottom:10px">
            <label for="prop-amount-input">Valor da sua proposta (R$)</label>
            <input type="number" id="prop-amount-input" min="10000" max="${Math.max(10000, budget)}" step="5000" value="${defaultOffer}" />
          </div>

          <div class="btn-group" style="margin-bottom:14px;gap:6px">
            <button type="button" class="btn btn-sm" data-prop-mult="0.9">-10%</button>
            <button type="button" class="btn btn-sm" data-prop-mult="1.0">Mercado</button>
            <button type="button" class="btn btn-sm" data-prop-mult="1.15">+15%</button>
            <button type="button" class="btn btn-sm" data-prop-mult="1.3">+30%</button>
          </div>

          <div class="btn-group" style="justify-content:flex-end">
            <button type="button" class="btn" id="btn-cancel-proposal">Cancelar</button>
            <button type="button" class="btn btn-primary" id="btn-submit-proposal" ${budget < 10000 ? "disabled" : ""}>Enviar Proposta</button>
          </div>
        </div>
      `;

      document.body.appendChild(overlay);
      const inputEl = overlay.querySelector("#prop-amount-input");
      overlay.querySelectorAll("[data-prop-mult]").forEach((b) => {
        b.addEventListener("click", () => {
          const mult = Number(b.dataset.propMult) || 1;
          const val = Math.min(budget, Math.max(10000, Math.round((basePrice * mult) / 5000) * 5000));
          inputEl.value = String(val);
        });
      });

      const closeModal = () => overlay.remove();
      overlay.querySelector("#btn-cancel-proposal").addEventListener("click", closeModal);
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) closeModal();
      });
      overlay.querySelector("#btn-submit-proposal").addEventListener("click", () => {
        const amount = Math.round((Number(inputEl.value) || 0) / 1000) * 1000;
        if (amount < 10000) {
          UI.showToast("Informe um valor válido para a proposta.");
          return;
        }
        if (amount > budget) {
          UI.showToast("Você não tem saldo suficiente para essa proposta!");
          return;
        }
        closeModal();
        this.sendOutgoingProposal(fromTeam.id, player.id, amount);
      });
    },

    sendOutgoingProposal(fromTeamId, playerId, amount) {
      const userTeam = this.getUserTeam();
      const fromTeam = this.getTeamById(fromTeamId);
      if (!userTeam || !fromTeam) return;
      const player = (fromTeam.players || []).find((p) => p.id === playerId);
      if (!player) return;

      if (!Array.isArray(this.state.outgoingOffers)) this.state.outgoingOffers = [];
      const offer = {
        id: `out_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        date: this.state.currentDate,
        responseDate: Engine.addDays(this.state.currentDate, 1),
        fromTeamId: fromTeam.id,
        fromTeamName: fromTeam.name,
        fromTeamShort: fromTeam.short,
        fromTeamLogo: fromTeam.logo || "",
        playerId: player.id,
        playerName: player.name,
        playerPos: player.pos,
        playerOvr: Data.calcOverall(player),
        amount,
        counterAmount: null,
        status: "pending", // pending | counter | accepted | rejected_club | rejected_player
        reason: `Proposta de ${Data.formatMoney(amount)} enviada ao ${fromTeam.name}. Aguardando resposta do clube e do atleta.`
      };
      this.state.outgoingOffers.unshift(offer);
      if (this.state.outgoingOffers.length > 20) this.state.outgoingOffers.length = 20;

      if (News) {
        News.addNews(this.state, {
          category: "PROPOSTA",
          title: `${userTeam.short} envia proposta por ${player.name} (${fromTeam.short})`,
          body: `Oferta oficial de ${Data.formatMoney(amount)} enviada ao ${fromTeam.name}. Avance 1 dia ou clique em "Ver Resposta" para saber a decisão.`
        });
      }
      this.save();
      UI.showToast(`Proposta de ${Data.formatMoney(amount)} enviada por ${player.name}!`);
      this.render();
    },

    checkOutgoingProposalNow(offerId) {
      const list = this.state.outgoingOffers || [];
      const offer = list.find((o) => o.id === offerId);
      if (!offer || offer.status !== "pending") return;
      const userTeam = this.getUserTeam();
      const fromTeam = this.getTeamById(offer.fromTeamId);
      if (News && News.evaluateOutgoingOffer) {
        News.evaluateOutgoingOffer(this.state, offer, userTeam, fromTeam, Engine, Data);
      }
      this.save();
      if (offer.status === "accepted") {
        UI.showToast(`Proposta aceita por ${offer.playerName}! Clique em "Finalizar Contratação".`);
      } else if (offer.status === "counter") {
        UI.showToast(`${offer.fromTeamShort} fez contraproposta de ${Data.formatMoney(offer.counterAmount)} por ${offer.playerName}!`);
      } else if (offer.status === "rejected_player") {
        UI.showToast(`${offer.playerName} recusou a proposta!`);
      } else {
        UI.showToast(`${offer.fromTeamShort} recusou a proposta por ${offer.playerName}.`);
      }
      this.render();
    },

    finalizeOutgoingProposal(offerId, useCounter) {
      if (!this.isTransferWindowOpen()) {
        UI.showToast("Janela de transferências fechada!");
        return;
      }
      const list = this.state.outgoingOffers || [];
      const idx = list.findIndex((o) => o.id === offerId);
      if (idx < 0) return;
      const offer = list[idx];
      const userTeam = this.getUserTeam();
      const fromTeam = this.getTeamById(offer.fromTeamId);
      if (!userTeam || !fromTeam) {
        list.splice(idx, 1);
        this.save();
        this.render();
        return;
      }
      const pIdx = fromTeam.players.findIndex((p) => p.id === offer.playerId);
      if (pIdx < 0 || fromTeam.players.length <= 6) {
        offer.status = "rejected_club";
        offer.reason = "O jogador não está mais disponível para transferência.";
        this.save();
        UI.showToast("Jogador indisponível no momento.");
        this.render();
        return;
      }
      const player = fromTeam.players[pIdx];
      const finalPrice = useCounter ? offer.counterAmount : offer.amount;
      if ((userTeam.budget || 0) < finalPrice) {
        UI.showToast(`Saldo insuficiente! Você precisa de ${Data.formatMoney(finalPrice)}.`);
        return;
      }

      // Se for aceite de contraproposta, ainda precisa passar pela decisão do jogador!
      if (useCounter && News && News.evaluatePlayerWillingness) {
        const pCheck = News.evaluatePlayerWillingness(this.state, player, userTeam, fromTeam, finalPrice, Engine, Data);
        if (!pCheck.willing) {
          offer.status = "rejected_player";
          offer.reason = pCheck.reason;
          News.addNews(this.state, {
            category: "PROPOSTA",
            title: `${player.name} recusou ir para o ${userTeam.short}!`,
            body: pCheck.reason
          });
          this.save();
          UI.showToast(`${player.name} recusou a transferência!`);
          this.render();
          return;
        }
      }

      fromTeam.players.splice(pIdx, 1);
      fromTeam.starters = (fromTeam.starters || []).filter((id) => id !== player.id);
      while (fromTeam.starters.length < 5) {
        const next = fromTeam.players.find((p) => !fromTeam.starters.includes(p.id));
        if (next) fromTeam.starters.push(next.id);
        else break;
      }
      fromTeam.budget = (fromTeam.budget || 450000) + finalPrice;
      userTeam.budget -= finalPrice;
      userTeam.players.push(player);
      list.splice(idx, 1);

      if (News) {
        News.addNews(this.state, {
          category: "MERCADO",
          title: `OFICIAL! ${userTeam.name} contrata ${player.name} do ${fromTeam.short}`,
          body: `Negociação concluída por ${Data.formatMoney(finalPrice)}! ${player.name} (${player.pos}, OVR ${Data.calcOverall(player)}) é o novo reforço do ${userTeam.name}.`
        });
      }

      this.save();
      UI.showToast(`${player.name} contratado por ${Data.formatMoney(finalPrice)}!`);
      this.render();
      requestAnimationFrame(() => {
        UI.showEventScreen({
          kind: "signing",
          kicker: "NOVA CONTRATAÇÃO",
          club: userTeam,
          player,
          title: player.name,
          subtitle: `Chega do ${fromTeam.name} após negociação oficial para vestir a camisa do ${userTeam.name}!`,
          highlight: Data.formatMoney(finalPrice),
          stats: [
            { label: "Posição", value: player.pos },
            { label: "Overall", value: String(Data.calcOverall(player)) },
            { label: "Idade", value: `${player.age} anos` }
          ],
          cta: "Apresentar Reforço"
        });
      });
    },

    dismissOutgoingProposal(offerId) {
      if (!Array.isArray(this.state.outgoingOffers)) return;
      this.state.outgoingOffers = this.state.outgoingOffers.filter((o) => o.id !== offerId);
      this.save();
      this.render();
    },

    simulatePlayoffStage() {
      const playoffs = this.state.playoffs;
      if (!playoffs || playoffs.championId) return;
      playoffs.matches.forEach((fx) => {
        if (!fx.played) {
          const res = Engine.quickSimulateMatch(this.getTeamById(fx.homeId), this.getTeamById(fx.awayId), true);
          fx.played = true;
          fx.homeScore = res.homeScore;
          fx.awayScore = res.awayScore;
          fx.penalties = res.penalties;
          fx.winnerId = res.winnerId;
          res.goalScorers.forEach((gs) => {
            const team = this.getTeamById(gs.teamId);
            const player = team && team.players.find((p) => p.id === gs.playerId);
            if (player) player.goals = (player.goals || 0) + gs.goals;
          });
        }
      });
      const finalMatch = playoffs.stage === "Final" ? playoffs.matches[0] : null;
      this.state.playoffs = Engine.advancePlayoffStage(playoffs);
      if (this.state.playoffs.championId) {
        const champ = this.getTeamById(this.state.playoffs.championId);
        const prizes = Engine.getCompetitionPrizes(
          this.state.division,
          this.state.league.leagueName,
          this.state.isNationalMode
        );
        const runnerId = finalMatch
          ? finalMatch.winnerId === finalMatch.homeId
            ? finalMatch.awayId
            : finalMatch.homeId
          : null;
        const runner = runnerId ? this.getTeamById(runnerId) : null;

        if (!this.state.isNationalMode) {
          if (champ && prizes.champion > 0) champ.budget = (champ.budget || 450000) + prizes.champion;
          if (runner && prizes.runnerUp > 0) runner.budget = (runner.budget || 450000) + prizes.runnerUp;
          // Premia semifinalistas eliminados
          const semiStage = (this.state.playoffs.historyStages || []).find((s) => s.stage === "Semifinal");
          if (semiStage && prizes.semi > 0) {
            semiStage.matches.forEach((sm) => {
              const loserId = sm.winnerId === sm.homeId ? sm.awayId : sm.homeId;
              const loser = this.getTeamById(loserId);
              if (loser) loser.budget = (loser.budget || 450000) + prizes.semi;
            });
          }
        }

        let topName = "-";
        let topGoals = 0;
        this.state.league.teams.forEach((t) =>
          t.players.forEach((p) => {
            if ((p.goals || 0) > topGoals) {
              topGoals = p.goals;
              topName = `${p.name} (${topGoals})`;
            }
          })
        );
        this.state.history.unshift({
          season: this.state.league.season,
          championName: champ.name,
          topScorer: topName
        });
        if (News) {
          const prizeTxt = prizes.champion > 0 ? ` Premiação do campeão: ${Data.formatMoney(prizes.champion)}.` : "";
          News.addNews(this.state, {
            category: "LIGA",
            title: `CAMPEÃO! ${champ.name} conquista ${this.state.league.leagueName}!`,
            body: `Fim de temporada eletrizante! ${champ.name} levantou a taça e ${topName} terminou como artilheiro.${prizeTxt}`
          });
          News.generateEndOfSeasonJobOffers(this.state, this.state.userTeamId, Engine);
        }
        UI.showToast(`Fim do campeonato! Campeão: ${champ.name}! Convites chegaram em Notícias.`);
        if (window.FM.Sound) window.FM.Sound.playGoal();
        UI.showEventScreen({
          kind: "champion",
          kicker: champ.id === this.state.userTeamId ? "CAMPEÃO DA TEMPORADA!" : "FIM DE TEMPORADA",
          club: champ,
          title: champ.name,
          subtitle: `Conquistou o título de ${this.state.league.leagueName}!`,
          highlight: prizes.champion > 0 ? `+ ${Data.formatMoney(prizes.champion)} em Caixa` : `Artilheiro: ${topName}`,
          stats: [
            { label: "Artilheiro", value: topName.split(" (")[0] },
            { label: "Vice", value: runner ? runner.short : "-" },
            { label: "Prêmio Vice", value: prizes.runnerUp > 0 ? Data.formatMoney(prizes.runnerUp) : "Troféu" }
          ],
          cta: "Celebrar Título"
        });
        this.crownBestPlayerOfYear(champ.id, true);
      } else {
        UI.showToast(`Avançando para ${this.state.playoffs.stage}!`);
      }
      this.save();
      this.activeTab = "standings";
      this.render();
    },

    syncMatchSuspensions(match) {
      [match.home, match.away].forEach((mTeam) => {
        const realTeam = this.getTeamById(mTeam.id);
        if (!realTeam) return;
        realTeam.players.forEach((rp) => {
          const mp = mTeam.players.find((p) => p.id === rp.id);
          if (mp && Engine.computePostMatchEnergy) {
            rp.energy = Engine.computePostMatchEnergy(mp);
          }
          if (rp.suspended) {
            rp.suspended = false; // Cumpriu a suspensão nesta partida
          } else if (mp && mp.redCard) {
            rp.suspended = true;
          }
        });
      });
    },

    finishCurrentRound() {
      const m = this.liveMatch;
      if (!m || !m.finished) return;

      this.syncMatchSuspensions(m);

      const goalScorers = [
        ...m.home.players.filter((p) => p.goals > 0).map((p) => ({ teamId: m.home.id, playerId: p.id, goals: p.goals })),
        ...m.away.players.filter((p) => p.goals > 0).map((p) => ({ teamId: m.away.id, playerId: p.id, goals: p.goals }))
      ];

      if (m.isPreseason && this.state.preseason) {
        const preDate = this.state.preseason.date;
        const fx = this.state.preseason.matches.find(
          (item) => !item.played && item.homeId === m.home.id && item.awayId === m.away.id
        );
        if (fx) {
          fx.played = true;
          fx.homeScore = m.homeScore;
          fx.awayScore = m.awayScore;
          fx.penalties = m.penalties || null;
          fx.winnerId = m.penalties ? m.penalties.winnerId : m.homeScore > m.awayScore ? m.home.id : m.away.id;
          const winnerTeam = this.getTeamById(fx.winnerId);
          if (winnerTeam) winnerTeam.budget = (winnerTeam.budget || 450000) + 30000;
        }
        const userTeamAfterPre = this.getUserTeam();
        if (userTeamAfterPre && userTeamAfterPre.savedLineup) {
          const validIds = new Set(userTeamAfterPre.players.map((p) => p.id));
          const kept = userTeamAfterPre.savedLineup.starters.filter((id) => validIds.has(id));
          if (kept.length === 5) userTeamAfterPre.starters = kept.slice();
        }
        this.simulatePreseasonStage(false);
        if (preDate && this.state.currentDate <= preDate) {
          this.state.currentDate = Engine.addDays(preDate, 1);
        }
        this.liveMatch = null;
        this.stopTimer();
        this.save();
        this.activeTab = "standings";
        this.standingsView = "preseason";
        this.render();
        return;
      }

      if (m.isCopaLnf && this.state.copaLnf) {
        const copaDate = this.state.copaLnf.date;
        const fx = this.state.copaLnf.matches.find(
          (item) => !item.played && item.homeId === m.home.id && item.awayId === m.away.id
        );
        if (fx) {
          fx.played = true;
          fx.homeScore = m.homeScore;
          fx.awayScore = m.awayScore;
          fx.penalties = m.penalties || null;
          fx.winnerId = m.penalties ? m.penalties.winnerId : m.homeScore > m.awayScore ? m.home.id : m.away.id;
          const winnerTeam = this.getTeamById(fx.winnerId);
          if (winnerTeam) winnerTeam.budget = (winnerTeam.budget || 450000) + 60000;
        }
        goalScorers.forEach((gs) => {
          const team = this.getTeamById(gs.teamId);
          const player = team && team.players.find((p) => p.id === gs.playerId);
          if (player) player.goals = (player.goals || 0) + gs.goals;
        });
        const userTeamAfterCopa = this.getUserTeam();
        if (userTeamAfterCopa && userTeamAfterCopa.savedLineup) {
          const validIds = new Set(userTeamAfterCopa.players.map((p) => p.id));
          const kept = userTeamAfterCopa.savedLineup.starters.filter((id) => validIds.has(id));
          if (kept.length === 5) userTeamAfterCopa.starters = kept.slice();
        }
        this.simulateCopaLnfStage(false);
        if (copaDate && this.state.currentDate <= copaDate) {
          this.state.currentDate = Engine.addDays(copaDate, 1);
        }
        this.liveMatch = null;
        this.stopTimer();
        this.save();
        this.activeTab = "standings";
        this.standingsView = "copaLnf";
        this.render();
        return;
      }

      if (m.isKnockout && this.state.playoffs) {
        const fx = this.state.playoffs.matches.find(
          (item) => !item.played && item.homeId === m.home.id && item.awayId === m.away.id
        );
        if (fx) {
          fx.played = true;
          fx.homeScore = m.homeScore;
          fx.awayScore = m.awayScore;
          fx.penalties = m.penalties || null;
          fx.winnerId = m.penalties ? m.penalties.winnerId : m.homeScore > m.awayScore ? m.home.id : m.away.id;
        }
        goalScorers.forEach((gs) => {
          const team = this.getTeamById(gs.teamId);
          const player = team && team.players.find((p) => p.id === gs.playerId);
          if (player) player.goals = (player.goals || 0) + gs.goals;
        });
        this.applyRoundFinances(m.home.id, m.away.id, m.homeScore, m.awayScore);
        this.liveMatch = null;
        this.stopTimer();
        this.simulatePlayoffStage();
        return;
      }

      this.applyResultToStandings(m.home.id, m.away.id, m.homeScore, m.awayScore, goalScorers);
      this.applyRoundFinances(m.home.id, m.away.id, m.homeScore, m.awayScore);

      const round = this.state.schedule[this.state.currentRoundIdx];
      round.matches.forEach((fx) => {
        if (fx.homeId === m.home.id && fx.awayId === m.away.id) {
          fx.homeScore = m.homeScore;
          fx.awayScore = m.awayScore;
        } else {
          const res = Engine.quickSimulateMatch(this.getTeamById(fx.homeId), this.getTeamById(fx.awayId), false);
          fx.homeScore = res.homeScore;
          fx.awayScore = res.awayScore;
          this.applyResultToStandings(res.homeId, res.awayId, res.homeScore, res.awayScore, res.goalScorers);
          this.applyRoundFinances(res.homeId, res.awayId, res.homeScore, res.awayScore);
        }
      });

      round.played = true;
      if (News) News.addRoundSummaryNews(this.state, round, (id) => this.getTeamById(id));
      if (round.date) {
        this.state.currentDate = Engine.addDays(round.date, 1);
      }
      // Garante que a escalação salva do usuário permaneça intacta após o jogo
      const userTeamAfter = this.getUserTeam();
      if (userTeamAfter && userTeamAfter.savedLineup) {
        const validIds = new Set(userTeamAfter.players.map((p) => p.id));
        const kept = userTeamAfter.savedLineup.starters.filter((id) => validIds.has(id));
        if (kept.length === 5) {
          userTeamAfter.starters = kept.slice();
          userTeamAfter.formation = userTeamAfter.savedLineup.formation || userTeamAfter.formation;
          userTeamAfter.mentality = userTeamAfter.savedLineup.mentality || userTeamAfter.mentality;
        }
      }
      this.state.currentRoundIdx += 1;
      this.maybeCreateCopaLnf(false);
      if (this.state.currentRoundIdx >= this.state.schedule.length && !this.state.playoffs) {
        const topCount = this.state.division === "silver" ? 4 : 8;
        this.state.playoffs = Engine.createPlayoffBracket(this.state.standings, this.state.currentDate, topCount);
      }
      this.liveMatch = null;
      this.stopTimer();
      this.save();
      this.activeTab = "standings";
      UI.showToast(
        this.state.playoffs
          ? this.state.division === "silver"
            ? "G-4 definido com acesso garantido à LNF! Começa a Semifinal da LNF Silver."
            : "Fase classificatória encerrada! Mata-Mata definido."
          : "Rodada finalizada! Classificação atualizada."
      );
      this.render();
    },

    bindNav() {
      document.querySelectorAll(".nav-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.activeTab = btn.dataset.tab;
          this.render();
        });
      });

      const btnHome = document.getElementById("btn-home-menu");
      if (btnHome) {
        btnHome.addEventListener("click", () => {
          this.stopTimer();
          this.showStartScreen = true;
          this.render();
        });
      }

      const btnTopbarMenu = document.getElementById("btn-topbar-menu");
      if (btnTopbarMenu) {
        btnTopbarMenu.addEventListener("click", () => {
          this.stopTimer();
          this.showStartScreen = true;
          this.render();
        });
      }

      document.documentElement.setAttribute("data-theme", "dark");

      const btnTopbarBell = document.getElementById("btn-topbar-bell");
      if (btnTopbarBell) {
        btnTopbarBell.addEventListener("click", () => {
          this.activeTab = "news";
          this.render();
        });
      }

      const btnSound = document.getElementById("btn-toggle-sound");
      if (btnSound && window.FM.Sound) {
        btnSound.addEventListener("click", () => {
          const on = window.FM.Sound.toggle();
          btnSound.textContent = on ? "Som: ON" : "Som: OFF";
        });
      }
    },

    getNextMatchInfo() {
      const candidates = [];
      const preFx = this.getUserPreseasonFixture();
      if (preFx && this.state.preseason && this.state.preseason.date) {
        candidates.push({
          kind: "preseason",
          date: this.state.preseason.date,
          label: `Pré-Temporada · ${this.state.preseason.stage}`,
          fixture: preFx
        });
      }
      const copaFx = this.getUserCopaLnfFixture();
      if (copaFx && this.state.copaLnf && this.state.copaLnf.date) {
        candidates.push({
          kind: "copaLnf",
          date: this.state.copaLnf.date,
          label: `Copa LNF · ${this.state.copaLnf.stage}`,
          fixture: copaFx
        });
      }
      const round = this.state.schedule[this.state.currentRoundIdx];
      if (round && round.date) {
        const fx = round.matches.find((m) => m.homeId === this.state.userTeamId || m.awayId === this.state.userTeamId);
        candidates.push({
          kind: "league",
          date: round.date,
          label: `Rodada ${round.round}`,
          fixture: fx || null
        });
      }
      if (this.state.playoffs && !this.state.playoffs.championId && this.state.playoffs.date) {
        const fx = this.state.playoffs.matches.find(
          (m) => !m.played && (m.homeId === this.state.userTeamId || m.awayId === this.state.userTeamId)
        );
        candidates.push({
          kind: "playoffs",
          date: this.state.playoffs.date,
          label: this.state.playoffs.stage,
          fixture: fx || null
        });
      }
      if (candidates.length === 0) return null;
      candidates.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.kind === "copaLnf" ? -1 : 1));
      return candidates[0];
    },

    getNextMatchDate() {
      const info = this.getNextMatchInfo();
      return info ? info.date : null;
    },

    isTransferWindowOpen() {
      if (this.state && this.state.isNationalMode) return false;
      const seasonOver =
        this.state.currentRoundIdx >= (this.state.schedule || []).length &&
        (!this.state.playoffs || Boolean(this.state.playoffs.championId));
      if (seasonOver) return true;
      const cur = this.state.currentDate || "2026-03-01";
      const month = Number(cur.split("-")[1]);
      return month === 3; // Aberta durante todo o mês de Março (até 31/03)
    },

    simulateSingleRoundAuto() {
      const round = this.state.schedule[this.state.currentRoundIdx];
      if (!round) return false;
      round.matches.forEach((fx) => {
        const res = Engine.quickSimulateMatch(this.getTeamById(fx.homeId), this.getTeamById(fx.awayId), false);
        fx.homeScore = res.homeScore;
        fx.awayScore = res.awayScore;
        this.applyResultToStandings(res.homeId, res.awayId, res.homeScore, res.awayScore, res.goalScorers);
        this.applyRoundFinances(res.homeId, res.awayId, res.homeScore, res.awayScore);
      });
      round.played = true;
      if (News) News.addRoundSummaryNews(this.state, round, (id) => this.getTeamById(id));
      this.state.currentRoundIdx += 1;
      this.maybeCreateCopaLnf(true);
      if (this.state.currentRoundIdx >= this.state.schedule.length && !this.state.playoffs) {
        const topCount = this.state.division === "silver" ? 4 : 8;
        this.state.playoffs = Engine.createPlayoffBracket(
          this.state.standings,
          round.date || this.state.currentDate,
          topCount
        );
      }
      return true;
    },

    processTrainingOnDate(dateStr, showFeedback) {
      const tr = (this.state.trainingDays || {})[dateStr];
      if (!tr || tr.done) return [];
      tr.done = true;
      let userUpgrades = [];
      this.state.league.teams.forEach((t) => {
        const ups = Data.applyTrainingSession(t);
        if (t.id === this.state.userTeamId) userUpgrades = ups;
      });
      if (showFeedback) {
        const userTeam = this.getUserTeam();
        if (userTeam && userTeam.trainingFocus === "rec") {
          UI.showToast("Treino de Recuperação concluído! Elenco ganhou +15% de fôlego.");
        } else if (userUpgrades.length > 0) {
          const summary = userUpgrades
            .slice(0, 3)
            .map((u) => `${u.name.split(" ")[0]} (+1 ${u.attr})`)
            .join(", ");
          UI.showToast(`Treino concluído! Evoluções: ${summary}`);
        } else {
          UI.showToast("Treino concluído! Jovens ganharam experiência (-fôlego).");
        }
      }
      return userUpgrades;
    },

    advanceOneDay() {
      const nextDate = this.getNextMatchDate();
      if (nextDate && this.state.currentDate === nextDate) {
        UI.showToast("Hoje é dia de jogo! Clique em Ir para a Partida.");
        return;
      }
      this.processTrainingOnDate(this.state.currentDate, true);
      this.state.currentDate = Engine.addDays(this.state.currentDate, 1);
      Data.recoverDailyEnergy(this.state.league.teams, 1);
      if (this.state.preseason && !this.state.preseason.championId && this.state.preseason.date <= this.state.currentDate && !this.getUserPreseasonFixture()) {
        this.simulatePreseasonStage(true);
      }
      if (this.state.copaLnf && !this.state.copaLnf.championId && this.state.copaLnf.date <= this.state.currentDate && !this.getUserCopaLnfFixture()) {
        this.simulateCopaLnfStage(true);
      }
      this.processTrainingOnDate(this.state.currentDate, true);
      if (News) {
        News.runDailyWorldEvents(this.state, this.state.userTeamId, this.isTransferWindowOpen(), Engine, Data);
      }
      const [y, m] = this.state.currentDate.split("-").map(Number);
      this.calendarYear = y;
      this.calendarMonth = m;
      this.selectedCalendarDate = this.state.currentDate;
      this.save();
      this.render();
    },

    advanceToNextMatch() {
      const nextDate = this.getNextMatchDate();
      if (!nextDate) {
        UI.showToast("Não há mais jogos agendados nesta temporada.");
        return;
      }
      let trainingsRun = 0;
      let totalUpgrades = 0;
      let cursor = this.state.currentDate;
      while (cursor <= nextDate) {
        this.state.currentDate = cursor;
        const tr = (this.state.trainingDays || {})[cursor];
        if (tr && !tr.done) {
          const ups = this.processTrainingOnDate(cursor, false);
          trainingsRun++;
          totalUpgrades += ups.length;
        }
        if (cursor !== nextDate && News) {
          News.runDailyWorldEvents(this.state, this.state.userTeamId, this.isTransferWindowOpen(), Engine, Data);
        }
        if (this.state.preseason && !this.state.preseason.championId && this.state.preseason.date === cursor && !this.getUserPreseasonFixture()) {
          this.simulatePreseasonStage(true);
        }
        if (this.state.copaLnf && !this.state.copaLnf.championId && this.state.copaLnf.date === cursor && !this.getUserCopaLnfFixture()) {
          this.simulateCopaLnfStage(true);
        }
        if (cursor === nextDate) break;
        cursor = Engine.addDays(cursor, 1);
        Data.recoverDailyEnergy(this.state.league.teams, 1);
      }
      this.state.currentDate = nextDate;
      const [y, m] = nextDate.split("-").map(Number);
      this.calendarYear = y;
      this.calendarMonth = m;
      this.selectedCalendarDate = nextDate;
      this.save();
      const trNote = trainingsRun > 0 ? ` · ${trainingsRun} treino(s) realizado(s) (${totalUpgrades} evolução(ões))` : "";
      UI.showToast(`Dia de jogo (${Engine.formatDateBR(nextDate)})${trNote}!`);
      this.render();
    },

    simUntilDate(targetDate) {
      if (!targetDate || targetDate <= this.state.currentDate) return;
      let simCount = 0;
      let trainingsRun = 0;
      let cursor = this.state.currentDate;
      while (cursor <= targetDate) {
        this.state.currentDate = cursor;
        const tr = (this.state.trainingDays || {})[cursor];
        if (tr && !tr.done) {
          this.processTrainingOnDate(cursor, false);
          trainingsRun++;
        }
        if (News) {
          News.runDailyWorldEvents(this.state, this.state.userTeamId, this.isTransferWindowOpen(), Engine, Data);
        }
        if (this.state.preseason && !this.state.preseason.championId && this.state.preseason.date && this.state.preseason.date === cursor) {
          this.simulatePreseasonStage(true);
          simCount++;
        }
        if (this.state.copaLnf && !this.state.copaLnf.championId && this.state.copaLnf.date && this.state.copaLnf.date === cursor) {
          this.simulateCopaLnfStage(true);
          simCount++;
        }
        const round = this.state.schedule[this.state.currentRoundIdx];
        if (round && round.date && round.date === cursor) {
          this.simulateSingleRoundAuto();
          simCount++;
        } else if (this.state.playoffs && !this.state.playoffs.championId && this.state.playoffs.date && this.state.playoffs.date === cursor) {
          this.state.playoffs.matches.forEach((fx) => {
            if (!fx.played) {
              const res = Engine.quickSimulateMatch(this.getTeamById(fx.homeId), this.getTeamById(fx.awayId), true);
              fx.played = true;
              fx.homeScore = res.homeScore;
              fx.awayScore = res.awayScore;
              fx.penalties = res.penalties;
              fx.winnerId = res.winnerId;
              this.applyRoundFinances(res.homeId, res.awayId, res.homeScore, res.awayScore);
            }
          });
          this.state.playoffs = Engine.advancePlayoffStage(this.state.playoffs);
          if (this.state.playoffs.championId) {
            if (News) News.generateEndOfSeasonJobOffers(this.state, this.state.userTeamId, Engine);
            this.crownBestPlayerOfYear(this.state.playoffs.championId, true);
          }
          simCount++;
        }
        if (cursor === targetDate) break;
        cursor = Engine.addDays(cursor, 1);
        Data.recoverDailyEnergy(this.state.league.teams, 1);
      }
      this.state.currentDate = targetDate;
      const [y, m] = this.state.currentDate.split("-").map(Number);
      this.calendarYear = y;
      this.calendarMonth = m;
      this.selectedCalendarDate = this.state.currentDate;
      this.save();
      UI.showToast(`Simulado até ${Engine.formatDateBR(targetDate)}: ${simCount} jogo(s) e ${trainingsRun} treino(s).`);
      this.render();
    },

    applyPromotionAndRelegation(newSeason) {
      if (!this.state.division || !Array.isArray(this.state.sisterTeams) || this.state.sisterTeams.length < 4) {
        return null;
      }

      // Simula classificação rápida da outra divisão nesta carreira
      const sisterStandings = Engine.createStandings(this.state.sisterTeams);
      const sisterSched = Engine.generateSchedule(this.state.sisterTeams);
      sisterSched.forEach((r) =>
        r.matches.forEach((fx) => {
          const h = this.state.sisterTeams.find((t) => t.id === fx.homeId);
          const a = this.state.sisterTeams.find((t) => t.id === fx.awayId);
          const res = Engine.quickSimulateMatch(h, a, false);
          const sh = sisterStandings[h.id];
          const sa = sisterStandings[a.id];
          sh.played++; sa.played++;
          sh.gf += res.homeScore; sh.ga += res.awayScore;
          sa.gf += res.awayScore; sa.ga += res.homeScore;
          if (res.homeScore > res.awayScore) { sh.wins++; sh.pts += 3; sa.losses++; }
          else if (res.awayScore > res.homeScore) { sa.wins++; sa.pts += 3; sh.losses++; }
          else { sh.draws++; sa.draws++; sh.pts++; sa.pts++; }
        })
      );

      const curSorted = Engine.getSortedStandings(this.state.standings);
      const sisSorted = Engine.getSortedStandings(sisterStandings);

      let lnfTeams, silverTeams, promoted, relegated;

      if (this.state.division === "lnf") {
        const relegIds = new Set(curSorted.slice(-4).map((r) => r.teamId));
        const promoIds = new Set(sisSorted.slice(0, 4).map((r) => r.teamId));

        relegated = this.state.league.teams.filter((t) => relegIds.has(t.id));
        const stayedLnf = this.state.league.teams.filter((t) => !relegIds.has(t.id));
        promoted = this.state.sisterTeams.filter((t) => promoIds.has(t.id));
        const stayedSilver = this.state.sisterTeams.filter((t) => !promoIds.has(t.id));

        lnfTeams = [...stayedLnf, ...promoted];
        silverTeams = [...stayedSilver, ...relegated];
      } else {
        const promoIds = new Set(curSorted.slice(0, 4).map((r) => r.teamId));
        const relegIds = new Set(sisSorted.slice(-4).map((r) => r.teamId));

        promoted = this.state.league.teams.filter((t) => promoIds.has(t.id));
        const stayedSilver = this.state.league.teams.filter((t) => !promoIds.has(t.id));
        relegated = this.state.sisterTeams.filter((t) => relegIds.has(t.id));
        const stayedLnf = this.state.sisterTeams.filter((t) => !relegIds.has(t.id));

        lnfTeams = [...stayedLnf, ...promoted];
        silverTeams = [...stayedSilver, ...relegated];
      }

      // Verifica em qual divisão o clube do usuário vai jogar a nova temporada!
      const userInLnf = lnfTeams.some((t) => t.id === this.state.userTeamId);
      if (userInLnf) {
        this.state.division = "lnf";
        this.state.league.leagueName = `LNF ${newSeason} (Liga Nacional de Futsal)`;
        this.state.league.teams = lnfTeams;
        this.state.sisterTeams = silverTeams;
      } else {
        this.state.division = "silver";
        this.state.league.leagueName = `LNF Silver ${newSeason}`;
        this.state.league.teams = silverTeams;
        this.state.sisterTeams = lnfTeams;
      }

      return {
        promotedNames: promoted.map((t) => t.name),
        relegatedNames: relegated.map((t) => t.name),
        userDivision: this.state.division
      };
    },

    updateHeader() {
      const userTeam = this.getUserTeam();
      document.getElementById("league-subtitle").textContent = this.state.league.leagueName;
      const datePill = document.getElementById("date-pill");
      if (datePill) datePill.textContent = Engine.formatDateBR(this.state.currentDate || "2026-03-01");
      const pill = document.getElementById("user-team-pill");
      pill.innerHTML = userTeam.logo
        ? `<span class="club-inline"><img class="club-logo" src="${userTeam.logo}" width="26" height="26" alt="" /> <strong>${userTeam.name}</strong></span>`
        : `<strong>${userTeam.name}</strong>`;

      const budgetEl = document.getElementById("topbar-budget");
      const budgetWrap = document.getElementById("topbar-budget-wrap");
      if (budgetEl) {
        budgetEl.textContent = this.state.isNationalMode ? "Seleção" : Data.formatMoney(userTeam.budget || 0);
      }
      if (budgetWrap) {
        budgetWrap.style.display = this.state.isNationalMode ? "none" : "flex";
      }

      const total = this.state.schedule.length;
      const current = Math.min(this.state.currentRoundIdx + 1, total);
      const done = this.state.currentRoundIdx >= total;
      const po = this.state.playoffs;
      document.getElementById("round-pill").textContent = !done
        ? `Rodada ${current}/${total}`
        : po && !po.championId
        ? `Mata-Mata · ${po.stage}`
        : "Temporada Encerrada";

      const isCupOnly = (this.state.schedule || []).length === 0;
      const isNat = Boolean(this.state.isNationalMode);
      document.querySelectorAll(".nav-btn").forEach((btn) => {
        if (btn.dataset.tab === "market") {
          btn.style.display = isNat ? "none" : "";
        }
        if (btn.dataset.tab === "standings") {
          const sp = btn.querySelector("span:last-child");
          if (sp) sp.textContent = isCupOnly ? "Chaveamento" : "Competições";
          else btn.textContent = isCupOnly ? "Chaveamento" : "Competições";
        }
        btn.classList.toggle("active", btn.dataset.tab === this.activeTab);
      });

      const outgoingActionable = (this.state.outgoingOffers || []).filter(
        (o) => o.status === "accepted" || o.status === "counter"
      ).length;
      const pending =
        (this.state.offers ? this.state.offers.length : 0) +
        (this.state.jobOffers ? this.state.jobOffers.length : 0) +
        outgoingActionable;
      const badge = document.getElementById("news-badge");
      if (badge) {
        badge.textContent = String(pending);
        badge.style.display = pending > 0 ? "inline-block" : "none";
      }
      const bellBadge = document.getElementById("bell-badge");
      if (bellBadge) {
        bellBadge.textContent = String(pending);
        bellBadge.style.display = pending > 0 ? "inline-flex" : "none";
      }
    },

    render() {
      const shell = document.getElementById("app-shell");
      const sidebar = document.getElementById("mgr-sidebar");
      const topbar = document.getElementById("app-topbar");
      const main = document.getElementById("main-content");

      if (this.showStartScreen) {
        if (shell) shell.classList.remove("mgr-mode");
        if (sidebar) sidebar.classList.add("hidden");
        if (topbar) topbar.classList.add("hidden");
        main.innerHTML = UI.renderStartScreen(this);
        this.bindStartScreenEvents();
        return;
      }

      if (shell) shell.classList.add("mgr-mode");
      if (sidebar) sidebar.classList.remove("hidden");
      if (topbar) topbar.classList.remove("hidden");
      this.updateHeader();

      if (this.activeTab === "home") main.innerHTML = UI.renderHomeDashboardTab(this);
      else if (this.activeTab === "squad") main.innerHTML = UI.renderSquadTab(this);
      else if (this.activeTab === "calendar") main.innerHTML = UI.renderCalendarTab(this);
      else if (this.activeTab === "news") main.innerHTML = UI.renderNewsTab(this);
      else if (this.activeTab === "match") main.innerHTML = UI.renderMatchTab(this);
      else if (this.activeTab === "standings") main.innerHTML = UI.renderStandingsTab(this);
      else if (this.activeTab === "market") main.innerHTML = UI.renderMarketTab(this);
      else if (this.activeTab === "editor") main.innerHTML = UI.renderEditorTab(this);
      else main.innerHTML = UI.renderHomeDashboardTab(this);

      this.bindViewEvents();

      if (this.activeTab === "match" && this.liveMatch) {
        Court.syncLiveAnimation(this.liveMatch, Boolean(this.matchTimer), this.matchSpeed);
      } else if (this.activeTab === "squad") {
        const preview = document.getElementById("tactical-preview");
        Court.drawTacticalPreview(preview, this.getUserTeam());
      }
    },

    openPlayModeModal() {
      const old = document.getElementById("qf-play-modal");
      if (old) old.remove();

      const ic = (name, cls) => (window.FM.Icons ? window.FM.Icons.get(name, cls) : "");
      const savedJourney = window.FM.JourneyData ? window.FM.JourneyData.loadJourney() : null;
      const overlay = document.createElement("div");
      overlay.id = "qf-play-modal";
      overlay.className = "event-overlay";
      overlay.innerHTML = `
        <div class="event-card" style="max-width:640px;width:92vw;text-align:left">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
            <div>
              <div class="event-kicker">ESCOLHA COMO JOGAR</div>
              <h2 style="margin:4px 0 0;font-size:1.35rem">Qual modo você quer jogar agora?</h2>
            </div>
            <button type="button" class="btn btn-sm" id="btn-close-play-modal">Fechar</button>
          </div>

          <div class="qf-play-modal-grid">
            <div class="qf-play-mode-card">
              <div>
                <span class="pos-badge pos-ALA" style="margin-bottom:8px;display:inline-block">TREINADOR</span>
                <h3 style="margin:0 0 6px;font-size:1.15rem">${ic("futsal-ball", "qf-green")} Modo Manager</h3>
                <p class="muted" style="font-size:0.84rem;line-height:1.45">Comande clubes reais da LNF, LNF Silver, Brasileiro, Taça Brasil, Copa LNF e Desafio dos Estados. Monte táticas, gerencie finanças e busque títulos.</p>
              </div>
              <button type="button" class="btn btn-primary" id="btn-modal-manager" style="width:100%">Entrar no Modo Manager</button>
            </div>

            <div class="qf-play-mode-card amber">
              <div>
                <span class="pos-badge pos-PIVO" style="margin-bottom:8px;display:inline-block">CARREIRA DE ATLETA</span>
                <h3 style="margin:0 0 6px;font-size:1.15rem">${ic("sparkle", "qf-gold")} Modo Minha Jornada</h3>
                <p class="muted" style="font-size:0.84rem;line-height:1.45">Crie seu atleta da várzea até a Seleção Brasileira, evolua atributos e habilidades especiais, dispute minigames e viva grandes momentos em quadra.</p>
              </div>
              <button type="button" class="btn btn-amber" id="btn-modal-journey" style="width:100%">
                ${savedJourney ? `Continuar (${savedJourney.athlete.nickname})` : "Entrar em Minha Jornada"}
              </button>
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(overlay);
      const close = () => overlay.remove();
      overlay.querySelector("#btn-close-play-modal").addEventListener("click", close);
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) close();
      });
      overlay.querySelector("#btn-modal-manager").addEventListener("click", () => {
        close();
        this.startView = "manager_setup";
        this.mobileStartView = "manager_setup";
        this.render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
      overlay.querySelector("#btn-modal-journey").addEventListener("click", () => {
        close();
        if (window.FM.JourneyUI) window.FM.JourneyUI.open(false);
      });
    },

    bindStartScreenEvents() {
      const openJourney = (forceNew) => {
        if (window.FM.JourneyUI) window.FM.JourneyUI.open(forceNew);
      };
      const openManagerPage = () => {
        this.startView = "manager_setup";
        this.mobileStartView = "manager_setup";
        this.render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };

      const btnBackHome = document.getElementById("btn-start-back-home") || document.getElementById("btn-mobile-back-home");
      if (btnBackHome) {
        btnBackHome.addEventListener("click", () => {
          this.startView = "home";
          this.mobileStartView = "home";
          this.render();
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
      }

      const btnHeaderPlay = document.getElementById("btn-header-play");
      if (btnHeaderPlay) {
        btnHeaderPlay.addEventListener("click", () => this.openPlayModeModal());
      }

      const btnFooterPlay = document.getElementById("btn-footer-play");
      if (btnFooterPlay) {
        btnFooterPlay.addEventListener("click", () => this.openPlayModeModal());
      }

      const btnHeroMobile = document.getElementById("btn-hero-mobile");
      if (btnHeroMobile && btnHeroMobile.dataset.apkReady === "false") {
        btnHeroMobile.addEventListener("click", (e) => {
          e.preventDefault();
          UI.showToast("Versão Mobile (APK) em preparação — em breve disponível para download!");
        });
      }

      const btnHeaderJourney = document.getElementById("btn-header-journey");
      if (btnHeaderJourney) btnHeaderJourney.addEventListener("click", () => openJourney(false));

      const btnHeroJourney = document.getElementById("btn-hero-journey");
      if (btnHeroJourney) btnHeroJourney.addEventListener("click", () => openJourney(false));

      const btnHeaderManager = document.getElementById("btn-header-manager");
      if (btnHeaderManager) btnHeaderManager.addEventListener("click", openManagerPage);

      const btnHeroManager = document.getElementById("btn-hero-manager");
      if (btnHeroManager) btnHeroManager.addEventListener("click", openManagerPage);

      const btnHowto = document.getElementById("btn-header-howto");
      if (btnHowto) {
        btnHowto.addEventListener("click", () => {
          UI.showEventScreen({
            kind: "new-club",
            kicker: "COMO JOGAR O QUINTA FALTA",
            title: "Dois Modos de Futsal Brasileiro",
            subtitle: "No Modo Manager, comande clubes reais da LNF, LNF Silver, Brasileiro, Taça Brasil, Copa LNF e Desafio dos Estados. Em Minha Jornada, crie seu atleta, faça treinos pré-jogo, jogue extras na várzea e chegue à Seleção!",
            highlight: "5 Faltas = Tiro Livre de 10m!",
            stats: [
              { label: "Manager", value: "3 Slots" },
              { label: "Competições", value: "LNF + Copas" },
              { label: "Carreira", value: "100% Brasil" }
            ],
            cta: "Entendi, bora jogar!"
          });
        });
      }

      const btnContJourney = document.getElementById("btn-continue-journey");
      if (btnContJourney) {
        btnContJourney.addEventListener("click", () => openJourney(false));
      }

      const btnNewJourney = document.getElementById("btn-new-journey");
      if (btnNewJourney) {
        btnNewJourney.addEventListener("click", () => openJourney(true));
      }

      document.querySelectorAll("[data-pick-slot]").forEach((card) => {
        card.addEventListener("click", (e) => {
          if (e.target.closest("button")) return;
          this.selectedNewCareerSlot = Number(card.dataset.pickSlot);
          this.render();
        });
      });

      document.querySelectorAll("[data-load-slot]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const slot = Number(btn.dataset.loadSlot);
          const loaded = Storage.loadSlot(slot);
          if (!loaded) return;
          this.stopTimer();
          this.liveMatch = null;
          this.activeSlot = slot;
          this.hydrateLoadedState(loaded);
          this.showStartScreen = false;
          this.activeTab = "home";
          this.render();
        });
      });

      document.querySelectorAll("[data-delete-slot]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const slot = Number(btn.dataset.deleteSlot);
          Storage.deleteSlot(slot);
          this.selectedNewCareerSlot = slot;
          UI.showToast(`Slot ${slot} apagado!`);
          this.render();
        });
      });

      document.querySelectorAll("[data-select-comp]").forEach((card) => {
        card.addEventListener("click", () => {
          this.selectedCompetition = card.dataset.selectComp;
          this.selectedStartClubId = null;
          this.render();
        });
      });

      document.querySelectorAll("[data-select-club]").forEach((card) => {
        card.addEventListener("click", () => {
          this.selectedStartClubId = card.dataset.selectClub;
          this.render();
        });
      });

      document.querySelectorAll("[data-start-new-career]").forEach((btnStartNew) => {
        btnStartNew.addEventListener("click", () => {
          const slots = Storage.getSlotsSummary();
          const firstEmpty = slots.find((s) => s.empty);
          const slotToUse = this.selectedNewCareerSlot || (firstEmpty ? firstEmpty.slot : 1);
          const previewTeams = this.getPreviewTeamsForComp(this.selectedCompetition);
          const clubId =
            this.selectedStartClubId && previewTeams.some((t) => t.id === this.selectedStartClubId)
              ? this.selectedStartClubId
              : previewTeams[0].id;
          this.startCompetition(this.selectedCompetition, clubId, slotToUse);
        });
      });

      const startImport = document.getElementById("start-import-patch");
      if (startImport) {
        startImport.addEventListener("change", (e) => {
          const file = e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            try {
              const parsed = JSON.parse(reader.result);
              const check = Data.validateLeaguePatch(parsed);
              if (!check.ok) {
                UI.showToast(`Erro no patch: ${check.error}`);
                return;
              }
              parsed.teams.forEach((t) => {
                t.short = t.short || t.name.slice(0, 3).toUpperCase();
                t.color = t.color || "#3b82f6";
                t.formation = t.formation || "3-1";
                t.mentality = t.mentality || "balanced";
                if (!Array.isArray(t.starters) || t.starters.length < 5) {
                  t.starters = t.players.slice(0, 5).map((p) => p.id);
                }
                t.players.forEach((p) => {
                  p.energy = 100;
                  p.goals = 0;
                  p.age = Number(p.age) || 24;
                });
              });
              this.stopTimer();
              this.liveMatch = null;
              this.state = createFreshState(parsed);
              this.editorTeamId = this.state.userTeamId;
              this.showStartScreen = false;
              this.activeTab = "squad";
              this.save();
              UI.showToast(`Patch "${parsed.leagueName}" carregado!`);
              this.render();
            } catch (err) {
              UI.showToast("Arquivo JSON inválido.");
            }
          };
          reader.readAsText(file);
        });
      }
    },

    bindViewEvents() {
      const userTeam = this.getUserTeam();

      document.querySelectorAll("[data-dash-go]").forEach((el) => {
        el.addEventListener("click", () => {
          this.activeTab = el.dataset.dashGo;
          this.render();
        });
      });

      // Squad events
      document.querySelectorAll("[data-swap-starter]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.swapStarter;
          if (!this.selectedSwapStarter) {
            this.selectedSwapStarter = id;
          } else if (this.selectedSwapStarter === id) {
            this.selectedSwapStarter = null;
          } else {
            // Garante que starters tenha exatamente os 5 em quadra antes de inverter
            const onCourtIds = Engine.getOnCourtPlayers(userTeam).map((p) => p.id);
            userTeam.starters = onCourtIds.slice();
            const idxA = userTeam.starters.indexOf(this.selectedSwapStarter);
            const idxB = userTeam.starters.indexOf(id);
            if (idxA >= 0 && idxB >= 0) {
              const tmp = userTeam.starters[idxA];
              userTeam.starters[idxA] = userTeam.starters[idxB];
              userTeam.starters[idxB] = tmp;
              this.selectedSwapStarter = null;
              this.save();
              UI.showToast("Posições invertidas no quinteto titular!");
            } else {
              this.selectedSwapStarter = id;
            }
          }
          this.render();
        });
      });

      const btnSaveLineup = document.getElementById("btn-save-lineup");
      if (btnSaveLineup) {
        btnSaveLineup.addEventListener("click", () => {
          const onCourtIds = Engine.getOnCourtPlayers(userTeam).map((p) => p.id);
          userTeam.starters = onCourtIds.slice();
          userTeam.savedLineup = {
            starters: onCourtIds.slice(),
            formation: userTeam.formation,
            mentality: userTeam.mentality,
            trainingFocus: userTeam.trainingFocus || "balanced"
          };
          this.save();
          UI.showToast("Escalação salva! Este quinteto será mantido nos próximos jogos.");
          this.render();
        });
      }

      const btnAutoRotate = document.getElementById("btn-auto-rotate");
      if (btnAutoRotate) {
        btnAutoRotate.addEventListener("click", () => {
          const slots = Data.getFormationSlots(userTeam.formation);
          const available = userTeam.players.filter((p) => !p.suspended);
          const chosen = [];
          const used = new Set();
          slots.forEach((slotPos) => {
            const best = available
              .filter((p) => !used.has(p.id))
              .sort((a, b) => {
                const scoreA = Data.calcEffectiveOverall(a, slotPos) * Data.getFatiguePenalty(a.energy).multiplier;
                const scoreB = Data.calcEffectiveOverall(b, slotPos) * Data.getFatiguePenalty(b.energy).multiplier;
                return scoreB - scoreA;
              })[0];
            if (best) {
              chosen.push(best.id);
              used.add(best.id);
            }
          });
          if (chosen.length === 5) {
            userTeam.starters = chosen;
            this.selectedSwapStarter = null;
            this.save();
            UI.showToast("Quinteto ajustado com os jogadores mais descansados e eficientes!");
            this.render();
          }
        });
      }

      const btnRestoreLineup = document.getElementById("btn-restore-lineup");
      if (btnRestoreLineup) {
        btnRestoreLineup.addEventListener("click", () => {
          if (!userTeam.savedLineup) return;
          const validIds = new Set(userTeam.players.map((p) => p.id));
          const restored = userTeam.savedLineup.starters.filter((id) => validIds.has(id));
          if (restored.length === 5) {
            userTeam.starters = restored.slice();
          }
          userTeam.formation = userTeam.savedLineup.formation || userTeam.formation;
          userTeam.mentality = userTeam.savedLineup.mentality || userTeam.mentality;
          userTeam.trainingFocus = userTeam.savedLineup.trainingFocus || "balanced";
          this.selectedSwapStarter = null;
          this.save();
          UI.showToast("Escalação salva restaurada!");
          this.render();
        });
      }

      document.querySelectorAll("[data-swap-bench]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (!this.selectedSwapStarter) return;
          const benchId = btn.dataset.swapBench;
          const onCourtIds = Engine.getOnCourtPlayers(userTeam).map((p) => p.id);
          userTeam.starters = onCourtIds.slice();
          const idx = userTeam.starters.indexOf(this.selectedSwapStarter);
          if (idx >= 0) {
            userTeam.starters[idx] = benchId;
            this.selectedSwapStarter = null;
            this.save();
            this.render();
          }
        });
      });

      const selForm = document.getElementById("sel-formation");
      if (selForm) {
        selForm.addEventListener("change", (e) => {
          userTeam.formation = e.target.value;
          this.save();
          this.render();
        });
      }

      const selMent = document.getElementById("sel-mentality");
      if (selMent) {
        selMent.addEventListener("change", (e) => {
          userTeam.mentality = e.target.value;
          this.save();
        });
      }

      const selTrain = document.getElementById("sel-training");
      if (selTrain) {
        selTrain.addEventListener("change", (e) => {
          userTeam.trainingFocus = e.target.value;
          this.save();
          UI.showToast("Foco de treino atualizado!");
        });
      }

      const selClub = document.getElementById("sel-user-club");
      if (selClub) {
        selClub.addEventListener("change", (e) => {
          if (this.liveMatch) {
            UI.showToast("Finalize a partida atual antes de trocar de clube.");
            e.target.value = this.state.userTeamId;
            return;
          }
          this.state.userTeamId = e.target.value;
          this.selectedSwapStarter = null;
          this.save();
          this.render();
          const switchedClub = this.getUserTeam();
          if (switchedClub) {
            const avgOvr = Math.round(
              switchedClub.players.reduce((s, p) => s + Data.calcOverall(p), 0) / Math.max(1, switchedClub.players.length)
            );
            UI.showEventScreen({
              kind: "new-club",
              kicker: "NOVO TIME A COMANDAR",
              club: switchedClub,
              title: switchedClub.name,
              subtitle: `Você assumiu o comando técnico do ${switchedClub.name}!`,
              highlight: this.state.league.leagueName,
              stats: [
                { label: "Elenco", value: `${switchedClub.players.length} atletas` },
                { label: "Força Média", value: `${avgOvr} OVR` },
                { label: "Caixa", value: Data.formatMoney(switchedClub.budget || 0) }
              ],
              cta: "Começar Trabalho"
            });
          }
        });
      }

      const btnSquadAdvance = document.getElementById("btn-squad-advance");
      if (btnSquadAdvance) {
        btnSquadAdvance.addEventListener("click", () => this.advanceToNextMatch());
      }

      const btnGoMatch = document.getElementById("btn-go-match");
      if (btnGoMatch) {
        btnGoMatch.addEventListener("click", () => this.startLiveRoundMatch());
      }

      const btnGoCopaLnf = document.getElementById("btn-go-copa-lnf");
      if (btnGoCopaLnf) {
        btnGoCopaLnf.addEventListener("click", () => this.startCopaLnfMatch());
      }

      const btnGoPreseason = document.getElementById("btn-go-preseason");
      if (btnGoPreseason) {
        btnGoPreseason.addEventListener("click", () => this.startPreseasonMatch());
      }

      const btnSkipPreseason = document.getElementById("btn-skip-preseason");
      if (btnSkipPreseason) {
        btnSkipPreseason.addEventListener("click", () => {
          while (this.state.preseason && !this.state.preseason.championId) {
            this.simulatePreseasonStage(true);
          }
          this.save();
          UI.showToast("Torneio de Pré-Temporada simulado!");
          this.render();
        });
      }

      document.querySelectorAll("[data-standings-view]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.standingsView = btn.dataset.standingsView;
          this.render();
        });
      });

      const btnGoPlayoffs = document.getElementById("btn-go-playoffs");
      if (btnGoPlayoffs) {
        btnGoPlayoffs.addEventListener("click", () => {
          this.activeTab = "match";
          this.render();
        });
      }

      const btnStartPlayoff = document.getElementById("btn-start-playoff-match");
      if (btnStartPlayoff) {
        btnStartPlayoff.addEventListener("click", () => this.startPlayoffMatch());
      }

      const btnSimPlayoff = document.getElementById("btn-sim-playoff-stage");
      if (btnSimPlayoff) {
        btnSimPlayoff.addEventListener("click", () => this.simulatePlayoffStage());
      }

      const btnNewSeason = document.getElementById("btn-new-season");
      if (btnNewSeason) {
        btnNewSeason.addEventListener("click", () => {
          this.applyEndOfSeasonSponsorshipBonuses(this.state.playoffs ? this.state.playoffs.championId : null);
          const prevDivision = this.state.division;
          this.state.league.season = (this.state.league.season || 2026) + 1;
          const newStart = `${this.state.league.season}-03-01`;

          const mov = this.applyPromotionAndRelegation(this.state.league.season);

          this.state.currentDate = newStart;
          Data.progressSeasonPlayers(this.state.league.teams);
          if (Array.isArray(this.state.sisterTeams)) {
            Data.progressSeasonPlayers(this.state.sisterTeams);
          }
          this.state.schedule =
            this.state.schedule.length === 0 ? [] : Engine.generateSchedule(this.state.league.teams, newStart);
          this.state.trainingDays = Engine.generateTrainingCalendar(newStart, this.state.schedule);
          this.state.standings = Engine.createStandings(this.state.league.teams);
          this.state.currentRoundIdx = 0;
          this.state.playoffs =
            this.state.schedule.length === 0 ? Engine.createCupBracket(this.state.league.teams, newStart) : null;
          this.state.copaLnf = null;
          const userTeamNewSeason = this.getUserTeam();
          this.state.preseason =
            !this.state.isNationalMode && this.state.schedule.length > 0 && userTeamNewSeason
              ? Engine.createPreseasonBracket(userTeamNewSeason, buildPreseasonGuests(userTeamNewSeason), newStart)
              : null;
          this.standingsView = "league";
          this.state.jobOffers = [];
          this.state.offers = [];
          this.state.outgoingOffers = [];
          this.calendarYear = this.state.league.season;
          this.calendarMonth = 3;
          this.selectedCalendarDate = newStart;

          if (mov && News) {
            News.addNews(this.state, {
              date: newStart,
              category: "LIGA",
              title: `Acesso & Rebaixamento ${this.state.league.season}: sobem 4, caem 4!`,
              body: `Subiram para a LNF: ${mov.promotedNames.join(", ")}. Rebaixados para a LNF Silver: ${mov.relegatedNames.join(", ")}.`
            });
          }

          this.save();
          if (mov && prevDivision === "silver" && mov.userDivision === "lnf") {
            UI.showToast(`PARABÉNS! Você subiu para a Elite da LNF ${this.state.league.season}!`);
          } else if (mov && prevDivision === "lnf" && mov.userDivision === "silver") {
            UI.showToast(`Rebaixado! Você disputará a LNF Silver ${this.state.league.season}.`);
          } else {
            UI.showToast(`Temporada ${this.state.league.season} iniciada! Elencos evoluíram.`);
          }
          this.render();
        });
      }

      // Calendar events
      const btnCalPrev = document.getElementById("btn-cal-prev");
      if (btnCalPrev) {
        btnCalPrev.addEventListener("click", () => {
          const [cy, cm] = (this.state.currentDate || "2026-03-01").split("-").map(Number);
          let y = this.calendarYear || cy;
          let m = (this.calendarMonth || cm) - 1;
          if (m < 1) { m = 12; y -= 1; }
          this.calendarYear = y;
          this.calendarMonth = m;
          this.render();
        });
      }

      const btnCalNext = document.getElementById("btn-cal-next");
      if (btnCalNext) {
        btnCalNext.addEventListener("click", () => {
          const [cy, cm] = (this.state.currentDate || "2026-03-01").split("-").map(Number);
          let y = this.calendarYear || cy;
          let m = (this.calendarMonth || cm) + 1;
          if (m > 12) { m = 1; y += 1; }
          this.calendarYear = y;
          this.calendarMonth = m;
          this.render();
        });
      }

      const btnCalToday = document.getElementById("btn-cal-today");
      if (btnCalToday) {
        btnCalToday.addEventListener("click", () => {
          const [cy, cm] = (this.state.currentDate || "2026-03-01").split("-").map(Number);
          this.calendarYear = cy;
          this.calendarMonth = cm;
          this.selectedCalendarDate = this.state.currentDate;
          this.render();
        });
      }

      document.querySelectorAll("[data-cal-date]").forEach((cell) => {
        cell.addEventListener("click", () => {
          this.selectedCalendarDate = cell.dataset.calDate;
          this.render();
        });
      });

      const btnRunTr = document.getElementById("btn-run-training-today");
      if (btnRunTr) {
        btnRunTr.addEventListener("click", () => {
          this.processTrainingOnDate(this.state.currentDate, true);
          this.save();
          this.render();
        });
      }

      const btnAdvDay = document.getElementById("btn-advance-day");
      if (btnAdvDay) btnAdvDay.addEventListener("click", () => this.advanceOneDay());

      const btnAdvNext = document.getElementById("btn-advance-next-match");
      if (btnAdvNext) btnAdvNext.addEventListener("click", () => this.advanceToNextMatch());

      const btnCalPlayToday = document.getElementById("btn-cal-play-today");
      if (btnCalPlayToday) {
        btnCalPlayToday.addEventListener("click", () => {
          const info = this.getNextMatchInfo();
          if (info && info.kind === "preseason") this.startPreseasonMatch();
          else if (info && info.kind === "copaLnf") this.startCopaLnfMatch();
          else if (this.state.schedule[this.state.currentRoundIdx]) this.startLiveRoundMatch();
          else if (this.state.playoffs) this.startPlayoffMatch();
        });
      }

      const btnSimUntil = document.getElementById("btn-sim-until-date");
      if (btnSimUntil) {
        btnSimUntil.addEventListener("click", () => this.simUntilDate(btnSimUntil.dataset.targetDate));
      }

      // News & Offers events
      document.querySelectorAll("[data-accept-offer]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const offers = this.state.offers || [];
          const idx = offers.findIndex((o) => o.id === btn.dataset.acceptOffer);
          if (idx < 0) return;
          const off = offers[idx];
          if (userTeam.players.length <= 6) {
            UI.showToast("Você precisa manter pelo menos 6 atletas no elenco.");
            return;
          }
          const buyer = this.getTeamById(off.buyerTeamId);
          const pIdx = userTeam.players.findIndex((p) => p.id === off.playerId);
          if (!buyer || pIdx < 0) {
            offers.splice(idx, 1);
            this.render();
            return;
          }
          const player = userTeam.players.splice(pIdx, 1)[0];
          userTeam.starters = userTeam.starters.filter((id) => id !== player.id);
          while (userTeam.starters.length < 5) {
            const next = userTeam.players.find((p) => !userTeam.starters.includes(p.id));
            if (next) userTeam.starters.push(next.id);
            else break;
          }
          userTeam.budget = (userTeam.budget || 0) + off.amount;
          buyer.budget = Math.max(0, (buyer.budget || 0) - off.amount);
          buyer.players.push(player);
          offers.splice(idx, 1);
          if (News) {
            News.addNews(this.state, {
              category: "MERCADO",
              title: `NEGÓCIO FECHADO! ${userTeam.short} vende ${player.name} ao ${buyer.short}`,
              body: `Transferência oficializada por ${Data.formatMoney(off.amount)}.`
            });
          }
          this.save();
          UI.showToast(`${player.name} vendido ao ${buyer.name} por ${Data.formatMoney(off.amount)}!`);
          this.render();
          UI.showEventScreen({
            kind: "sold",
            kicker: "JOGADOR VENDIDO",
            club: buyer,
            title: player.name,
            subtitle: `Transferência oficializada! ${player.name} deixou o ${userTeam.name} rumo ao ${buyer.name}.`,
            highlight: `+ ${Data.formatMoney(off.amount)}`,
            stats: [
              { label: "Posição", value: player.pos },
              { label: "Overall", value: String(Data.calcOverall(player)) },
              { label: "Novo Caixa", value: Data.formatMoney(userTeam.budget || 0) }
            ],
            cta: "Fechar Negócio"
          });
        });
      });

      document.querySelectorAll("[data-reject-offer]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.state.offers = (this.state.offers || []).filter((o) => o.id !== btn.dataset.rejectOffer);
          this.save();
          UI.showToast("Proposta recusada.");
          this.render();
        });
      });

      document.querySelectorAll("[data-accept-job]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const job = (this.state.jobOffers || []).find((j) => j.id === btn.dataset.acceptJob);
          if (!job) return;
          this.state.userTeamId = job.teamId;
          this.editorTeamId = job.teamId;
          this.state.jobOffers = [];
          this.state.offers = [];
          this.state.outgoingOffers = [];
          this.selectedSwapStarter = null;
          if (News) {
            News.addNews(this.state, {
              category: "CARREIRA",
              title: `NOVO COMANDO! Você assumiu o ${job.clubName}!`,
              body: `A diretoria apresentou você oficialmente como novo treinador para a próxima temporada.`
            });
          }
          this.save();
          this.activeTab = "squad";
          UI.showToast(`Bem-vindo ao ${job.clubName}!`);
          this.render();
          const hiredClub = this.getUserTeam();
          if (hiredClub) {
            const avgOvr = Math.round(
              hiredClub.players.reduce((s, p) => s + Data.calcOverall(p), 0) / Math.max(1, hiredClub.players.length)
            );
            UI.showEventScreen({
              kind: "new-club",
              kicker: "NOVO COMANDO OFICIAL",
              club: hiredClub,
              title: hiredClub.name,
              subtitle: `A diretoria apresentou você oficialmente como o novo técnico do ${hiredClub.name}!`,
              highlight: this.state.league.leagueName,
              stats: [
                { label: "Elenco", value: `${hiredClub.players.length} atletas` },
                { label: "Força Média", value: `${avgOvr} OVR` },
                { label: "Caixa", value: Data.formatMoney(hiredClub.budget || 0) }
              ],
              cta: "Assumir o Clube"
            });
          }
        });
      });

      document.querySelectorAll("[data-reject-job]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.state.jobOffers = (this.state.jobOffers || []).filter((j) => j.id !== btn.dataset.rejectJob);
          this.save();
          UI.showToast("Convite recusado.");
          this.render();
        });
      });

      // Market events
      const marketSearch = document.getElementById("market-search-input");
      if (marketSearch) {
        marketSearch.addEventListener("input", (e) => {
          const pos = e.target.selectionStart;
          this.marketSearchQuery = e.target.value;
          this.render();
          const nextInput = document.getElementById("market-search-input");
          if (nextInput) {
            nextInput.focus();
            if (typeof pos === "number") nextInput.setSelectionRange(pos, pos);
          }
        });
      }

      const marketStateFilter = document.getElementById("market-state-filter");
      if (marketStateFilter) {
        marketStateFilter.addEventListener("change", (e) => {
          this.marketStateFilter = e.target.value;
          this.render();
        });
      }

      const marketFilter = document.getElementById("market-pos-filter");
      if (marketFilter) {
        marketFilter.addEventListener("change", (e) => {
          this.marketPosFilter = e.target.value;
          this.render();
        });
      }

      const marketClubPos = document.getElementById("market-club-pos-filter");
      if (marketClubPos) {
        marketClubPos.addEventListener("change", (e) => {
          this.marketPosFilter = e.target.value;
          this.render();
        });
      }

      const marketDivFilter = document.getElementById("market-div-filter");
      if (marketDivFilter) {
        marketDivFilter.addEventListener("change", (e) => {
          this.marketDivFilter = e.target.value;
          this.render();
        });
      }

      const marketClubFilter = document.getElementById("market-club-filter");
      if (marketClubFilter) {
        marketClubFilter.addEventListener("change", (e) => {
          this.marketClubFilter = e.target.value;
          this.render();
        });
      }

      const marketAgeFilter = document.getElementById("market-age-filter");
      if (marketAgeFilter) {
        marketAgeFilter.addEventListener("change", (e) => {
          this.marketAgeFilter = e.target.value;
          this.render();
        });
      }

      const marketOvrFilter = document.getElementById("market-ovr-filter");
      if (marketOvrFilter) {
        marketOvrFilter.addEventListener("change", (e) => {
          this.marketMinOvr = Number(e.target.value) || 0;
          this.render();
        });
      }

      const marketSortFilter = document.getElementById("market-sort-filter");
      if (marketSortFilter) {
        marketSortFilter.addEventListener("change", (e) => {
          this.marketSortBy = e.target.value;
          this.render();
        });
      }

      const btnMarketAffordable = document.getElementById("btn-market-affordable");
      if (btnMarketAffordable) {
        btnMarketAffordable.addEventListener("click", () => {
          this.marketAffordableOnly = !this.marketAffordableOnly;
          this.render();
        });
      }

      const btnMarketReset = document.getElementById("btn-market-reset-filters");
      if (btnMarketReset) {
        btnMarketReset.addEventListener("click", () => {
          this.marketPosFilter = "ALL";
          this.marketClubFilter = "ALL";
          this.marketDivFilter = "ALL";
          this.marketAgeFilter = "ALL";
          this.marketMinOvr = 0;
          this.marketSortBy = "ovr";
          this.marketAffordableOnly = false;
          this.marketSearchQuery = "";
          this.render();
        });
      }

      document.querySelectorAll("[data-sign-free]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (!this.isTransferWindowOpen()) {
            UI.showToast("Janela de transferências fechada! Aguarde o fim da temporada.");
            return;
          }
          const list = this.state.freeAgents || [];
          const idx = list.findIndex((p) => p.id === btn.dataset.signFree);
          if (idx < 0) return;
          const player = list[idx];
          const fee = Data.calcFreeAgentFee(player);
          if ((userTeam.budget || 0) < fee) {
            UI.showToast("Saldo insuficiente!");
            return;
          }
          list.splice(idx, 1);
          userTeam.budget -= fee;
          userTeam.players.push(player);
          this.save();
          UI.showToast(`${player.name} (${player.state}) assinou com ${userTeam.short} por ${Data.formatMoney(fee)}!`);
          this.render();
          requestAnimationFrame(() => {
            UI.showEventScreen({
              kind: "signing",
              kicker: "NOVA CONTRATAÇÃO",
              club: userTeam,
              player,
              title: player.name,
              subtitle: `Reforço dos Extras (${player.state}) apresentado oficialmente no ${userTeam.name}!`,
              highlight: Data.formatMoney(fee),
              stats: [
                { label: "Posição", value: player.pos },
                { label: "Overall", value: String(Data.calcOverall(player)) },
                { label: "Idade", value: `${player.age} anos` }
              ],
              cta: "Bem-vindo ao Clube!"
            });
          });
        });
      });

      document.querySelectorAll("[data-propose-player]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.openProposalModal(btn.dataset.proposeTeam, btn.dataset.proposePlayer);
        });
      });

      document.querySelectorAll("[data-check-outgoing]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.checkOutgoingProposalNow(btn.dataset.checkOutgoing);
        });
      });

      document.querySelectorAll("[data-accept-outgoing]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.finalizeOutgoingProposal(btn.dataset.acceptOutgoing, false);
        });
      });

      document.querySelectorAll("[data-accept-counter]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.finalizeOutgoingProposal(btn.dataset.acceptCounter, true);
        });
      });

      document.querySelectorAll("[data-dismiss-outgoing]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.dismissOutgoingProposal(btn.dataset.dismissOutgoing);
        });
      });

      document.querySelectorAll("[data-sell-player]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (!this.isTransferWindowOpen()) {
            UI.showToast("Janela de transferências fechada! Aguarde o fim da temporada.");
            return;
          }
          if (userTeam.players.length <= 6) return;
          const pIdx = userTeam.players.findIndex((p) => p.id === btn.dataset.sellPlayer);
          if (pIdx < 0) return;
          const player = userTeam.players[pIdx];
          const price = Data.calcSellValue(player);
          userTeam.players.splice(pIdx, 1);
          userTeam.starters = userTeam.starters.filter((id) => id !== player.id);
          while (userTeam.starters.length < 5) {
            const next = userTeam.players.find((p) => !userTeam.starters.includes(p.id));
            if (next) userTeam.starters.push(next.id);
            else break;
          }
          userTeam.budget = (userTeam.budget || 450000) + price;
          // Coloca o jogador em outro clube aleatório da liga
          const others = this.state.league.teams.filter((t) => t.id !== userTeam.id);
          const buyer = others[Math.floor(Math.random() * others.length)];
          if (buyer) buyer.players.push(player);
          this.save();
          UI.showToast(`${player.name} vendido por ${Data.formatMoney(price)}!`);
          this.render();
          UI.showEventScreen({
            kind: "sold",
            kicker: "JOGADOR VENDIDO",
            club: buyer || userTeam,
            title: player.name,
            subtitle: `Negociação concluída! ${player.name} foi transferido para o ${buyer ? buyer.name : "mercado"}.`,
            highlight: `+ ${Data.formatMoney(price)}`,
            stats: [
              { label: "Posição", value: player.pos },
              { label: "Overall", value: String(Data.calcOverall(player)) },
              { label: "Novo Caixa", value: Data.formatMoney(userTeam.budget || 0) }
            ],
            cta: "Confirmar Venda"
          });
        });
      });

      // Match events
      const btnStartMatch = document.getElementById("btn-start-match");
      if (btnStartMatch) {
        btnStartMatch.addEventListener("click", () => this.startLiveRoundMatch());
      }

      const btnTogglePlay = document.getElementById("btn-toggle-play");
      if (btnTogglePlay) {
        btnTogglePlay.addEventListener("click", () => {
          if (this.matchTimer) this.stopTimer();
          else this.startTimer();
          this.render();
        });
      }

      document.querySelectorAll("[data-speed]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.matchSpeed = Number(btn.dataset.speed);
          if (this.matchTimer) this.startTimer();
          this.render();
        });
      });

      const btnSecondHalf = document.getElementById("btn-second-half");
      if (btnSecondHalf) {
        btnSecondHalf.addEventListener("click", () => {
          Engine.startSecondHalf(this.liveMatch);
          this.startTimer();
          this.render();
        });
      }

      const btnFinishRound = document.getElementById("btn-finish-round");
      if (btnFinishRound) {
        btnFinishRound.addEventListener("click", () => this.finishCurrentRound());
      }

      const btnTimeout = document.getElementById("btn-timeout");
      if (btnTimeout && this.liveMatch) {
        btnTimeout.addEventListener("click", () => {
          const team = this.liveMatch.home.id === this.state.userTeamId ? this.liveMatch.home : this.liveMatch.away;
          if (team.timeoutsLeft <= 0) return;
          team.timeoutsLeft -= 1;
          this.stopTimer();
          team.players.forEach((p) => {
            const cap = Math.min(100, (p.matchMaxEnergy || 100) + 6);
            p.matchMaxEnergy = cap;
            p.energy = Math.min(cap, p.energy + 12);
          });
          this.liveMatch.logs.unshift({
            type: "info",
            text: `TEMPO TÉCNICO pedido por ${team.name}! Equipe recupera fôlego (+12%).`
          });
          this.render();
        });
      }

      const btnFlyGK = document.getElementById("btn-fly-gk");
      if (btnFlyGK && this.liveMatch) {
        btnFlyGK.addEventListener("click", () => {
          const team = this.liveMatch.home.id === this.state.userTeamId ? this.liveMatch.home : this.liveMatch.away;
          team.flyGK = !team.flyGK;
          this.liveMatch.logs.unshift({
            type: "info",
            text: `${team.short} ${team.flyGK ? "ativou o GOLEIRO-LINHA!" : "desativou o goleiro-linha."}`
          });
          this.render();
        });
      }

      document.querySelectorAll("[data-coach-opt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (!this.liveMatch || !this.liveMatch.pendingCoachDecision) return;
          const note = Engine.applyCoachDecision(this.liveMatch, this.state.userTeamId, btn.dataset.coachOpt);
          if (note) UI.showToast(note);
          this.startTimer();
          this.render();
        });
      });

      document.querySelectorAll("[data-watch-mode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (!this.liveMatch) return;
          const modeId = btn.dataset.watchMode;
          this.liveMatch.watchMode = modeId;
          const cfg = window.FM.ManagerTactics ? window.FM.ManagerTactics.getWatchMode(modeId) : { speed: 2 };
          this.matchSpeed = cfg.speed || 2;
          if (this.matchTimer) {
            this.stopTimer();
            this.startTimer();
          }
          this.render();
        });
      });

      document.querySelectorAll("[data-take-fk]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (!this.liveMatch || !this.liveMatch.pendingFreeKick) return;
          const fk = this.liveMatch.pendingFreeKick;
          Engine.executeDirectFreeKick(this.liveMatch, fk.atkSide, btn.dataset.takeFk, fk.clock);
          this.startTimer();
          this.render();
        });
      });

      const btnQuickSim = document.getElementById("btn-quick-sim");
      if (btnQuickSim && this.liveMatch) {
        btnQuickSim.addEventListener("click", () => {
          this.stopTimer();
          while (!this.liveMatch.finished) {
            if (this.liveMatch.halftimePaused) Engine.startSecondHalf(this.liveMatch);
            if (this.liveMatch.pendingCoachDecision) this.liveMatch.pendingCoachDecision = null;
            if (this.liveMatch.pendingFreeKick) {
              const fk = this.liveMatch.pendingFreeKick;
              const team = fk.atkSide === "home" ? this.liveMatch.home : this.liveMatch.away;
              const best = team.players.slice().sort((a, b) => b.attrs.fin - a.attrs.fin)[0];
              Engine.executeDirectFreeKick(this.liveMatch, fk.atkSide, best.id, fk.clock);
            }
            Engine.stepMatch(this.liveMatch, null);
          }
          this.render();
        });
      }

      const liveForm = document.getElementById("live-formation");
      if (liveForm && this.liveMatch) {
        liveForm.addEventListener("change", (e) => {
          const team = this.liveMatch.home.id === this.state.userTeamId ? this.liveMatch.home : this.liveMatch.away;
          team.formation = e.target.value;
          this.render();
        });
      }

      const liveMent = document.getElementById("live-mentality");
      if (liveMent && this.liveMatch) {
        liveMent.addEventListener("change", (e) => {
          const team = this.liveMatch.home.id === this.state.userTeamId ? this.liveMatch.home : this.liveMatch.away;
          team.mentality = e.target.value;
        });
      }

      const bindLiveTacticSelect = (elId, field, mapObj) => {
        const el = document.getElementById(elId);
        if (!el || !this.liveMatch) return;
        el.addEventListener("change", (e) => {
          const team = this.liveMatch.home.id === this.state.userTeamId ? this.liveMatch.home : this.liveMatch.away;
          team[field] = e.target.value;
          if (field === "playStyle") {
            team.mentality = e.target.value === "high_press" ? "high" : e.target.value === "low_block" ? "low" : "balanced";
          }
          const lbl = mapObj && mapObj[e.target.value] ? mapObj[e.target.value].label : e.target.value;
          this.liveMatch.logs.unshift({
            type: "info",
            text: `${Engine.formatClock(this.liveMatch.half, this.liveMatch.tick)} — Instrução do técnico (${team.short}): ${lbl}.`
          });
          this.render();
        });
      };
      const MT = window.FM.ManagerTactics;
      bindLiveTacticSelect("live-play-style", "playStyle", MT && MT.PLAY_STYLES);
      bindLiveTacticSelect("live-marking", "marking", MT && MT.MARKING_TYPES);
      bindLiveTacticSelect("live-intensity", "intensity", MT && MT.INTENSITIES);
      bindLiveTacticSelect("live-instruction", "instruction", MT && MT.INSTRUCTIONS);

      const btnAutoSub = document.getElementById("btn-auto-sub");
      if (btnAutoSub && this.liveMatch) {
        btnAutoSub.addEventListener("click", () => {
          const team = this.liveMatch.home.id === this.state.userTeamId ? this.liveMatch.home : this.liveMatch.away;
          const clock = Engine.formatClock(this.liveMatch.half, this.liveMatch.tick);
          const swaps = Engine.autoSubstituteTeam(team, this.liveMatch.logs, clock, false);
          this.liveSubOutId = null;
          if (swaps.length > 0) {
            UI.showToast(`${swaps.length} substituição(ões) automática(s) realizada(s)!`);
          } else {
            UI.showToast("Nenhum reserva mais descansado disponível para substituir.");
          }
          this.render();
        });
      }

      const btnToggleAutoSub = document.getElementById("btn-toggle-autosub");
      if (btnToggleAutoSub && this.liveMatch) {
        btnToggleAutoSub.addEventListener("click", () => {
          const team = this.liveMatch.home.id === this.state.userTeamId ? this.liveMatch.home : this.liveMatch.away;
          team.autoSub = !team.autoSub;
          UI.showToast(team.autoSub ? "Auto-Sub ativado: rodízio automático posição por posição!" : "Auto-Sub desativado.");
          this.render();
        });
      }

      document.querySelectorAll("[data-live-out]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.liveOut;
          if (!this.liveSubOutId) {
            this.liveSubOutId = id;
          } else if (this.liveSubOutId === id) {
            this.liveSubOutId = null;
          } else if (this.liveMatch) {
            const team = this.liveMatch.home.id === this.state.userTeamId ? this.liveMatch.home : this.liveMatch.away;
            const onCourtIds = Engine.getOnCourtPlayers(team).map((p) => p.id);
            team.starters = onCourtIds.slice();
            const idxA = team.starters.indexOf(this.liveSubOutId);
            const idxB = team.starters.indexOf(id);
            if (idxA >= 0 && idxB >= 0) {
              const tmp = team.starters[idxA];
              team.starters[idxA] = team.starters[idxB];
              team.starters[idxB] = tmp;
              this.liveSubOutId = null;
            }
          }
          this.render();
        });
      });

      document.querySelectorAll("[data-live-in]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (!this.liveSubOutId || !this.liveMatch) return;
          const team = this.liveMatch.home.id === this.state.userTeamId ? this.liveMatch.home : this.liveMatch.away;
          const idx = team.starters.indexOf(this.liveSubOutId);
          if (idx >= 0) {
            const outP = team.players.find((p) => p.id === this.liveSubOutId);
            const inP = team.players.find((p) => p.id === btn.dataset.liveIn);
            team.starters[idx] = btn.dataset.liveIn;
            this.liveSubOutId = null;
            this.liveMatch.logs.unshift({
              type: "info",
              text: `Substituição (${team.short}): Sai ${outP.name}, entra ${inP.name}.`
            });
            this.render();
          }
        });
      });

      // Editor & Patch events
      const btnLoadLnf = document.getElementById("btn-load-lnf-2026");
      if (btnLoadLnf && window.FM.LNF_2026_PATCH) {
        btnLoadLnf.addEventListener("click", () => {
          const patch = cloneLnfPatch();
          this.stopTimer();
          this.liveMatch = null;
          this.state = createFreshState(patch);
          this.editorTeamId = this.state.userTeamId;
          this.save();
          UI.showToast(`Patch "${patch.leagueName}" restaurado com 16 times!`);
          this.render();
        });
      }

      const btnLoadSilver = document.getElementById("btn-load-silver-2026");
      if (btnLoadSilver && window.FM.LNF_SILVER_2026_PATCH) {
        btnLoadSilver.addEventListener("click", () => {
          const patch = cloneSilverPatch();
          this.stopTimer();
          this.liveMatch = null;
          this.state = createFreshState(patch);
          this.editorTeamId = this.state.userTeamId;
          this.save();
          UI.showToast(`Patch "${patch.leagueName}" carregado com 16 times!`);
          this.render();
        });
      }

      const btnLoadBrasileiro = document.getElementById("btn-load-brasileiro-2026");
      if (btnLoadBrasileiro && window.FM.BRASILEIRO_2026_PATCH) {
        btnLoadBrasileiro.addEventListener("click", () => {
          const patch = cloneBrasileiroPatch();
          this.stopTimer();
          this.liveMatch = null;
          this.state = createFreshState(patch);
          this.editorTeamId = this.state.userTeamId;
          this.save();
          UI.showToast(`Patch "${patch.leagueName}" carregado com 10 times!`);
          this.render();
        });
      }

      const btnLoadTaca = document.getElementById("btn-load-taca-2026");
      if (btnLoadTaca && window.FM.TACA_BRASIL_2026_PATCH) {
        btnLoadTaca.addEventListener("click", () => {
          const patch = cloneTacaBrasilPatch();
          this.stopTimer();
          this.liveMatch = null;
          this.state = createFreshState(patch);
          this.editorTeamId = this.state.userTeamId;
          this.save();
          UI.showToast(`Patch "${patch.leagueName}" carregado com 10 times!`);
          this.render();
        });
      }

      const btnExport = document.getElementById("btn-export-patch");
      if (btnExport) {
        btnExport.addEventListener("click", () => {
          Storage.downloadLeagueJson(this.state.league);
          UI.showToast("Patch .json exportado!");
        });
      }

      const inputImport = document.getElementById("input-import-patch");
      if (inputImport) {
        inputImport.addEventListener("change", (e) => {
          const file = e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            try {
              const parsed = JSON.parse(reader.result);
              const check = Data.validateLeaguePatch(parsed);
              if (!check.ok) {
                UI.showToast(`Erro no patch: ${check.error}`);
                return;
              }
              // Normaliza campos opcionais
              parsed.teams.forEach((t) => {
                t.short = t.short || t.name.slice(0, 3).toUpperCase();
                t.color = t.color || "#3b82f6";
                t.formation = t.formation || "3-1";
                t.mentality = t.mentality || "balanced";
                if (!Array.isArray(t.starters) || t.starters.length < 5) {
                  t.starters = t.players.slice(0, 5).map((p) => p.id);
                }
                t.players.forEach((p) => {
                  p.energy = 100;
                  p.goals = 0;
                  p.age = Number(p.age) || 24;
                });
              });

              this.stopTimer();
              this.liveMatch = null;
              this.state = createFreshState(parsed);
              this.editorTeamId = this.state.userTeamId;
              this.save();
              UI.showToast(`Patch "${parsed.leagueName}" carregado com sucesso!`);
              this.render();
            } catch (err) {
              UI.showToast("Arquivo JSON inválido.");
            }
          };
          reader.readAsText(file);
        });
      }

      const btnReset = document.getElementById("btn-reset-default");
      if (btnReset) {
        btnReset.addEventListener("click", () => {
          this.stopTimer();
          this.liveMatch = null;
          Storage.clearState();
          this.state = createFreshState(Data.createDefaultLeague());
          this.editorTeamId = this.state.userTeamId;
          this.save();
          UI.showToast("Liga Fictícia (8 times) carregada!");
          this.render();
        });
      }

      const edSelectTeam = document.getElementById("ed-select-team");
      if (edSelectTeam) {
        edSelectTeam.addEventListener("change", (e) => {
          this.editorTeamId = e.target.value;
          this.render();
        });
      }

      const btnSaveTeam = document.getElementById("btn-save-team-info");
      if (btnSaveTeam) {
        btnSaveTeam.addEventListener("click", () => {
          const team = this.getTeamById(this.editorTeamId);
          const name = document.getElementById("ed-team-name").value.trim();
          const short = document.getElementById("ed-team-short").value.trim().toUpperCase();
          const color = document.getElementById("ed-team-color").value;
          if (!name || !short) {
            UI.showToast("Preencha nome e sigla do time.");
            return;
          }
          team.name = name;
          team.short = short;
          team.color = color;
          if (this.state.standings[team.id]) {
            this.state.standings[team.id].name = name;
            this.state.standings[team.id].short = short;
            this.state.standings[team.id].color = color;
          }
          this.save();
          UI.showToast("Dados do time salvos!");
          this.render();
        });
      }

      const btnAddPlayer = document.getElementById("btn-add-player");
      if (btnAddPlayer) {
        btnAddPlayer.addEventListener("click", () => {
          const team = this.getTeamById(this.editorTeamId);
          const name = document.getElementById("new-p-name").value.trim();
          const age = Number(document.getElementById("new-p-age").value) || 23;
          const pos = document.getElementById("new-p-pos").value;
          if (!name) {
            UI.showToast("Digite o nome do jogador.");
            return;
          }
          const newP = Data.generatePlayer(`custom_${Date.now()}`, pos, 3);
          newP.name = name;
          newP.age = age;
          team.players.push(newP);
          this.save();
          UI.showToast(`${name} adicionado ao elenco!`);
          this.render();
        });
      }

      document.querySelectorAll("[data-ed-p]").forEach((input) => {
        input.addEventListener("change", () => {
          const team = this.getTeamById(this.editorTeamId);
          const p = team.players.find((pl) => pl.id === input.dataset.edP);
          if (!p) return;
          if (input.dataset.field) {
            p[input.dataset.field] = input.dataset.field === "age" ? Number(input.value) : input.value;
          } else if (input.dataset.attr) {
            p.attrs[input.dataset.attr] = Math.max(1, Math.min(99, Number(input.value) || 50));
          }
          this.save();
        });
      });

      document.querySelectorAll("[data-del-p]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const team = this.getTeamById(this.editorTeamId);
          if (team.players.length <= 5) return;
          const id = btn.dataset.delP;
          team.players = team.players.filter((p) => p.id !== id);
          team.starters = team.starters.filter((sid) => sid !== id);
          while (team.starters.length < 5) {
            const next = team.players.find((p) => !team.starters.includes(p.id));
            if (next) team.starters.push(next.id);
            else break;
          }
          this.save();
          this.render();
        });
      });
    }
  };

  window.FM.App = app;
  document.addEventListener("DOMContentLoaded", () => app.init());
})();
