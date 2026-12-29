window.FM = window.FM || {};

(function () {
  const LEGACY_KEY = "quinta_falta_save_v1";
  const SLOT_PREFIX = "quinta_falta_slot_";
  const MAX_SLOTS = 3;

  function slotKey(slot) {
    return `${SLOT_PREFIX}${slot}`;
  }

  function migrateLegacyIfNeeded() {
    try {
      if (!localStorage.getItem(slotKey(1)) && localStorage.getItem(LEGACY_KEY)) {
        localStorage.setItem(slotKey(1), localStorage.getItem(LEGACY_KEY));
      }
    } catch (_) {}
  }

  function saveSlot(slot, state) {
    try {
      const s = Number(slot) || 1;
      localStorage.setItem(slotKey(s), JSON.stringify(state));
    } catch (err) {
      console.error("Erro ao salvar no localStorage:", err);
    }
  }

  function loadSlot(slot) {
    migrateLegacyIfNeeded();
    try {
      const s = Number(slot) || 1;
      const raw = localStorage.getItem(slotKey(s));
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (err) {
      console.error("Erro ao carregar save:", err);
      return null;
    }
  }

  function deleteSlot(slot) {
    try {
      const s = Number(slot) || 1;
      localStorage.removeItem(slotKey(s));
      if (s === 1) localStorage.removeItem(LEGACY_KEY);
    } catch (_) {}
  }

  function getSlotsSummary() {
    migrateLegacyIfNeeded();
    const list = [];
    for (let s = 1; s <= MAX_SLOTS; s++) {
      const st = loadSlot(s);
      if (!st || !st.league) {
        list.push({ slot: s, empty: true });
      } else {
        const team = st.league.teams.find((t) => t.id === st.userTeamId) || st.league.teams[0];
        const totalRounds = (st.schedule || []).length;
        const done = st.currentRoundIdx >= totalRounds;
        const po = st.playoffs;
        const progress = !done
          ? `Rodada ${st.currentRoundIdx + 1}/${totalRounds}`
          : po && !po.championId
          ? `Mata-Mata · ${po.stage}`
          : "Temporada Encerrada";
        list.push({
          slot: s,
          empty: false,
          clubName: team ? team.name : "Clube",
          clubShort: team ? team.short : "",
          clubLogo: team ? team.logo || "" : "",
          leagueName: st.league.leagueName || "LNF",
          season: st.league.season || 2026,
          currentDate: st.currentDate || "2026-03-01",
          progress
        });
      }
    }
    return list;
  }

  // Compatibilidade legada
  function saveState(state) {
    saveSlot(1, state);
  }

  function loadState() {
    return loadSlot(1);
  }

  function clearState() {
    deleteSlot(1);
  }

  function downloadLeagueJson(league) {
    const cleanLeague = {
      leagueName: league.leagueName,
      season: league.season || 1,
      teams: league.teams.map((t) => ({
        id: t.id,
        name: t.name,
        short: t.short,
        color: t.color,
        formation: t.formation || "3-1",
        mentality: t.mentality || "balanced",
        starters: t.starters,
        players: t.players.map((p) => ({
          id: p.id,
          name: p.name,
          age: p.age,
          pos: p.pos,
          attrs: p.attrs
        }))
      }))
    };

    const blob = new Blob([JSON.stringify(cleanLeague, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${cleanLeague.leagueName.toLowerCase().replace(/\s+/g, "-")}-patch.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportAllSavesJson() {
    const payload = {
      app: "Quinta Falta",
      version: 1,
      exportedAt: new Date().toISOString(),
      managerSlots: {},
      journey: null
    };
    for (let s = 1; s <= MAX_SLOTS; s++) {
      const data = loadSlot(s);
      if (data) payload.managerSlots[s] = data;
    }
    try {
      const jRaw = localStorage.getItem("quinta_falta_minha_jornada_v1");
      if (jRaw) payload.journey = JSON.parse(jRaw);
    } catch (_) {}
    return JSON.stringify(payload, null, 2);
  }

  function importAllSavesJson(jsonText) {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed || parsed.app !== "Quinta Falta") {
        return { ok: false, msg: "Arquivo de backup inválido." };
      }
      if (parsed.managerSlots) {
        for (let s = 1; s <= MAX_SLOTS; s++) {
          if (parsed.managerSlots[s]) saveSlot(s, parsed.managerSlots[s]);
        }
      }
      if (parsed.journey) {
        localStorage.setItem("quinta_falta_minha_jornada_v1", JSON.stringify(parsed.journey));
      }
      return { ok: true, msg: "Backup restaurado com sucesso!" };
    } catch (err) {
      return { ok: false, msg: "Falha ao ler backup: " + err.message };
    }
  }

  window.FM.Storage = {
    MAX_SLOTS,
    saveSlot,
    loadSlot,
    deleteSlot,
    getSlotsSummary,
    saveState,
    loadState,
    clearState,
    downloadLeagueJson,
    exportAllSavesJson,
    importAllSavesJson
  };
})();
