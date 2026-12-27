window.FM = window.FM || {};

(function () {
  function rand() {
    return Math.random();
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function addNews(state, item) {
    if (!Array.isArray(state.news)) state.news = [];
    state.news.unshift({
      id: `n_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      date: item.date || state.currentDate || "2026-03-01",
      category: item.category || "LIGA",
      title: item.title,
      body: item.body
    });
    if (state.news.length > 45) state.news.length = 45;
  }

  function runRivalTransfer(state, userTeamId, Data) {
    const rivals = state.league.teams
      .filter((t) => t.id !== userTeamId && (t.budget || 0) >= 120000 && t.players.length < 24)
      .slice()
      .sort(() => rand() - 0.5);
    if (rivals.length === 0) return false;

    const freeList = state.freeAgents || [];

    // Tenta até encontrar um clube rival que realmente consiga fechar um negócio dentro do seu caixa
    for (const buyer of rivals) {
      const maxSpend = Math.round((buyer.budget || 0) * 0.92);

      // 55% de prioridade para Agentes Livres (Extras)
      if (freeList.length > 0 && rand() < 0.55) {
        const affordableFree = freeList.filter((p) => Data.calcFreeAgentFee(p) <= maxSpend);
        if (affordableFree.length > 0) {
          affordableFree.sort((a, b) => Data.calcOverall(b) - Data.calcOverall(a));
          const target = pick(affordableFree.slice(0, Math.min(4, affordableFree.length)));
          const fee = Data.calcFreeAgentFee(target);
          const idx = freeList.findIndex((p) => p.id === target.id);
          if (idx >= 0) {
            freeList.splice(idx, 1);
            buyer.budget -= fee;
            buyer.players.push(target);
            addNews(state, {
              category: "MERCADO",
              title: `OFICIAL! ${buyer.name} contrata ${target.name} (${target.state || "BR"})`,
              body: `Reforço vindo dos Agentes Livres! O ${target.pos} ${target.name} (OVR ${Data.calcOverall(target)}) assinou com o ${buyer.name} por ${Data.formatMoney(fee)} em luvas.`
            });
            return true;
          }
        }
      }

      // Negociação entre clubes rivais (respeitando o caixa real do comprador)
      const sellers = state.league.teams
        .filter((t) => t.id !== userTeamId && t.id !== buyer.id && t.players.length > 7)
        .slice()
        .sort(() => rand() - 0.5);

      for (const seller of sellers) {
        const affordable = seller.players.filter((p) => Data.calcBuyPrice(p) <= maxSpend);
        if (affordable.length === 0) continue;

        affordable.sort((a, b) => Data.calcOverall(b) - Data.calcOverall(a));
        const target = pick(affordable.slice(0, Math.min(5, affordable.length)));
        const price = Data.calcBuyPrice(target);
        const pIdx = seller.players.findIndex((p) => p.id === target.id);
        if (pIdx < 0) continue;

        seller.players.splice(pIdx, 1);
        seller.starters = (seller.starters || []).filter((id) => id !== target.id);
        while (seller.starters.length < 5) {
          const next = seller.players.find((p) => !seller.starters.includes(p.id));
          if (next) seller.starters.push(next.id);
          else break;
        }
        seller.budget = (seller.budget || 350000) + price;
        buyer.budget -= price;
        buyer.players.push(target);

        addNews(state, {
          category: "MERCADO",
          title: `BOMBA NO MERCADO! ${buyer.name} tira ${target.name} do ${seller.short}`,
          body: `${buyer.name} pagou ${Data.formatMoney(price)} para contratar ${target.name} (${target.pos}, OVR ${Data.calcOverall(target)}) junto ao ${seller.name}.`
        });
        return true;
      }
    }

    return false;
  }

  function maybeCreateIncomingPlayerOffer(state, userTeamId, Data) {
    if (!Array.isArray(state.offers)) state.offers = [];
    if (state.offers.length >= 2) return false;

    const userTeam = state.league.teams.find((t) => t.id === userTeamId);
    if (!userTeam || userTeam.players.length <= 7) return false;

    const existingTargetIds = new Set(state.offers.map((o) => o.playerId));
    const rivals = state.league.teams
      .filter((t) => t.id !== userTeamId && (t.budget || 0) >= 150000)
      .slice()
      .sort(() => rand() - 0.5);

    for (const buyer of rivals) {
      const maxBid = Math.round((buyer.budget || 0) * 0.92);
      const candidates = userTeam.players.filter(
        (p) => !existingTargetIds.has(p.id) && Math.round(Data.calcMarketValue(p) * 0.92) <= maxBid
      );
      if (candidates.length === 0) continue;

      const target = pick(candidates);
      const baseVal = Data.calcMarketValue(target);
      const bid = Math.min(buyer.budget, Math.round((baseVal * (0.92 + rand() * 0.18)) / 1000) * 1000);

      state.offers.unshift({
        id: `off_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        date: state.currentDate,
        buyerTeamId: buyer.id,
        buyerName: buyer.name,
        buyerLogo: buyer.logo || "",
        playerId: target.id,
        playerName: target.name,
        playerPos: target.pos,
        playerOvr: Data.calcOverall(target),
        amount: bid
      });

      addNews(state, {
        category: "PROPOSTA",
        title: `${buyer.name} envia proposta por ${target.name}!`,
        body: `A diretoria do ${buyer.name} formalizou oferta de ${Data.formatMoney(bid)} pelo seu ${target.pos} ${target.name}. Responda na aba Notícias.`
      });
      return true;
    }

    return false;
  }

  function addRoundSummaryNews(state, round, getTeamById) {
    if (!round || !round.matches || round.matches.length === 0) return;
    let biggest = null;
    let biggestDiff = -1;
    round.matches.forEach((fx) => {
      if (typeof fx.homeScore !== "number") return;
      const diff = Math.abs(fx.homeScore - fx.awayScore);
      if (diff > biggestDiff) {
        biggestDiff = diff;
        biggest = fx;
      }
    });
    if (!biggest) return;
    const h = getTeamById(biggest.homeId);
    const a = getTeamById(biggest.awayId);
    if (!h || !a) return;
    const winner = biggest.homeScore > biggest.awayScore ? h : biggest.awayScore > biggest.homeScore ? a : null;
    addNews(state, {
      date: round.date || state.currentDate,
      category: "LIGA",
      title: winner
        ? `Rodada ${round.round}: ${winner.name} brilha em ${h.short} ${biggest.homeScore} x ${biggest.awayScore} ${a.short}`
        : `Rodada ${round.round}: Equilíbrio total marca a rodada (${h.short} ${biggest.homeScore} x ${biggest.awayScore} ${a.short})`,
      body: `Confira a tabela atualizada e a disputa pela artilharia após o encerramento da Rodada ${round.round}.`
    });
  }

  function generateDailyBuzz(state, Engine, Data) {
    const cur = state.currentDate || "2026-03-01";
    const [y, m, d] = cur.split("-").map(Number);

    if (m === 3 && d === 28) {
      addNews(state, {
        category: "JANELA",
        title: "Reta final da janela de transferências!",
        body: `Faltam apenas 3 dias para o fechamento da janela em 31/03/${y}. Clubes correm para fechar seus elencos.`
      });
      return;
    }
    if (m === 4 && d === 1) {
      addNews(state, {
        category: "JANELA",
        title: "Janela de transferências encerrada!",
        body: "O prazo de inscrições terminou. Agora as equipes seguem com seus elencos fechados até o fim da temporada."
      });
      return;
    }

    const sorted = Engine.getSortedStandings(state.standings || {});
    const leader = sorted[0];

    const scorers = [];
    state.league.teams.forEach((t) =>
      t.players.forEach((p) => {
        if ((p.goals || 0) > 0) scorers.push({ name: p.name, team: t.name, goals: p.goals });
      })
    );
    scorers.sort((a, b) => b.goals - a.goals);

    const roll = rand();
    if (leader && leader.played > 0 && roll < 0.45) {
      addNews(state, {
        category: "LIGA",
        title: `${leader.name} lidera ${state.league.leagueName}`,
        body: `Com ${leader.pts} ponto(s) em ${leader.played} jogo(s) e ${leader.gf} gols marcados, ${leader.name} dita o ritmo da competição.`
      });
    } else if (scorers.length > 0 && roll < 0.78) {
      const top = scorers[0];
      addNews(state, {
        category: "DESTAQUE",
        title: `${top.name} comanda a artilharia da temporada`,
        body: `O atleta do ${top.team} já soma ${top.goals} gol(s) e é um dos grandes nomes do futsal brasileiro em ${y}.`
      });
    } else {
      const randomTeam = pick(state.league.teams);
      const star = randomTeam.players.slice().sort((a, b) => Data.calcOverall(b) - Data.calcOverall(a))[0];
      addNews(state, {
        category: "BASTIDORES",
        title: `${randomTeam.name} intensifica preparação na quadra`,
        body: `De olho nos próximos confrontos, ${randomTeam.name} aposta no bom momento de ${star ? star.name : "seu elenco"} para subir na tabela.`
      });
    }
  }

  function runDailyWorldEvents(state, userTeamId, isWindowOpen, Engine, Data) {
    let didSomething = false;
    if (isWindowOpen && !state.isNationalMode) {
      if (rand() < 0.72) {
        didSomething = runRivalTransfer(state, userTeamId, Data) || didSomething;
      }
      if (rand() < 0.35) {
        didSomething = maybeCreateIncomingPlayerOffer(state, userTeamId, Data) || didSomething;
      }
    }
    if (!didSomething) {
      generateDailyBuzz(state, Engine, Data);
    }
  }

  function generateEndOfSeasonJobOffers(state, userTeamId, Engine) {
    if (state.isNationalMode) {
      state.jobOffers = [];
      return;
    }
    if (!Array.isArray(state.jobOffers)) state.jobOffers = [];
    state.jobOffers = [];

    const sorted = Engine.getSortedStandings(state.standings || {});
    const userRank = sorted.findIndex((r) => r.teamId === userTeamId);
    const isChampion = state.playoffs && state.playoffs.championId === userTeamId;

    const others = state.league.teams.filter((t) => t.id !== userTeamId);
    // Se foi campeão ou Top 4, clubes mais fortes/ricos te procuram; caso contrário, clubes variados
    const sortedByBudget = others.slice().sort((a, b) => (b.budget || 0) - (a.budget || 0));
    const pool = isChampion || (userRank >= 0 && userRank < 4)
      ? sortedByBudget.slice(0, Math.min(6, sortedByBudget.length))
      : others;

    const chosen = pool.slice().sort(() => rand() - 0.5).slice(0, Math.min(3, pool.length));
    chosen.forEach((club) => {
      state.jobOffers.push({
        id: `job_${club.id}_${Date.now()}`,
        teamId: club.id,
        clubName: club.name,
        city: club.city || "",
        logo: club.logo || "",
        budget: club.budget || 450000,
        message: isChampion
          ? `Após sua campanha de campeão, o ${club.name} quer você no comando da prancheta!`
          : `A diretoria do ${club.name} gostou do seu trabalho e fez um convite oficial para a próxima temporada.`
      });
    });

    if (chosen.length > 0) {
      addNews(state, {
        category: "CARREIRA",
        title: `${chosen.length} clube(s) querem contratar você como treinador!`,
        body: `${chosen.map((c) => c.name).join(", ")} enviaram propostas oficiais para você assumir na próxima temporada. Confira na aba Notícias!`
      });
    }
  }

  window.FM.News = {
    addNews,
    addRoundSummaryNews,
    runDailyWorldEvents,
    generateEndOfSeasonJobOffers
  };
})();
