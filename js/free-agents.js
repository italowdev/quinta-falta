window.FM = window.FM || {};

(function () {
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function makeFreeAgent(id, name, state, pos, age, ratingBase, pot) {
    const b = ratingBase || 76;
    const obj = {
      id,
      name,
      state,
      age: age || 26,
      pos,
      energy: 100,
      goals: 0,
      attrs: {
        fin: clamp(b + (pos === "PIVO" ? 9 : pos === "ALA" ? 5 : pos === "FIXO" ? 0 : -34), 20, 97),
        pas: clamp(b + (pos === "ALA" ? 7 : pos === "FIXO" ? 5 : pos === "PIVO" ? 2 : -14), 25, 96),
        mar: clamp(b + (pos === "FIXO" ? 9 : pos === "ALA" ? 2 : pos === "PIVO" ? -5 : -24), 20, 95),
        dri: clamp(b + (pos === "ALA" ? 9 : pos === "PIVO" ? 6 : pos === "FIXO" ? -2 : -34), 20, 97),
        fis: clamp(b + 1, 55, 95),
        gk: clamp(pos === "GK" ? b + 11 : 18, 10, 96)
      }
    };
    if (typeof pot === "number") obj.pot = pot;
    return obj;
  }

  window.FM.FREE_AGENTS = [
    // Pernambuco (PE)
    makeFreeAgent("fa_pe_1", "Jonatan Baton", "PE", "ALA", 39, 84),
    makeFreeAgent("fa_pe_2", "George", "PE", "ALA", 26, 77),
    makeFreeAgent("fa_pe_3", "Pablo Major", "PE", "FIXO", 28, 78),
    makeFreeAgent("fa_pe_4", "Migulha", "PE", "ALA", 38, 83),
    makeFreeAgent("fa_pe_5", "Neto", "PE", "GK", 29, 88),
    makeFreeAgent("fa_pe_6", "Lolão", "PE", "PIVO", 28, 78),
    makeFreeAgent("fa_pe_7", "Nego Biza", "PE", "PIVO", 27, 80),
    makeFreeAgent("fa_pe_8", "Kaká", "PE", "ALA", 26, 79),
    makeFreeAgent("fa_pe_9", "Daniel Coringa", "PE", "ALA", 27, 80),

    // Pará (PA)
    makeFreeAgent("fa_pa_1", "Danilo Belém", "PA", "ALA", 20, 83),
    makeFreeAgent("fa_pa_2", "Loloca", "PA", "FIXO", 28, 78),

    // Sergipe (SE) — 4 Irmãos Assis com potencial elite (92-94)
    makeFreeAgent("fa_se_1", "Pel Assis", "SE", "ALA", 27, 81, 94),
    makeFreeAgent("fa_se_2", "Bulola Assis", "SE", "ALA", 26, 80, 93),
    makeFreeAgent("fa_se_3", "Robinho Assis", "SE", "FIXO", 28, 81, 93),
    makeFreeAgent("fa_se_4", "Pitel Assis", "SE", "ALA", 25, 80, 92),
    makeFreeAgent("fa_se_5", "Laboba", "SE", "ALA", 26, 77),

    // São Paulo (SP)
    makeFreeAgent("fa_sp_1", "Luizão", "SP", "PIVO", 29, 80),
    makeFreeAgent("fa_sp_2", "André Corrêa", "SP", "ALA", 27, 79),

    // Santa Catarina (SC)
    makeFreeAgent("fa_sc_1", "Ferrão", "SC", "PIVO", 35, 89)
  ];
})();
