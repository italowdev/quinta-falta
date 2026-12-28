window.FM = window.FM || {};

(function () {
  const FIRST_NAMES = [
    "Lucas", "Matheus", "Gabriel", "Rafael", "Bruno", "Felipe", "Thiago",
    "Léo", "Gustavo", "Pedro", "Vinícius", "Eduardo", "Rodrigo", "Caio",
    "Diego", "André", "Igor", "Danilo", "Murilo", "Henrique", "Renato", "Vitor"
  ];

  const NICKNAMES_OR_SURNAMES = [
    "Silva", "Santos", "Oliveira", "Souza", "Pereira", "Costa", "Rodrigues",
    "Almeida", "Ferreira", "Gomes", "Café", "Bico", "Negão", "Canhoto",
    "Rato", "Pezão", "Moura", "Lima", "Barbosa", "Teixeira", "Cardoso", "Nunes"
  ];

  const POSITIONS = ["GK", "FIXO", "ALA", "PIVO"];

  const FORMATION_SLOTS = {
    "3-1": ["GK", "FIXO", "ALA", "ALA", "PIVO"],
    "2-2": ["GK", "FIXO", "FIXO", "ALA", "PIVO"],
    "4-0": ["GK", "FIXO", "ALA", "ALA", "ALA"]
  };

  function getFormationSlots(formation) {
    return FORMATION_SLOTS[formation] || FORMATION_SLOTS["3-1"];
  }

  function getPositionPenalty(playerPos, slotPos) {
    if (!slotPos || playerPos === slotPos) {
      return { penalty: 0, multiplier: 1.0, status: "natural" };
    }
    if (playerPos === "GK" || slotPos === "GK") {
      return { penalty: 30, multiplier: 0.55, status: "critical" };
    }
    if (playerPos === "ALA" || slotPos === "ALA") {
      return { penalty: 6, multiplier: 0.92, status: "adapted" };
    }
    return { penalty: 12, multiplier: 0.84, status: "out" };
  }

  function calcEffectiveOverall(p, slotPos) {
    const base = calcOverall(p);
    const { penalty } = getPositionPenalty(p.pos, slotPos);
    return Math.max(15, base - penalty);
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function generatePlayer(id, pos, teamTier) {
    const base = 58 + teamTier * 5; // tier 1..5 -> ~63..83
    const first = FIRST_NAMES[randInt(0, FIRST_NAMES.length - 1)];
    const last = NICKNAMES_OR_SURNAMES[randInt(0, NICKNAMES_OR_SURNAMES.length - 1)];

    const isGK = pos === "GK";
    const isFixo = pos === "FIXO";
    const isAla = pos === "ALA";
    const isPivo = pos === "PIVO";

    const attrs = {
      fin: clamp(base + (isPivo ? 10 : isAla ? 5 : isFixo ? 0 : -35) + randInt(-7, 7), 20, 99),
      pas: clamp(base + (isAla ? 8 : isFixo ? 6 : isPivo ? 2 : -15) + randInt(-7, 7), 25, 99),
      mar: clamp(base + (isFixo ? 11 : isAla ? 3 : isPivo ? -5 : -25) + randInt(-7, 7), 20, 99),
      dri: clamp(base + (isAla ? 9 : isPivo ? 5 : isFixo ? -2 : -35) + randInt(-7, 7), 20, 99),
      fis: clamp(base + randInt(-8, 10), 45, 99),
      gk: clamp(isGK ? base + 12 + randInt(-6, 8) : randInt(10, 28), 10, 99)
    };

    return {
      id,
      name: `${first} ${last}`,
      age: randInt(18, 35),
      pos,
      attrs,
      energy: 100,
      goals: 0
    };
  }

  function calcOverall(p) {
    const a = p.attrs;
    if (p.pos === "GK") {
      return Math.round(a.gk * 0.65 + a.pas * 0.2 + a.fis * 0.15);
    }
    if (p.pos === "FIXO") {
      return Math.round(a.mar * 0.4 + a.pas * 0.28 + a.fis * 0.2 + a.fin * 0.12);
    }
    if (p.pos === "ALA") {
      return Math.round(a.dri * 0.3 + a.pas * 0.3 + a.fin * 0.22 + a.fis * 0.18);
    }
    return Math.round(a.fin * 0.42 + a.dri * 0.25 + a.pas * 0.18 + a.fis * 0.15);
  }

  function calcMarketValue(p) {
    const ovr = calcOverall(p);
    // Curva exponencial: reservas/médios acessíveis, estrelas 85+ bem caras
    const base = Math.pow(Math.max(1, ovr - 52), 3.1) * 16;
    const ageFactor =
      p.age <= 23 ? 1.25 : p.age <= 28 ? 1.08 : p.age <= 33 ? 0.96 : p.age <= 37 ? 0.85 : 0.72;
    return Math.max(25000, Math.round((base * ageFactor) / 1000) * 1000);
  }

  function calcBuyPrice(p) {
    const val = calcMarketValue(p);
    const ovr = calcOverall(p);
    const mult = ovr >= 84 ? 1.35 : 1.2;
    return Math.round((val * mult) / 1000) * 1000;
  }

  function calcSellValue(p) {
    return Math.round((calcMarketValue(p) * 0.65) / 1000) * 1000;
  }

  function calcFreeAgentFee(p) {
    return Math.round((calcMarketValue(p) * 0.9) / 1000) * 1000;
  }

  function calcSalary(p) {
    return Math.max(1800, Math.round(calcMarketValue(p) * 0.028));
  }

  function formatMoney(val) {
    return "R$ " + Math.round(val).toLocaleString("pt-BR");
  }

  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function ensurePlayerPotential(p) {
    const ovr = calcOverall(p);
    if (typeof p.pot !== "number") {
      if (p.age >= 30) {
        p.pot = ovr;
      } else {
        const roll = hashSeed(String(p.id || p.name)) % 100;
        let bonus;
        if (roll < 20) bonus = 8 + (roll % 5); // Promessas (20%): +8 a +12
        else if (roll < 80) bonus = 4 + (roll % 4); // Maioria (60%): +4 a +7
        else bonus = 1 + (roll % 3); // Composição (20%): +1 a +3
        if (p.age >= 26) bonus = Math.max(1, Math.round(bonus * 0.5));
        p.pot = clamp(ovr + bonus, ovr, 94);
      }
    }
    if (typeof p.xp !== "number") p.xp = 0;
    return p.pot;
  }

  function getFatiguePenalty(energy) {
    const e = typeof energy === "number" ? clamp(energy, 0, 100) : 100;
    if (e >= 80) {
      return { multiplier: 1.0, ovrDrop: 0, label: "", severity: "fresh" };
    }
    if (e >= 60) {
      const ratio = (e - 60) / 20;
      return {
        multiplier: 0.90 + ratio * 0.10,
        ovrDrop: Math.max(1, Math.round((80 - e) * 0.25)),
        label: "Cansado",
        severity: "tired"
      };
    }
    if (e >= 35) {
      const ratio = (e - 35) / 25;
      return {
        multiplier: 0.68 + ratio * 0.22,
        ovrDrop: Math.round(5 + (60 - e) * 0.36),
        label: "Fadigado",
        severity: "fatigued"
      };
    }
    const ratio = e / 35;
    return {
      multiplier: 0.45 + ratio * 0.23,
      ovrDrop: Math.round(14 + (35 - e) * 0.45),
      label: "Exausto",
      severity: "exhausted"
    };
  }

  function getAgeFatigueFactor(age) {
    const a = typeof age === "number" ? age : 27;
    // 18 anos -> 0.72 (cansa 28% menos) | 27 anos -> 1.00 | 35 anos -> 1.26 | 39 anos -> 1.38 | 42+ -> 1.50
    const factor = 1.0 + (a - 27) * 0.032;
    return Math.max(0.72, Math.min(1.52, Number(factor.toFixed(2))));
  }

  function recoverDailyEnergy(teams, days) {
    const count = Math.max(1, days || 1);
    (teams || []).forEach((team) => {
      const recFocusBonus = team.trainingFocus === "rec" ? 4 : 0;
      (team.players || []).forEach((p) => {
        if (typeof p.energy !== "number") p.energy = 100;
        const ageFactor = getAgeFatigueFactor(p.age);
        const baseRec = (p.pos === "GK" ? 14 : 9.8) / ageFactor;
        const fisBonus = (((p.attrs && p.attrs.fis) || 70) - 70) * 0.08;
        const dailyGain = Math.max(4, Math.round(baseRec + fisBonus + recFocusBonus));
        p.energy = clamp(Math.round(p.energy + dailyGain * count), 0, 100);
      });
    });
  }

  function applyTrainingSession(team) {
    const focus = team.trainingFocus || "balanced";
    const upgraded = [];

    if (focus === "rec") {
      team.players.forEach((p) => {
        if (typeof p.energy !== "number") p.energy = 100;
        p.energy = clamp(Math.round(p.energy + 12), 0, 100);
      });
      return upgraded;
    }

    team.players.forEach((p) => {
      ensurePlayerPotential(p);
      // Treino intenso consome mais fôlego conforme a idade avança
      if (typeof p.energy !== "number") p.energy = 100;
      const ageFactor = getAgeFatigueFactor(p.age);
      const drain = p.pos === "GK" ? Math.round(4 * ageFactor) : Math.round(10 * ageFactor);
      p.energy = Math.max(25, Math.round(p.energy - drain));

      const ovr = calcOverall(p);
      // Apenas jogadores com menos de 30 anos e abaixo do seu Potencial evoluem nos treinos
      if (p.age >= 30 || ovr >= p.pot) return;

      const gainXp = p.age <= 24 ? randInt(38, 56) : randInt(22, 36);
      p.xp = (p.xp || 0) + gainXp;

      if (p.xp >= 100) {
        p.xp -= 100;
        let targetKeys;
        if (p.pos === "GK") {
          targetKeys = ["gk", "pas", "fis"];
        } else if (focus === "fin") {
          targetKeys = ["fin", "dri"];
        } else if (focus === "pas") {
          targetKeys = ["pas", "dri"];
        } else if (focus === "mar") {
          targetKeys = ["mar", "fis"];
        } else {
          targetKeys = p.pos === "PIVO" ? ["fin", "dri", "pas"] : p.pos === "FIXO" ? ["mar", "pas", "fis"] : ["dri", "pas", "fin"];
        }

        const chosenKey = targetKeys[randInt(0, targetKeys.length - 1)];
        p.attrs[chosenKey] = clamp(p.attrs[chosenKey] + 1, 20, 97);
        const newOvr = calcOverall(p);
        upgraded.push({ name: p.name, attr: chosenKey.toUpperCase(), newOvr, ovrUp: newOvr > ovr });
      }
    });

    return upgraded;
  }

  function progressSeasonPlayers(teams) {
    teams.forEach((t) => {
      t.players.forEach((p) => {
        ensurePlayerPotential(p);
        p.age += 1;
        p.goals = 0;
        const ovr = calcOverall(p);

        if (p.age < 30 && ovr < p.pot) {
          // Evolução de virada de temporada (mais forte até 24, suave de 25 a 29, travando no POT)
          const maxRoom = p.pot - ovr;
          const step = Math.min(maxRoom, p.age <= 24 ? randInt(1, 2) : randInt(0, 1));
          if (step > 0) {
            Object.keys(p.attrs).forEach((k) => {
              if (p.pos !== "GK" && k === "gk") return;
              p.attrs[k] = clamp(p.attrs[k] + step, 20, 97);
            });
          }
        } else if (p.age >= 40) {
          // Dos 30 aos 39: estável (0). De 40 a 42: declínio suave (-1 a -2). 43+: reta final (-2 a -3)
          const drop = p.age >= 43 ? randInt(2, 3) : randInt(1, 2);
          Object.keys(p.attrs).forEach((k) => {
            if (p.pos !== "GK" && k === "gk") return;
            p.attrs[k] = clamp(p.attrs[k] - drop, 20, 97);
          });
        }
      });
    });
  }

  function generateSquad(teamIndex, tier) {
    // 2 GK, 3 FIXO, 4 ALA, 3 PIVO = 12 jogadores
    const template = [
      "GK", "FIXO", "ALA", "ALA", "PIVO",
      "GK", "FIXO", "ALA", "ALA", "PIVO", "FIXO", "PIVO"
    ];
    return template.map((pos, idx) =>
      generatePlayer(`t${teamIndex}_p${idx + 1}`, pos, tier)
    );
  }

  function createDefaultLeague() {
    const clubSpecs = [
      { id: "paulistano", name: "Atlético Paulistano", short: "ATP", color: "#ef4444", tier: 4 },
      { id: "carioca", name: "Real Carioca", short: "RCA", color: "#3b82f6", tier: 4 },
      { id: "gaucho", name: "União Gaúcha", short: "UGA", color: "#22c55e", tier: 3 },
      { id: "minas", name: "Minas Quadra", short: "MQC", color: "#f59e0b", tier: 3 },
      { id: "parana", name: "Paraná Forte", short: "PRF", color: "#a855f7", tier: 3 },
      { id: "sc", name: "Litoral SC", short: "LSC", color: "#06b6d4", tier: 2 },
      { id: "bahia", name: "Bahia Futsal", short: "BHF", color: "#ec4899", tier: 2 },
      { id: "ceara", name: "Ceará Voleio", short: "CEV", color: "#84cc16", tier: 2 }
    ];

    const teams = clubSpecs.map((spec, idx) => {
      const players = generateSquad(idx + 1, spec.tier);
      return {
        id: spec.id,
        name: spec.name,
        short: spec.short,
        color: spec.color,
        formation: "3-1",
        mentality: "balanced",
        budget: 250000 + spec.tier * 120000,
        starters: players.slice(0, 5).map((p) => p.id),
        players
      };
    });

    return {
      leagueName: "Liga Nacional Fictícia",
      season: 1,
      teams
    };
  }

  function validateLeaguePatch(obj) {
    if (!obj || typeof obj !== "object") {
      return { ok: false, error: "O arquivo JSON precisa ser um objeto válido." };
    }
    if (typeof obj.leagueName !== "string" || !obj.leagueName.trim()) {
      return { ok: false, error: "Campo 'leagueName' obrigatório." };
    }
    if (!Array.isArray(obj.teams) || obj.teams.length < 4 || obj.teams.length % 2 !== 0) {
      return { ok: false, error: "O campo 'teams' precisa ter um número par de times (mínimo 4)." };
    }

    for (let i = 0; i < obj.teams.length; i++) {
      const t = obj.teams[i];
      if (!t.id || !t.name || !Array.isArray(t.players) || t.players.length < 5) {
        return { ok: false, error: `Time #${i + 1} precisa ter 'id', 'name' e pelo menos 5 jogadores.` };
      }
      for (let j = 0; j < t.players.length; j++) {
        const p = t.players[j];
        if (!p.id || !p.name || !POSITIONS.includes(p.pos) || !p.attrs) {
          return {
            ok: false,
            error: `Jogador inválido em ${t.name} (#${j + 1}). Posições aceitas: GK, FIXO, ALA, PIVO.`
          };
        }
      }
    }

    return { ok: true };
  }

  window.FM.Data = {
    POSITIONS,
    FORMATION_SLOTS,
    getFormationSlots,
    getPositionPenalty,
    getFatiguePenalty,
    getAgeFatigueFactor,
    recoverDailyEnergy,
    calcOverall,
    calcEffectiveOverall,
    calcMarketValue,
    calcBuyPrice,
    calcSellValue,
    calcFreeAgentFee,
    calcSalary,
    formatMoney,
    ensurePlayerPotential,
    applyTrainingSession,
    progressSeasonPlayers,
    generatePlayer,
    createDefaultLeague,
    validateLeaguePatch
  };
})();
