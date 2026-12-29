window.FM = window.FM || {};

(function () {
  const ic = (name, cls) => (window.FM.Icons ? window.FM.Icons.get(name, cls) : "");
  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg) {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  const eventQueue = [];

  function showEventScreen(opts) {
    if (!opts) return;
    if (document.getElementById("fm-event-overlay")) {
      eventQueue.push(opts);
      return;
    }

    const kind = opts.kind || "signing"; // champion | signing | sold | new-club | award
    const overlay = document.createElement("div");
    overlay.id = "fm-event-overlay";
    overlay.className = "event-overlay";

    const confettiColors =
      kind === "signing"
        ? ["#38bdf8", "#22c55e", "#facc15", "#ffffff"]
        : kind === "award"
        ? ["#facc15", "#fbbf24", "#fde047", "#ffffff", "#f59e0b"]
        : ["#facc15", "#22c55e", "#38bdf8", "#f97316", "#ec4899", "#ffffff"];
    const confettiHtml =
      kind === "champion" || kind === "signing" || kind === "award"
        ? `<div class="event-confetti-layer">${Array.from({ length: kind === "signing" ? 18 : 28 })
            .map((_, i) => {
              const left = ((i * 37) % 98) + 1;
              const delay = ((i * 19) % 22) / 10;
              const dur = 2.1 + ((i * 13) % 16) / 10;
              const col = confettiColors[i % confettiColors.length];
              return `<span class="event-confetti" style="left:${left}%;background:${col};animation-delay:${delay}s;animation-duration:${dur}s"></span>`;
            })
            .join("")}</div>`
        : "";

    let playerCardHtml = "";
    if (kind === "signing" && opts.player && window.FM.Data) {
      const pl = opts.player;
      const ovr = window.FM.Data.calcOverall(pl);
      const a = pl.attrs || {};
      const fourthLbl = pl.pos === "GK" ? "GOL" : "DRI";
      const fourthVal = pl.pos === "GK" ? a.gk || 60 : a.dri || 60;
      playerCardHtml = `
        <div class="signing-fut-card">
          <div class="signing-fut-top">
            <div style="text-align:left">
              <div class="signing-fut-ovr">${ovr}</div>
              <span class="pos-badge pos-${esc(pl.pos)}">${esc(pl.pos)}</span>
            </div>
            <div>${opts.club ? renderClubLogo(opts.club, 52) : ""}</div>
          </div>
          <div class="signing-fut-attrs">
            <div><strong>${a.fin || 60}</strong><span class="muted">FIN</span></div>
            <div><strong>${a.pas || 60}</strong><span class="muted">PAS</span></div>
            <div><strong>${a.mar || 60}</strong><span class="muted">MAR</span></div>
            <div><strong>${fourthVal}</strong><span class="muted">${fourthLbl}</span></div>
          </div>
        </div>`;
    }

    const crestHtml = opts.club
      ? `<div class="event-crest-ring">${renderClubLogo(opts.club, 60)}</div>`
      : "";
    const trophyHtml =
      kind === "champion"
        ? `<div class="event-trophy">${ic("trophy", "qf-gold")}</div>`
        : kind === "award"
        ? `<div class="event-trophy">${ic("medal", "qf-gold")}</div>`
        : "";
    const iconHtml =
      kind === "signing"
        ? `<div class="event-trophy" style="font-size:2.4rem">${ic("pen", "qf-blue")}</div>`
        : kind === "sold"
        ? `<div class="event-trophy" style="font-size:2.4rem">${ic("money", "qf-green")}</div>`
        : kind === "new-club"
        ? `<div class="event-trophy" style="font-size:2.4rem">${ic("tie", "qf-amber")}</div>`
        : "";

    const statsHtml =
      Array.isArray(opts.stats) && opts.stats.length > 0
        ? `<div class="event-stats-row">${opts.stats
            .map(
              (st) => `
            <div class="event-stat-box">
              <div class="event-stat-val">${esc(st.value)}</div>
              <div class="event-stat-lbl">${esc(st.label)}</div>
            </div>`
            )
            .join("")}</div>`
        : "";

    const podiumHtml =
      Array.isArray(opts.podium) && opts.podium.length > 0
        ? `<div class="award-podium">${opts.podium
            .map(
              (row, i) => `
            <div class="award-podium-row ${i === 0 ? "first" : ""}">
              <span><strong>${i === 0 ? `${ic("medal", "qf-gold")}` : i === 1 ? `${ic("medal", "qf-silver")}` : `${ic("medal", "qf-bronze")}`} ${esc(row.name)}</strong> <span class="muted">(${esc(row.clubShort)})</span></span>
              <span style="color:var(--gold);font-weight:700">${esc(row.meta)}</span>
            </div>`
            )
            .join("")}</div>`
        : "";

    overlay.innerHTML = `
      <div class="event-card event-${esc(kind)}" role="dialog" aria-modal="true">
        ${confettiHtml}
        <div class="event-body">
          <div class="event-kicker">${esc(opts.kicker || "EVENTO")}</div>
          ${
            playerCardHtml ||
            `<div class="event-hero-visual">
            ${trophyHtml || iconHtml}
            ${crestHtml}
          </div>`
          }
          <h2 class="event-title">${esc(opts.title || "")}</h2>
          <p class="event-subtitle">${esc(opts.subtitle || "")}</p>
          ${opts.highlight ? `<div class="event-highlight-pill">${esc(opts.highlight)}</div>` : ""}
          ${podiumHtml}
          ${statsHtml}
          <button class="btn btn-primary event-close-btn" id="btn-close-event-screen">
            ${esc(opts.cta || "Continuar")}
          </button>
        </div>
      </div>
    `;

    const close = () => {
      overlay.remove();
      document.removeEventListener("keydown", onKey);
      if (eventQueue.length > 0) {
        const nextOpts = eventQueue.shift();
        requestAnimationFrame(() => showEventScreen(nextOpts));
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape" || e.key === "Enter") close();
    };
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    document.body.appendChild(overlay);
    const btnClose = document.getElementById("btn-close-event-screen");
    if (btnClose) btnClose.addEventListener("click", close);
    document.addEventListener("keydown", onKey);
  }

  function renderClubLogo(team, size) {
    const s = size || 24;
    if (team && team.logo) {
      return `<img class="club-logo" src="${esc(team.logo)}" alt="${esc(team.short || team.name)}" width="${s}" height="${s}" onerror="this.style.display='none'" />`;
    }
    const color = (team && team.color) || "#3b82f6";
    return `<span class="team-dot" style="width:${Math.max(12, s - 6)}px;height:${Math.max(12, s - 6)}px;background:${color}"></span>`;
  }

  function renderOvrBadge(ovr) {
    const cls = ovr >= 82 ? "ovr-gold" : ovr >= 72 ? "ovr-silver" : "ovr-bronze";
    return `<span class="ovr-badge ${cls}">${ovr}</span>`;
  }

  function renderEnergyBar(energy, maxCap) {
    const e = Math.round(typeof energy === "number" ? energy : 100);
    const cap = typeof maxCap === "number" ? Math.max(e, Math.min(100, Math.round(maxCap))) : null;
    const color = e >= 75 ? "#22c55e" : e >= 55 ? "#84cc16" : e >= 35 ? "#f59e0b" : "#ef4444";
    const lowCls = e < 35 ? " energy-low" : "";
    const capHtml =
      cap !== null && cap < 99
        ? `<span class="energy-cap" style="width:${cap}%"></span>`
        : "";
    return `
      <span class="energy-bar" title="Fôlego: ${e}%${cap !== null ? ` (teto na partida: ${cap}%)` : ""}">${capHtml}<span class="energy-fill${lowCls}" style="width:${e}%;background:${color}"></span></span>
      <span class="${e < 35 ? "energy-text-low" : ""}">${e}%</span>
    `;
  }

  function renderFatigueBadge(energy) {
    const fat = window.FM.Data && window.FM.Data.getFatiguePenalty ? window.FM.Data.getFatiguePenalty(energy) : null;
    if (!fat || fat.ovrDrop <= 0) return "";
    return `<span class="fatigue-badge fatigue-${fat.severity}" title="Queda de rendimento por cansaço">${fat.label} (-${fat.ovrDrop})</span>`;
  }

  function renderHomeDashboardTab(app) {
    const userTeam = app.getUserTeam();
    const { calcOverall, formatMoney } = window.FM.Data;
    const avgOvr = Math.round(
      userTeam.players.reduce((s, p) => s + calcOverall(p), 0) / Math.max(1, userTeam.players.length)
    );
    const stars = Math.max(2, Math.min(5, Math.round((avgOvr - 62) / 6)));
    const starsHtml = Array.from({ length: 5 })
      .map((_, i) => `${ic("star", i < stars ? "qf-star-filled" : "qf-star-empty")}`)
      .join("");

    // Próximo jogo
    const currentRound = app.state.schedule[app.state.currentRoundIdx];
    const playoffs = app.state.playoffs;
    const seasonDone = !currentRound && (!playoffs || Boolean(playoffs.championId));
    const nextInfo = app.getNextMatchInfo ? app.getNextMatchInfo() : null;
    const nextMatchDate = nextInfo ? nextInfo.date : app.getNextMatchDate();
    const isMatchDay = Boolean(nextMatchDate && (app.state.currentDate || "") >= nextMatchDate);
    let nextFx = nextInfo ? nextInfo.fixture : null;
    if (!nextFx && currentRound) {
      nextFx = currentRound.matches.find((m) => m.homeId === userTeam.id || m.awayId === userTeam.id);
    }
    const nextH = nextFx ? app.getTeamById(nextFx.homeId) : null;
    const nextA = nextFx ? app.getTeamById(nextFx.awayId) : null;

    // Classificação & números do clube
    const standingsRows = window.FM.Engine.getSortedStandings(app.state.standings || {});
    const userRankIdx = standingsRows.findIndex((r) => r.teamId === userTeam.id);
    const userRow = userRankIdx >= 0 ? standingsRows[userRankIdx] : { pts: 0, played: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0 };
    const posNum = userRankIdx >= 0 ? userRankIdx + 1 : 1;
    const aproveitamento = userRow.played > 0 ? Math.round((userRow.pts / (userRow.played * 3)) * 100) : 0;

    // Mini tabela: Top 5 + time do usuário se fora do top 5
    const miniRows = standingsRows.slice(0, 5);
    if (userRankIdx >= 5) miniRows.push(standingsRows[userRankIdx]);

    // Destaque do elenco (maior OVR)
    const starPlayer = userTeam.players
      .slice()
      .sort((a, b) => calcOverall(b) - calcOverall(a) || (b.goals || 0) - (a.goals || 0))[0];
    const starOvr = starPlayer ? calcOverall(starPlayer) : 75;
    const starPot = starPlayer ? window.FM.Data.ensurePlayerPotential(starPlayer) : 80;

    // Alvo em destaque no mercado
    let marketPick = null;
    if (!app.state.isNationalMode) {
      const others = app.state.league.teams.filter((t) => t.id !== userTeam.id);
      const candidates = [];
      others.forEach((t) => {
        t.players.forEach((p) => {
          const price = window.FM.Data.calcBuyPrice(p);
          const ovr = calcOverall(p);
          if (price <= (userTeam.budget || 0) * 1.4) candidates.push({ team: t, player: p, ovr, price });
        });
      });
      candidates.sort((a, b) => b.ovr - a.ovr);
      marketPick = candidates[0] || null;
    }

    // Últimos 3 resultados do clube
    const pastResults = [];
    (app.state.schedule || []).forEach((r) => {
      if (!r.played) return;
      const fx = r.matches.find((m) => m.homeId === userTeam.id || m.awayId === userTeam.id);
      if (fx && typeof fx.homeScore === "number") {
        const isH = fx.homeId === userTeam.id;
        const myG = isH ? fx.homeScore : fx.awayScore;
        const opG = isH ? fx.awayScore : fx.homeScore;
        pastResults.unshift({
          h: app.getTeamById(fx.homeId),
          a: app.getTeamById(fx.awayId),
          hs: fx.homeScore,
          as: fx.awayScore,
          res: myG > opG ? "V" : myG === opG ? "E" : "D"
        });
      }
    });

    const latestNews = (app.state.news || []).slice(0, 2);

    let nextMatchCta = `<button class="btn btn-primary" id="btn-new-season" style="width:100%">Iniciar Nova Temporada</button>`;
    if (!seasonDone) {
      if (!isMatchDay && nextMatchDate) {
        nextMatchCta = `<button class="btn btn-primary" id="btn-squad-advance" style="width:100%">▶ Avançar até o Jogo (${window.FM.Engine.formatDateBR(nextMatchDate).slice(0, 5)})</button>`;
      } else if (nextInfo && nextInfo.kind === "preseason") {
        nextMatchCta = `<button class="btn btn-primary" id="btn-go-preseason" style="width:100%">▶ Jogar Pré-Temporada</button>`;
      } else if (nextInfo && nextInfo.kind === "copaLnf") {
        nextMatchCta = `<button class="btn btn-primary" id="btn-go-copa-lnf" style="width:100%">▶ Jogar Copa LNF</button>`;
      } else if (currentRound) {
        nextMatchCta = `<button class="btn btn-primary" id="btn-go-match" style="width:100%">▶ Preparar / Jogar Partida</button>`;
      } else if (playoffs) {
        nextMatchCta = `<button class="btn btn-primary" id="btn-go-playoffs" style="width:100%">▶ Jogar ${esc(playoffs.stage)}</button>`;
      }
    }

    return `
      <div class="mgr-dashboard">
        <!-- Linha 1: Banner do Clube + Próximo Jogo -->
        <div class="dash-row-top">
          <div class="dash-club-banner" style="--club-accent:${esc(userTeam.color || "#19C37D")}">
            <div class="dash-banner-left">
              <div class="dash-crest-hero">${renderClubLogo(userTeam, 76)}</div>
              <div>
                <h2 class="dash-club-name">${esc(userTeam.name)}</h2>
                <p class="dash-club-sub">${esc(userTeam.city || app.state.league.leagueName)}${userTeam.coach ? ` · Téc. ${esc(userTeam.coach)}` : ""}</p>
                <div class="dash-stars">${starsHtml} <span class="muted" style="font-size:0.76rem;margin-left:6px">Força ${avgOvr} OVR</span></div>
              </div>
            </div>
            <div class="dash-slogan">JUNTOS<br />POR MAIS<br />CONQUISTAS!</div>
          </div>

          <div class="card dash-next-match">
            <div class="dash-card-head">
              <span class="dash-card-title">${ic("trophy", "qf-gold")} Próximo Jogo</span>
              ${nextInfo ? `<span class="muted" style="font-size:0.75rem">${esc(nextInfo.label)}</span>` : ""}
            </div>
            ${
              nextH && nextA && !seasonDone
                ? `
                  <div class="dash-versus">
                    <div class="dash-vs-team">
                      ${renderClubLogo(nextH, 46)}
                      <span>${esc(nextH.short)}</span>
                    </div>
                    <span class="dash-vs-x">X</span>
                    <div class="dash-vs-team">
                      ${renderClubLogo(nextA, 46)}
                      <span>${esc(nextA.short)}</span>
                    </div>
                  </div>
                  <div class="dash-match-meta">
                    ${ic("calendar")} ${nextMatchDate ? window.FM.Engine.formatDateBR(nextMatchDate) : "Em breve"} · ${ic("stadium")} ${esc(nextH.city || "Quadra Oficial")}
                  </div>
                `
                : `<p class="muted" style="margin:18px 0;text-align:center">Temporada finalizada!</p>`
            }
            ${nextMatchCta}
          </div>
        </div>

        <!-- Linha 2: Mini Classificação + Clube em Números + Destaque do Elenco -->
        <div class="dash-row-mid">
          <div class="card dash-card">
            <div class="dash-card-head">
              <span class="dash-card-title">${ic("chart-bar")} ${esc(app.state.league.leagueName.split(" (")[0])}</span>
              <button class="dash-link" data-dash-go="standings">Ver Classificação →</button>
            </div>
            ${
              (app.state.schedule || []).length === 0
                ? `<p class="muted" style="margin-top:8px">Competição em formato <strong>Mata-Mata direto</strong>. Clique em "Ver Classificação" para abrir o chaveamento completo!</p>`
                : `
                  <div class="table-wrap">
                    <table class="dash-mini-table">
                      <thead><tr><th>#</th><th>Clube</th><th>Pts</th><th>J</th><th>V</th><th>SG</th></tr></thead>
                      <tbody>
                        ${miniRows
                          .map((r) => {
                            const idx = standingsRows.indexOf(r) + 1;
                            const isU = r.teamId === userTeam.id;
                            return `
                              <tr class="${isU ? "dash-row-user" : ""}">
                                <td><strong>${idx}</strong></td>
                                <td><span class="club-inline">${renderClubLogo(r, 18)}<span>${esc(r.short)}</span></span></td>
                                <td><strong>${r.pts}</strong></td>
                                <td>${r.played}</td>
                                <td>${r.wins}</td>
                                <td>${r.gf - r.ga >= 0 ? "+" : ""}${r.gf - r.ga}</td>
                              </tr>`;
                          })
                          .join("")}
                      </tbody>
                    </table>
                  </div>
                `
            }
          </div>

          <div class="card dash-card">
            <div class="dash-card-head">
              <span class="dash-card-title">${ic("chart-up", "qf-green")} Seu Clube em Números</span>
            </div>
            <div class="dash-nums-top">
              ${renderClubLogo(userTeam, 46)}
              <div>
                <div class="dash-big-num">${posNum}º</div>
                <div class="muted" style="font-size:0.74rem">Posição</div>
              </div>
              <div>
                <div class="dash-big-num" style="color:#19C37D">${userRow.pts}</div>
                <div class="muted" style="font-size:0.74rem">Pontos</div>
              </div>
            </div>
            <div class="dash-ved-grid">
              <div class="dash-ved-box"><strong>${userRow.wins}</strong><span>Vitórias</span></div>
              <div class="dash-ved-box"><strong>${userRow.draws}</strong><span>Empates</span></div>
              <div class="dash-ved-box"><strong>${userRow.losses}</strong><span>Derrotas</span></div>
            </div>
            <div class="dash-progress-wrap">
              <div style="display:flex;justify-content:space-between;font-size:0.76rem;margin-bottom:4px">
                <span class="muted">Aproveitamento</span><strong>${aproveitamento}%</strong>
              </div>
              <div class="j-bar"><span style="width:${aproveitamento}%;background:#19C37D"></span></div>
            </div>
          </div>

          <div class="card dash-card">
            <div class="dash-card-head">
              <span class="dash-card-title">${ic("star", "qf-gold")} Destaque do Elenco</span>
              <button class="dash-link" data-dash-go="squad">Ver Elenco →</button>
            </div>
            ${
              starPlayer
                ? `
                  <div class="dash-star-box">
                    <div class="dash-star-shield">
                      <span class="dash-star-ovr">${starOvr}</span>
                      <span class="dash-star-lbl">OVR</span>
                    </div>
                    <div style="flex:1;min-width:0">
                      <strong style="font-size:1.05rem;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(starPlayer.name)}</strong>
                      <div style="margin:4px 0 8px"><span class="pos-badge pos-${starPlayer.pos}">${starPlayer.pos}</span> <span class="muted" style="font-size:0.78rem">${starPlayer.age} anos</span></div>
                      <div class="dash-star-stats">
                        <div><span class="muted">Gols</span><strong>${starPlayer.goals || 0}</strong></div>
                        <div><span class="muted">Físico</span><strong>${Math.round(typeof starPlayer.energy === "number" ? starPlayer.energy : 100)}%</strong></div>
                        <div><span class="muted">Potencial</span><strong style="color:#EABF53">${starPot}</strong></div>
                      </div>
                    </div>
                  </div>
                `
                : ""
            }
          </div>
        </div>

        <!-- Linha 3: Mercado + Últimos Resultados + Notícias -->
        <div class="dash-row-bot">
          <div class="card dash-card">
            <div class="dash-card-head">
              <span class="dash-card-title">${ic("transfer")} Mercado</span>
              ${!app.state.isNationalMode ? `<button class="dash-link" data-dash-go="market">Ver Mercado →</button>` : ""}
            </div>
            ${
              app.state.isNationalMode
                ? `<p class="muted">Modo Seleções Estaduais: mercado desativado. Dispute o título com seus 10 convocados!</p>`
                : marketPick
                ? `
                  <div class="dash-market-row">
                    <div>
                      <strong>${esc(marketPick.player.name)}</strong>
                      <div class="club-inline muted" style="font-size:0.78rem;margin-top:3px">
                        ${renderClubLogo(marketPick.team, 16)} ${esc(marketPick.team.short)} · ${marketPick.player.pos} · OVR ${marketPick.ovr}
                      </div>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">
                      <span class="pos-badge pos-ALA">${formatMoney(marketPick.price)}</span>
                      <button class="btn btn-sm btn-primary" data-dash-go="market">Negociar</button>
                    </div>
                  </div>
                `
                : `<p class="muted">Acesse o Mercado para contratar reforços e jogadores dos Extras.</p>`
            }
          </div>

          <div class="card dash-card">
            <div class="dash-card-head">
              <span class="dash-card-title">${ic("futsal-ball")} Últimos Resultados</span>
              <button class="dash-link" data-dash-go="calendar">Ver Todos →</button>
            </div>
            ${
              pastResults.length === 0
                ? `<p class="muted">Nenhuma partida disputada ainda nesta temporada.</p>`
                : `<div class="dash-results-list">
                    ${pastResults
                      .slice(0, 3)
                      .map(
                        (r) => `
                      <div class="dash-res-row">
                        <span class="club-inline">${renderClubLogo(r.h, 20)} <strong>${r.hs} - ${r.as}</strong> ${renderClubLogo(r.a, 20)}</span>
                        <span class="dash-res-pill res-${r.res}">${r.res}</span>
                      </div>`
                      )
                      .join("")}
                  </div>`
            }
          </div>

          <div class="card dash-card">
            <div class="dash-card-head">
              <span class="dash-card-title">${ic("news")} Notícias</span>
              <button class="dash-link" data-dash-go="news">Ver Mais →</button>
            </div>
            ${
              latestNews.length === 0
                ? `<p class="muted">Sem notícias no momento.</p>`
                : `<div class="dash-news-list">
                    ${latestNews
                      .map(
                        (n) => `
                      <div class="dash-news-item" data-dash-go="news">
                        <strong>${esc(n.title)}</strong>
                        <p class="muted">${esc(n.body)}</p>
                      </div>`
                      )
                      .join("")}
                  </div>`
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderSquadTab(app) {
    const userTeam = app.getUserTeam();
    const starters = window.FM.Engine.getOnCourtPlayers(userTeam);
    const starterSet = new Set(starters.map((p) => p.id));
    const bench = userTeam.players.filter((p) => !starterSet.has(p.id));
    const { calcOverall, calcEffectiveOverall, getFormationSlots, getPositionPenalty } = window.FM.Data;
    const slots = getFormationSlots(userTeam.formation);

    const currentRound = app.state.schedule[app.state.currentRoundIdx];
    const playoffs = app.state.playoffs;
    const seasonDone = !currentRound && (!playoffs || Boolean(playoffs.championId));
    const nextInfo = app.getNextMatchInfo ? app.getNextMatchInfo() : null;
    const nextMatchDate = nextInfo ? nextInfo.date : app.getNextMatchDate();
    const isMatchDay = Boolean(nextMatchDate && (app.state.currentDate || "") >= nextMatchDate);

    // Encontra o próximo confronto do clube do usuário (Copa LNF, rodada ou mata-mata)
    let nextFixture = nextInfo ? nextInfo.fixture : null;
    if (!nextFixture) {
      if (currentRound) {
        nextFixture = currentRound.matches.find(
          (fx) => fx.homeId === app.state.userTeamId || fx.awayId === app.state.userTeamId
        );
      } else if (playoffs && !playoffs.championId) {
        nextFixture = playoffs.matches.find(
          (fx) => !fx.played && (fx.homeId === app.state.userTeamId || fx.awayId === app.state.userTeamId)
        );
      }
    }
    const nextHome = nextFixture ? app.getTeamById(nextFixture.homeId) : null;
    const nextAway = nextFixture ? app.getTeamById(nextFixture.awayId) : null;

    return `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div class="club-inline">
              ${renderClubLogo(userTeam, 42)}
              <div>
                <h2 class="card-title">Elenco — ${esc(userTeam.name)}</h2>
                <p class="muted">${userTeam.city ? `${esc(userTeam.city)}` : ""}${userTeam.coach ? ` · Téc. ${esc(userTeam.coach)}` : ""}${app.state.isNationalMode ? " · Modo Seleções (10 convocados)" : ` · Caixa: <strong>${window.FM.Data.formatMoney(userTeam.budget || 0)}</strong>`}</p>
              </div>
            </div>
            <div class="btn-group" style="align-items:center">
              <button class="btn btn-sm" id="btn-auto-rotate" title="Escalar automaticamente os 5 jogadores mais descansados e eficientes">Rodízio</button>
              <button class="btn btn-blue" id="btn-save-lineup">Salvar Escalação</button>
              ${
                userTeam.savedLineup
                  ? `<button class="btn" id="btn-restore-lineup" title="Voltar ao quinteto salvo">Restaurar Salva</button>`
                  : ""
              }
              ${
                nextHome && nextAway && !seasonDone
                  ? `<span class="club-pill club-inline" style="gap:6px;padding:6px 11px;border-color:rgba(56,189,248,0.4)" title="${esc(nextHome.name)} x ${esc(nextAway.name)}">
                      ${renderClubLogo(nextHome, 20)}
                      <strong>${esc(nextHome.short)}</strong>
                      <span class="muted">x</span>
                      <strong>${esc(nextAway.short)}</strong>
                      ${renderClubLogo(nextAway, 20)}
                    </span>`
                  : ""
              }
              ${
                seasonDone
                  ? `<button class="btn btn-primary" id="btn-new-season">Iniciar Nova Temporada</button>`
                  : !isMatchDay && nextMatchDate
                  ? `<button class="btn btn-amber" id="btn-squad-advance">Avançar (${window.FM.Engine.formatDateBR(nextMatchDate).slice(0, 5)})</button>`
                  : nextInfo && nextInfo.kind === "preseason"
                  ? `<button class="btn btn-blue" id="btn-go-preseason">${ic("bolt", "qf-amber")} Jogar Pré-Temporada</button>`
                  : nextInfo && nextInfo.kind === "copaLnf"
                  ? `<button class="btn btn-amber" id="btn-go-copa-lnf">${ic("trophy", "qf-gold")} Jogar Copa LNF</button>`
                  : currentRound
                  ? `<button class="btn btn-primary" id="btn-go-match">Jogar Rodada ${currentRound.round}</button>`
                  : `<button class="btn btn-primary" id="btn-go-playoffs">Jogar ${esc(playoffs.stage)}</button>`
              }
            </div>
          </div>

          <h3 style="font-size:0.9rem;margin-bottom:8px;color:var(--accent)">Quinteto Titular (5)</h3>
          <div class="table-wrap" style="margin-bottom:16px">
            <table>
              <thead>
                <tr>
                  <th>Vaga</th><th class="hide-mobile">Pos</th><th>Jogador</th><th class="hide-mobile">Idade</th><th>OVR</th><th>Físico</th><th class="hide-mobile">FIN</th><th class="hide-mobile">PAS</th><th class="hide-mobile">MAR</th><th class="hide-mobile">GOL</th><th>Ação</th>
                </tr>
              </thead>
              <tbody>
                ${starters
                  .map((p, idx) => {
                    const slotPos = slots[idx] || "ALA";
                    const fit = getPositionPenalty(p.pos, slotPos);
                    const effOvr = calcEffectiveOverall(p, slotPos);
                    const pEnergy = typeof p.energy === "number" ? p.energy : 100;
                    return `
                  <tr class="${app.selectedSwapStarter === p.id ? "highlight-row" : ""}">
                    <td><span class="pos-badge pos-${slotPos}">${slotPos}</span></td>
                    <td class="hide-mobile"><span class="pos-badge pos-${p.pos}" style="opacity:0.85">${p.pos}</span></td>
                    <td>
                      <strong>${esc(p.name)}</strong>
                      ${p.suspended ? `<span class="pos-badge pos-PIVO">SUSP</span>` : ""}
                      ${fit.penalty > 0 ? `<span style="color:var(--red);font-size:0.74rem;font-weight:700;margin-left:4px">(-${fit.penalty})</span>` : ""}
                      ${renderFatigueBadge(pEnergy)}
                      ${(() => {
                        const pot = window.FM.Data.ensurePlayerPotential(p);
                        const baseOvr = calcOverall(p);
                        return p.age < 30 && pot > baseOvr
                          ? `<span class="muted hide-mobile" style="font-size:0.7rem;margin-left:4px">POT ${pot}</span>`
                          : "";
                      })()}
                    </td>
                    <td class="hide-mobile">${p.age}</td>
                    <td>${renderOvrBadge(effOvr)}</td>
                    <td style="white-space:nowrap;font-size:0.78rem">${renderEnergyBar(pEnergy)}</td>
                    <td class="hide-mobile">${p.attrs.fin}</td>
                    <td class="hide-mobile">${p.attrs.pas}</td>
                    <td class="hide-mobile">${p.attrs.mar}</td>
                    <td class="hide-mobile">${p.attrs.gk}</td>
                    <td>
                      <button class="btn btn-sm ${app.selectedSwapStarter === p.id ? "btn-primary" : app.selectedSwapStarter ? "btn-amber" : ""}" data-swap-starter="${p.id}">
                        ${app.selectedSwapStarter === p.id ? "Selecionado" : app.selectedSwapStarter ? "Inverter" : "Trocar"}
                      </button>
                    </td>
                  </tr>`;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>

          <h3 style="font-size:0.9rem;margin-bottom:8px;color:var(--text-muted)">Banco de Reservas (${bench.length})</h3>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Pos</th><th>Jogador</th><th class="hide-mobile">Idade</th><th>OVR</th><th>Físico</th><th class="hide-mobile">FIN</th><th class="hide-mobile">PAS</th><th class="hide-mobile">MAR</th><th class="hide-mobile">GOL</th><th>Ação</th>
                </tr>
              </thead>
              <tbody>
                ${bench
                  .map((p) => {
                    const pEnergy = typeof p.energy === "number" ? p.energy : 100;
                    return `
                  <tr>
                    <td><span class="pos-badge pos-${p.pos}">${p.pos}</span></td>
                    <td>${esc(p.name)} ${p.suspended ? `<span class="pos-badge pos-PIVO">SUSP</span>` : ""} ${renderFatigueBadge(pEnergy)}</td>
                    <td class="hide-mobile">${p.age}</td>
                    <td>${renderOvrBadge(calcOverall(p))}</td>
                    <td style="white-space:nowrap;font-size:0.78rem">${renderEnergyBar(pEnergy)}</td>
                    <td class="hide-mobile">${p.attrs.fin}</td>
                    <td class="hide-mobile">${p.attrs.pas}</td>
                    <td class="hide-mobile">${p.attrs.mar}</td>
                    <td class="hide-mobile">${p.attrs.gk}</td>
                    <td>
                      <button class="btn btn-sm btn-blue" data-swap-bench="${p.id}" ${app.selectedSwapStarter && !p.suspended ? "" : "disabled"}>
                        Entrar
                      </button>
                    </td>
                  </tr>`;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Prancheta Tática</h2>
            <span class="pos-badge pos-FIXO">Formação ${esc(userTeam.formation)}</span>
          </div>

          <div class="court-wrap" style="margin-bottom:14px">
            <canvas id="tactical-preview" width="460" height="230"></canvas>
          </div>

          <div class="tactic-box">
            <div class="field">
              <label for="sel-formation">Formação</label>
              <select id="sel-formation">
                <option value="3-1" ${userTeam.formation === "3-1" ? "selected" : ""}>3-1 (Com Pivô)</option>
                <option value="2-2" ${userTeam.formation === "2-2" ? "selected" : ""}>2-2 (Quadrado)</option>
                <option value="4-0" ${userTeam.formation === "4-0" ? "selected" : ""}>4-0 (Movimentação)</option>
              </select>
            </div>
            <div class="field">
              <label for="sel-mentality">Postura da Equipe</label>
              <select id="sel-mentality">
                <option value="low" ${userTeam.mentality === "low" ? "selected" : ""}>Retranca (Meia-quadra)</option>
                <option value="balanced" ${userTeam.mentality === "balanced" ? "selected" : ""}>Equilibrada</option>
                <option value="high" ${userTeam.mentality === "high" ? "selected" : ""}>Pressão Alta (+Faltas / +Cansaço)</option>
              </select>
            </div>
          </div>

          <div class="field" style="margin-bottom:14px">
            <label for="sel-training">Foco de Treino Pré-Jogo</label>
            <select id="sel-training">
              <option value="balanced" ${(userTeam.trainingFocus || "balanced") === "balanced" ? "selected" : ""}>Equilibrado</option>
              <option value="fin" ${userTeam.trainingFocus === "fin" ? "selected" : ""}>Finalização (+Ataque)</option>
              <option value="pas" ${userTeam.trainingFocus === "pas" ? "selected" : ""}>Passe &amp; Posse (+Armação)</option>
              <option value="mar" ${userTeam.trainingFocus === "mar" ? "selected" : ""}>Marcação (+Defesa)</option>
              <option value="rec" ${userTeam.trainingFocus === "rec" ? "selected" : ""}>Recuperação Física (+Fôlego / Descanso)</option>
            </select>
          </div>

          <div class="field" style="margin-bottom:16px">
            <label for="sel-user-club">Clube que você treina</label>
            <select id="sel-user-club">
              ${app.state.league.teams
                .map(
                  (t) => `<option value="${t.id}" ${t.id === app.state.userTeamId ? "selected" : ""}>${esc(t.name)}</option>`
                )
                .join("")}
            </select>
          </div>

          <div class="card" style="background:var(--surface-2);padding:14px">
            <h3 style="font-size:0.92rem;margin-bottom:6px">Dicas de Futsal</h3>
            <ul style="padding-left:18px;font-size:0.84rem;color:var(--text-muted);display:flex;flex-direction:column;gap:5px">
              <li><strong>Rodízio:</strong> Jogadores cansam rápido em quadra. Troque durante a partida para evitar gols bobos.</li>
              <li><strong>5 Faltas:</strong> A partir da 6ª falta coletiva no tempo, o adversário bate Tiro Livre Direto sem barreira!</li>
              <li><strong>Goleiro-linha:</strong> Use nos minutos finais se estiver perdendo para pressionar com 5 na linha.</li>
            </ul>
          </div>
        </div>
      </div>
    `;
  }

  function renderFoulPips(fouls) {
    let html = "";
    for (let i = 1; i <= 5; i++) {
      html += `<span class="foul-pip ${fouls >= i ? "active" : ""}"></span>`;
    }
    if (fouls >= 6) {
      html += `<span style="color:var(--red);font-weight:700;margin-left:4px">${fouls} (TIRO LIVRE!)</span>`;
    } else if (fouls === 5) {
      html += `<span style="color:var(--amber);font-weight:700;margin-left:4px">5 (Pendurado)</span>`;
    }
    return html;
  }

  function renderMatchTab(app) {
    const m = app.liveMatch;
    if (!m) {
      const round = app.state.schedule[app.state.currentRoundIdx];
      const playoffs = app.state.playoffs;

      if (!round && playoffs && !playoffs.championId) {
        const userMatch = playoffs.matches.find(
          (fx) => !fx.played && (fx.homeId === app.state.userTeamId || fx.awayId === app.state.userTeamId)
        );
        if (userMatch) {
          const home = app.getTeamById(userMatch.homeId);
          const away = app.getTeamById(userMatch.awayId);
          return `
            <div class="card" style="text-align:center;padding:36px">
              <span class="round-pill" style="margin-bottom:12px;display:inline-block">Mata-Mata · ${esc(playoffs.stage)}</span>
              <h2 class="club-inline" style="justify-content:center;margin-bottom:8px">${renderClubLogo(home, 36)} ${esc(home.name)} x ${esc(away.name)} ${renderClubLogo(away, 36)}</h2>
              <p class="muted" style="margin-bottom:20px">Jogo eliminatório! Em caso de empate no tempo normal, a vaga é decidida nos pênaltis.</p>
              <button class="btn btn-primary" id="btn-start-playoff-match">Iniciar Jogo de Mata-Mata</button>
            </div>
          `;
        }
        return `
          <div class="card" style="text-align:center;padding:36px">
            <span class="round-pill" style="margin-bottom:12px;display:inline-block">Mata-Mata · ${esc(playoffs.stage)}</span>
            <h2 style="margin-bottom:8px">Seu clube não está nesta fase</h2>
            <p class="muted" style="margin-bottom:20px">Simule os confrontos da fase atual para conhecer o campeão da temporada.</p>
            <button class="btn btn-amber" id="btn-sim-playoff-stage">Simular ${esc(playoffs.stage)}</button>
          </div>
        `;
      }

      if (!round) {
        const champ = playoffs && playoffs.championId ? app.getTeamById(playoffs.championId) : null;
        return `
          <div class="card" style="text-align:center;padding:36px">
            <h2>Temporada Finalizada!</h2>
            ${champ ? `<p style="margin-top:8px;color:var(--accent);font-weight:700;font-size:1.1rem">Campeão: ${esc(champ.name)}</p>` : ""}
            <p class="muted" style="margin:10px 0 18px">Confira o resumo na aba Tabela &amp; Jogos ou inicie uma nova temporada.</p>
            <button class="btn btn-primary" id="btn-new-season">Iniciar Nova Temporada</button>
          </div>
        `;
      }
      const userFixture = round.matches.find(
        (fx) => fx.homeId === app.state.userTeamId || fx.awayId === app.state.userTeamId
      );
      const home = app.getTeamById(userFixture.homeId);
      const away = app.getTeamById(userFixture.awayId);
      const isMatchDay = !round.date || (app.state.currentDate || "") >= round.date;

      return `
        <div class="card" style="text-align:center;padding:36px">
          <span class="round-pill" style="margin-bottom:12px;display:inline-block">Rodada ${round.round}${round.date ? ` · ${window.FM.Engine.formatDateBR(round.date)}` : ""}</span>
          <h2 class="club-inline" style="justify-content:center;margin-bottom:8px">${renderClubLogo(home, 36)} ${esc(home.name)} x ${esc(away.name)} ${renderClubLogo(away, 36)}</h2>
          <p class="muted" style="margin-bottom:20px">${isMatchDay ? "Hoje é dia de jogo! Ajuste sua tática ou inicie a partida ao vivo." : `Faltam dias até o jogo (${window.FM.Engine.formatDateBR(round.date)}). Avance o calendário para realizar os treinos e chegar à partida.`}</p>
          ${
            isMatchDay
              ? `<button class="btn btn-primary" id="btn-start-match">Iniciar Partida</button>`
              : `<button class="btn btn-amber" id="btn-squad-advance">Avançar até o Dia do Jogo</button>`
          }
        </div>
      `;
    }

    const userIsHome = m.home.id === app.state.userTeamId;
    const userMatchTeam = userIsHome ? m.home : m.away;
    const onCourt = window.FM.Engine.getOnCourtPlayers(userMatchTeam);
    const onIds = new Set(onCourt.map((p) => p.id));
    const bench = userMatchTeam.players.filter((p) => !onIds.has(p.id));

    const totalPoss = Math.max(1, m.home.possessionTicks + m.away.possessionTicks);
    const homePoss = Math.round((m.home.possessionTicks / totalPoss) * 100);
    const awayPoss = 100 - homePoss;

    return `
      <div class="grid-match">
        <div class="card">
          <div class="scoreboard">
            <div class="score-team">
              <div class="score-team-name">
                ${renderClubLogo(m.home, 32)}
                <span>${esc(m.home.name)}</span>
                ${m.home.redPenaltyTicks > 0 ? `<span class="pos-badge pos-PIVO">1 A MENOS</span>` : ""}
              </div>
              <div class="fouls-row">Faltas: ${renderFoulPips(m.home.fouls)}</div>
            </div>

            <div class="score-center">
              <div class="score-digits">${m.homeScore} - ${m.awayScore}</div>
              ${
                m.penalties
                  ? `<div style="font-size:0.78rem;color:var(--accent);font-weight:700">Pênaltis: ${m.penalties.home} x ${m.penalties.away}</div>`
                  : ""
              }
              <div class="match-clock">
                ${
                  m.finished
                    ? "FIM DE JOGO"
                    : m.halftimePaused
                    ? "INTERVALO"
                    : window.FM.Engine.formatClock(m.half, m.tick)
                }
              </div>
            </div>

            <div class="score-team away">
              <div class="score-team-name">
                ${m.away.redPenaltyTicks > 0 ? `<span class="pos-badge pos-PIVO">1 A MENOS</span>` : ""}
                <span>${esc(m.away.name)}</span>
                ${renderClubLogo(m.away, 32)}
              </div>
              <div class="fouls-row">Faltas: ${renderFoulPips(m.away.fouls)}</div>
            </div>
          </div>

          <div class="court-wrap">
            <canvas id="futsal-court" width="680" height="340"></canvas>
          </div>

          ${
            m.pendingFreeKick
              ? (() => {
                  const takers = userMatchTeam.players
                    .filter((p) => !p.suspended && !p.redCard)
                    .slice()
                    .sort((a, b) => b.attrs.fin - a.attrs.fin);
                  return `
                  <div class="card" style="background:rgba(239,68,68,0.12);border-color:var(--red);margin-bottom:14px;padding:14px">
                    <div class="card-header" style="margin-bottom:10px">
                      <div>
                        <h3 class="card-title" style="color:#fca5a5">TIRO LIVRE DIRETO (10m) — 6ª+ Falta!</h3>
                        <p class="muted">Escolha o cobrador (você pode chamar um especialista do banco para bater):</p>
                      </div>
                    </div>
                    <div class="sub-list" style="max-height:210px;overflow-y:auto">
                      ${takers
                        .map((p) => {
                          const inCourt = onIds.has(p.id);
                          return `
                          <div class="sub-row">
                            <div>
                              <span class="pos-badge pos-${p.pos}">${p.pos}</span>
                              <strong>${esc(p.name)}</strong>
                              <span class="muted" style="margin-left:6px">FIN: <strong>${p.attrs.fin}</strong> · ${inCourt ? "Em quadra" : "<span style='color:var(--gold)'>Banco (entra p/ bater)</span>"}</span>
                            </div>
                            <button class="btn btn-sm btn-primary" data-take-fk="${p.id}">Bater</button>
                          </div>`;
                        })
                        .join("")}
                    </div>
                  </div>`;
                })()
              : ""
          }

          ${
            m.pendingCoachDecision
              ? (() => {
                  const dec = m.pendingCoachDecision;
                  return `
                  <div class="card" style="background:rgba(25,195,125,0.10);border-color:var(--accent);margin-bottom:14px;padding:14px">
                    <div style="margin-bottom:8px">
                      <span class="pos-badge pos-ALA" style="margin-bottom:5px;display:inline-block">${esc(dec.kicker)}</span>
                      <h3 class="card-title" style="margin:4px 0 2px">${esc(dec.title)}</h3>
                      <p class="muted" style="font-size:0.84rem">${esc(dec.desc)}</p>
                    </div>
                    <div class="btn-group" style="flex-direction:column;gap:6px">
                      ${dec.options
                        .map(
                          (o) => `
                        <button class="btn btn-primary" data-coach-opt="${o.id}" style="width:100%;justify-content:space-between;display:flex;gap:8px;text-align:left">
                          <span>${esc(o.label)}</span>
                          <span style="opacity:0.84;font-size:0.74rem;white-space:nowrap">${esc(o.effect)}</span>
                        </button>`
                        )
                        .join("")}
                    </div>
                  </div>`;
                })()
              : ""
          }

          ${
            m.finished && window.FM.ManagerTactics && window.FM.ManagerTactics.generatePostMatchAnalysis
              ? (() => {
                  const an = window.FM.ManagerTactics.generatePostMatchAnalysis(m, app.state.userTeamId);
                  if (!an) return "";
                  return `
                  <div class="card" style="background:rgba(15,23,42,0.75);border-color:rgba(250,204,21,0.45);margin-bottom:14px;padding:14px">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px">
                      <h3 class="card-title" style="color:var(--gold)">${ic("chart-up", "qf-gold")} Análise Tática Pós-Jogo</h3>
                      <span class="pos-badge pos-PIVO">${esc(an.verdict)}</span>
                    </div>
                    <div class="stats-grid" style="margin-bottom:10px">
                      <div class="stat-box"><div class="val">${an.offEff}%</div><div class="lbl">Eficiência Ofensiva</div></div>
                      <div class="stat-box"><div class="val">${an.defEff}%</div><div class="lbl">Eficiência Defensiva</div></div>
                      <div class="stat-box"><div class="val">${an.passPct}%</div><div class="lbl">Precisão Passes</div></div>
                    </div>
                    ${
                      an.insights.length > 0
                        ? `<div style="display:flex;flex-direction:column;gap:5px;margin-bottom:8px;font-size:0.84rem">
                            ${an.insights.map((txt) => `<div>• ${esc(txt)}</div>`).join("")}
                          </div>`
                        : ""
                    }
                    ${
                      an.bestPlayer
                        ? `<div class="muted" style="font-size:0.82rem">
                            ${ic("star", "qf-gold")} <strong>Destaque da sua equipe:</strong> ${esc(an.bestPlayer.name)} (${an.bestPlayer.pos}) — Nota <strong style="color:var(--gold)">${an.bestPlayer.rating.toFixed(1)}</strong>
                            ${an.bestPlayer.goals > 0 ? ` · ${an.bestPlayer.goals} gol(s)` : ""}${an.bestPlayer.saves > 0 ? ` · ${an.bestPlayer.saves} defesa(s)` : ""}
                          </div>`
                        : ""
                    }
                  </div>`;
                })()
              : ""
          }

          <div class="match-controls">
            ${
              m.finished
                ? `<button class="btn btn-primary" id="btn-finish-round">Confirmar Resultado &amp; Avançar Rodada</button>`
                : m.halftimePaused
                ? `<button class="btn btn-primary" id="btn-second-half">Iniciar 2º Tempo</button>`
                : `
                  <button class="btn ${app.matchTimer ? "btn-amber" : "btn-primary"}" id="btn-toggle-play">
                    ${app.matchTimer ? "Pausar" : "Play"}
                  </button>
                  <button class="btn ${(m.watchMode || "normal") === "rapida" ? "btn-blue" : ""}" data-watch-mode="rapida" title="Simulação ágil sem pausas táticas">Rápida</button>
                  <button class="btn ${(m.watchMode || "normal") === "normal" ? "btn-blue" : ""}" data-watch-mode="normal" title="Ritmo equilibrado com momentos-chave">Normal</button>
                  <button class="btn ${(m.watchMode || "normal") === "detalhada" ? "btn-blue" : ""}" data-watch-mode="detalhada" title="Controle total e mais intervenções">Detalhada</button>
                  <button class="btn btn-amber" id="btn-timeout" ${userMatchTeam.timeoutsLeft <= 0 ? "disabled" : ""}>
                    Pedir Tempo (${userMatchTeam.timeoutsLeft})
                  </button>
                  <button class="btn ${userMatchTeam.flyGK ? "btn-red" : ""}" id="btn-fly-gk">
                    Goleiro-Linha: ${userMatchTeam.flyGK ? "ON" : "OFF"}
                  </button>
                  <button class="btn" id="btn-quick-sim" title="Pular para o fim da partida">
                    Simular Rápido
                  </button>
                `
            }
          </div>

          ${(() => {
            const oppMatchTeam = m.home.id === app.state.userTeamId ? m.away : m.home;
            const MT = window.FM.ManagerTactics;
            const oppStyleLbl = MT && MT.PLAY_STYLES[oppMatchTeam.playStyle] ? MT.PLAY_STYLES[oppMatchTeam.playStyle].label : "Equilibrado";
            const oppMarkLbl = MT && MT.MARKING_TYPES[oppMatchTeam.marking] ? MT.MARKING_TYPES[oppMatchTeam.marking].label : "Zona";
            const hPassPct = m.home.passesAttempted ? Math.round((m.home.passesCompleted / m.home.passesAttempted) * 100) : 0;
            const aPassPct = m.away.passesAttempted ? Math.round((m.away.passesCompleted / m.away.passesAttempted) * 100) : 0;
            return `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;font-size:0.78rem">
                <span class="pos-badge pos-FIXO">Rival (${esc(oppMatchTeam.short)}): ${esc(oppStyleLbl)} · ${esc(oppMatchTeam.formation)} · ${esc(oppMarkLbl)}${oppMatchTeam.flyGK ? " · Goleiro-Linha" : ""}</span>
                <span class="muted">Escanteios: ${m.home.corners || 0} / ${m.away.corners || 0} · Perdas: ${m.home.turnovers || 0} / ${m.away.turnovers || 0}</span>
              </div>
              <div class="stats-grid">
                <div class="stat-box">
                  <div class="val">${homePoss}% / ${awayPoss}%</div>
                  <div class="lbl">Posse de Bola</div>
                </div>
                <div class="stat-box">
                  <div class="val">${m.home.shots} (${m.home.shotsOnTarget || 0}) / ${m.away.shots} (${m.away.shotsOnTarget || 0})</div>
                  <div class="lbl">Finalizações (No Gol)</div>
                </div>
                <div class="stat-box">
                  <div class="val">${hPassPct}% / ${aPassPct}%</div>
                  <div class="lbl">Passes Certos</div>
                </div>
                <div class="stat-box">
                  <div class="val">${m.home.recoveries || 0} / ${m.away.recoveries || 0}</div>
                  <div class="lbl">Desarmes / Recup.</div>
                </div>
                <div class="stat-box">
                  <div class="val">${m.home.saves} / ${m.away.saves}</div>
                  <div class="lbl">Defesas de Goleiro</div>
                </div>
              </div>
            `;
          })()}

          <div class="commentary-log">
            ${m.logs
              .map((l) => `<div class="log-item ${l.type}">${esc(l.text)}</div>`)
              .join("")}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Substituições &amp; Tática ao Vivo</h2>
              <p class="muted">Troque manual ou use o rodízio automático posição por posição.</p>
            </div>
            <div class="btn-group">
              <button class="btn btn-sm btn-blue" id="btn-auto-sub" ${m.finished ? "disabled" : ""} title="Substitui cansados posição por posição (ou mais próxima)">
                Substituir Auto
              </button>
              <button class="btn btn-sm ${userMatchTeam.autoSub ? "btn-primary" : ""}" id="btn-toggle-autosub" ${m.finished ? "disabled" : ""} title="Ativa rodízio automático contínuo durante a partida">
                Auto-Sub: ${userMatchTeam.autoSub ? "ON" : "OFF"}
              </button>
            </div>
          </div>

          <div class="tactic-box" style="margin-bottom:12px">
            <div class="field">
              <label for="live-formation">Formação</label>
              <select id="live-formation" ${m.finished ? "disabled" : ""}>
                <option value="3-1" ${userMatchTeam.formation === "3-1" ? "selected" : ""}>3-1 (Pivô ref.)</option>
                <option value="2-2" ${userMatchTeam.formation === "2-2" ? "selected" : ""}>2-2 (Compacto)</option>
                <option value="4-0" ${userMatchTeam.formation === "4-0" ? "selected" : ""}>4-0 (Movimentação)</option>
              </select>
            </div>
            <div class="field">
              <label for="live-play-style">Estilo de Jogo</label>
              <select id="live-play-style" ${m.finished ? "disabled" : ""}>
                <option value="possession" ${userMatchTeam.playStyle === "possession" ? "selected" : ""}>Posse de Bola</option>
                <option value="direct" ${userMatchTeam.playStyle === "direct" ? "selected" : ""}>Jogo Direto</option>
                <option value="counter" ${userMatchTeam.playStyle === "counter" ? "selected" : ""}>Contra-Ataque</option>
                <option value="high_press" ${userMatchTeam.playStyle === "high_press" ? "selected" : ""}>Pressão Alta</option>
                <option value="low_block" ${userMatchTeam.playStyle === "low_block" ? "selected" : ""}>Marcação Baixa</option>
              </select>
            </div>
            <div class="field">
              <label for="live-marking">Marcação</label>
              <select id="live-marking" ${m.finished ? "disabled" : ""}>
                <option value="zone" ${userMatchTeam.marking === "zone" ? "selected" : ""}>Por Zona</option>
                <option value="man" ${userMatchTeam.marking === "man" ? "selected" : ""}>Individual</option>
              </select>
            </div>
            <div class="field">
              <label for="live-intensity">Intensidade</label>
              <select id="live-intensity" ${m.finished ? "disabled" : ""}>
                <option value="conservative" ${userMatchTeam.intensity === "conservative" ? "selected" : ""}>Conservadora</option>
                <option value="balanced" ${userMatchTeam.intensity === "balanced" ? "selected" : ""}>Equilibrada</option>
                <option value="aggressive" ${userMatchTeam.intensity === "aggressive" ? "selected" : ""}>Agressiva</option>
              </select>
            </div>
            <div class="field" style="grid-column:1 / -1">
              <label for="live-instruction">Orientação Tática</label>
              <select id="live-instruction" ${m.finished ? "disabled" : ""}>
                <option value="none" ${userMatchTeam.instruction === "none" ? "selected" : ""}>Padrão da Equipe</option>
                <option value="pivot_play" ${userMatchTeam.instruction === "pivot_play" ? "selected" : ""}>Acionar o Pivô</option>
                <option value="wing_overload" ${userMatchTeam.instruction === "wing_overload" ? "selected" : ""}>Forçar as Alas</option>
                <option value="shoot_on_sight" ${userMatchTeam.instruction === "shoot_on_sight" ? "selected" : ""}>Chutar de Média Distância</option>
                <option value="slow_tempo" ${userMatchTeam.instruction === "slow_tempo" ? "selected" : ""}>Cadenciar o Ritmo</option>
              </select>
            </div>
          </div>

          ${
            onCourt.some((p) => p.pos !== "GK" && p.energy < 40)
              ? `<div class="fatigue-alert-banner">${ic("warning", "qf-amber")} Jogador(es) esgotado(s) em quadra! Rendimento caiu e risco de falta subiu — faça rodízio!</div>`
              : ""
          }
          <h3 style="font-size:0.86rem;margin-bottom:6px;color:var(--accent)">Em Quadra (5)</h3>
          <div class="sub-list" style="margin-bottom:14px">
            ${onCourt
              .map(
                (p) => `
              <div class="sub-row ${app.liveSubOutId === p.id ? "selected" : ""} ${p.energy < 35 ? "sub-row-exhausted" : ""}">
                <div>
                  <span class="pos-badge pos-${p.pos}">${p.pos}</span>
                  <strong>${esc(p.name)}</strong> ${renderFatigueBadge(p.energy)}
                  <span class="pos-badge pos-FIXO" style="font-size:0.65rem;margin-left:4px" title="Nota na partida">${(typeof p.matchRating === "number" ? p.matchRating : 6.3).toFixed(1)}</span>
                  <div style="margin-top:3px;font-size:0.78rem">${renderEnergyBar(p.energy, p.matchMaxEnergy)}</div>
                </div>
                <button class="btn btn-sm ${app.liveSubOutId === p.id ? "btn-primary" : app.liveSubOutId ? "btn-amber" : ""}" data-live-out="${p.id}" ${m.finished ? "disabled" : ""}>
                  ${app.liveSubOutId === p.id ? "Selecionado" : app.liveSubOutId ? "Inverter" : "Substituir"}
                </button>
              </div>`
              )
              .join("")}
          </div>

          <h3 style="font-size:0.86rem;margin-bottom:6px;color:var(--text-muted)">Banco de Reservas${app.liveSubOutId ? " · Comparação com quem sai" : ""}</h3>
          <div class="sub-list">
            ${(() => {
              const outP = app.liveSubOutId ? onCourt.find((pl) => pl.id === app.liveSubOutId) : null;
              const calcOvr = window.FM.Data ? window.FM.Data.calcOverall : () => 70;
              const deltaHtml = (label, vIn, vOut) => {
                const d = Math.round(vIn - vOut);
                const col = d > 0 ? "#19C37D" : d < 0 ? "#f87171" : "#94a3b8";
                const sign = d > 0 ? "+" : "";
                return `<span style="color:${col};font-weight:700">${label} ${sign}${d}</span>`;
              };
              return bench
                .map((p) => {
                  let cmpHtml = "";
                  if (outP) {
                    const samePos = p.pos === outP.pos;
                    cmpHtml = `<div style="margin-top:4px;font-size:0.71rem;display:flex;gap:8px;flex-wrap:wrap">
                      ${samePos ? `<span style="color:#19C37D;font-weight:700">Posição natural</span>` : `<span style="color:#eabf53">Improvisado (${p.pos}→${outP.pos})</span>`}
                      ${deltaHtml("OVR", calcOvr(p), calcOvr(outP))}
                      ${deltaHtml("FIN", (p.attrs && p.attrs.fin) || 60, (outP.attrs && outP.attrs.fin) || 60)}
                      ${deltaHtml("PAS", (p.attrs && p.attrs.pas) || 60, (outP.attrs && outP.attrs.pas) || 60)}
                      ${deltaHtml("MAR", (p.attrs && p.attrs.mar) || 60, (outP.attrs && outP.attrs.mar) || 60)}
                      ${deltaHtml("FÔL", p.energy || 100, outP.energy || 100)}
                    </div>`;
                  }
                  return `
                  <div class="sub-row">
                    <div>
                      <span class="pos-badge pos-${p.pos}">${p.pos}</span>
                      <span>${esc(p.name)}</span> ${renderFatigueBadge(p.energy)}
                      <span class="muted" style="font-size:0.72rem;margin-left:4px">OVR ${calcOvr(p)}</span>
                      <div style="margin-top:3px;font-size:0.78rem">${renderEnergyBar(p.energy, p.matchMaxEnergy)}</div>
                      ${cmpHtml}
                    </div>
                    <button class="btn btn-sm btn-blue" data-live-in="${p.id}" ${app.liveSubOutId && !m.finished ? "" : "disabled"}>
                      Entrar
                    </button>
                  </div>`;
                })
                .join("");
            })()}
          </div>
        </div>
      </div>
    `;
  }

  function renderKnockoutBracket(app, scorers) {
    const po = app.state.playoffs;
    const stageOrder = ["Oitavas de Final", "Quartas de Final", "Semifinal", "Final"];
    const expectedCounts = { "Oitavas de Final": 8, "Quartas de Final": 4, Semifinal: 2, Final: 1 };

    const byStage = {};
    if (po && Array.isArray(po.historyStages)) {
      po.historyStages.forEach((st) => {
        byStage[st.stage] = st.matches;
      });
    }
    if (po && po.stage && !byStage[po.stage]) {
      byStage[po.stage] = po.matches;
    }

    const renderMatchCard = (fx) => {
      if (!fx) {
        return `
          <div class="bracket-match" style="opacity:0.5">
            <div class="bracket-team"><span class="muted">A definir</span><span class="bracket-score">-</span></div>
            <div class="bracket-team"><span class="muted">A definir</span><span class="bracket-score">-</span></div>
          </div>`;
      }
      const h = app.getTeamById(fx.homeId);
      const a = app.getTeamById(fx.awayId);
      const isUser = fx.homeId === app.state.userTeamId || fx.awayId === app.state.userTeamId;
      const hWin = fx.played && fx.winnerId === fx.homeId;
      const aWin = fx.played && fx.winnerId === fx.awayId;
      const hScore = fx.played ? `${fx.homeScore}${fx.penalties ? ` (${fx.penalties.home})` : ""}` : "-";
      const aScore = fx.played ? `${fx.awayScore}${fx.penalties ? ` (${fx.penalties.away})` : ""}` : "-";

      return `
        <div class="bracket-match ${isUser ? "user-match" : ""}">
          <div class="bracket-team ${hWin ? "winner" : ""}">
            <span class="club-inline">${renderClubLogo(h, 20)} <span>${esc(h ? h.name : "?")}</span></span>
            <span class="bracket-score">${hScore}</span>
          </div>
          <div class="bracket-team ${aWin ? "winner" : ""}">
            <span class="club-inline">${renderClubLogo(a, 20)} <span>${esc(a ? a.name : "?")}</span></span>
            <span class="bracket-score">${aScore}</span>
          </div>
        </div>`;
    };

    const champ = po && po.championId ? app.getTeamById(po.championId) : null;

    return `
      <div class="card" style="margin-bottom:18px">
        <div class="card-header">
          <div>
            <h2 class="card-title">Chaveamento — ${esc(app.state.league.leagueName)}</h2>
            <p class="muted">Mata-mata em jogo único (empate decide nos pênaltis). ${po && !po.championId ? `Fase atual: <strong>${esc(po.stage)}</strong>` : ""}</p>
          </div>
          ${
            champ
              ? `<span class="club-pill club-inline" style="border-color:var(--accent);color:#4ade80">
                  ${renderClubLogo(champ, 22)} Campeão: <strong>${esc(champ.name)}</strong>
                </span>`
              : ""
          }
        </div>

        <div class="bracket-wrap">
          ${stageOrder
            .map((stageName) => {
              const matches = byStage[stageName] || [];
              const count = expectedCounts[stageName];
              const cards = [];
              for (let i = 0; i < count; i++) {
                cards.push(renderMatchCard(matches[i] || null));
              }
              return `
                <div class="bracket-col">
                  <div class="bracket-col-title">${stageName}</div>
                  <div class="bracket-matches">${cards.join("")}</div>
                </div>`;
            })
            .join("")}
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header"><h2 class="card-title">Artilheiros do Torneio</h2></div>
          ${
            scorers.length === 0
              ? `<p class="muted">Nenhum gol marcado ainda.</p>`
              : `
            <table>
              <thead><tr><th>Jogador</th><th>Seleção / Clube</th><th>Gols</th></tr></thead>
              <tbody>
                ${scorers
                  .slice(0, 10)
                  .map((s) => `<tr><td>${esc(s.name)}</td><td>${esc(s.team)}</td><td><strong>${s.goals}</strong></td></tr>`)
                  .join("")}
              </tbody>
            </table>`
          }
        </div>

        <div class="card">
          <div class="card-header"><h2 class="card-title">Sala de Troféus</h2></div>
          ${
            app.state.history && app.state.history.length > 0
              ? `
            <div class="sub-list">
              ${app.state.history
                .map(
                  (h) => `
                <div class="sub-row">
                  <span>Temp. ${h.season}</span>
                  <strong>${esc(h.championName)}</strong>
                  <span class="muted">Artilheiro: ${esc(h.topScorer)}</span>
                </div>`
                )
                .join("")}
            </div>`
              : `<p class="muted">Conquiste o mata-mata para registrar o primeiro campeão!</p>`
          }
        </div>
      </div>
    `;
  }

  function renderPreseasonBracket(app) {
    const pre = app.state.preseason;
    if (!pre) return `<div class="card"><p class="muted">Torneio de Pré-Temporada indisponível nesta competição.</p></div>`;

    const stageOrder = ["Quartas de Final", "Semifinal", "Final"];
    const expectedCounts = { "Quartas de Final": 4, Semifinal: 2, Final: 1 };
    const byStage = {};
    if (Array.isArray(pre.historyStages)) {
      pre.historyStages.forEach((st) => {
        byStage[st.stage] = st.matches;
      });
    }
    if (pre.stage && !byStage[pre.stage]) {
      byStage[pre.stage] = pre.matches;
    }

    const renderPreCard = (fx) => {
      if (!fx) {
        return `
          <div class="bracket-match tbd">
            <div class="bracket-team"><span class="muted">A definir</span><span class="bracket-score">-</span></div>
            <div class="bracket-team"><span class="muted">A definir</span><span class="bracket-score">-</span></div>
          </div>`;
      }
      const h = app.getTeamById(fx.homeId);
      const a = app.getTeamById(fx.awayId);
      if (!h || !a) return "";
      const hWin = fx.played && fx.winnerId === h.id;
      const aWin = fx.played && fx.winnerId === a.id;
      const isUser = h.id === app.state.userTeamId || a.id === app.state.userTeamId;
      const penNote = fx.penalties ? `<div class="bracket-pen">Pênaltis: ${fx.penalties.home} x ${fx.penalties.away}</div>` : "";
      return `
        <div class="bracket-match ${isUser ? "user-match" : ""}">
          <div class="bracket-team ${hWin ? "winner" : fx.played ? "loser" : ""}">
            <span class="club-inline">${renderClubLogo(h, 20)}<span>${esc(h.name)}</span></span>
            <span class="bracket-score">${fx.played ? fx.homeScore : "-"}</span>
          </div>
          <div class="bracket-team ${aWin ? "winner" : fx.played ? "loser" : ""}">
            <span class="club-inline">${renderClubLogo(a, 20)}<span>${esc(a.name)}</span></span>
            <span class="bracket-score">${fx.played ? fx.awayScore : "-"}</span>
          </div>
          ${penNote}
        </div>`;
    };

    const champ = pre.championId ? app.getTeamById(pre.championId) : null;
    const userFx = app.getUserPreseasonFixture ? app.getUserPreseasonFixture() : null;
    const isPreDay = Boolean(userFx && pre.date && (app.state.currentDate || "") >= pre.date);

    return `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${ic("bolt", "qf-amber")} Torneio de Pré-Temporada ${app.state.league.season}</h2>
            <p class="muted">
              Clubes sorteados de todas as ligas do Brasil (sem seleções estaduais) ·
              <strong>Campeão: R$ 180 mil</strong> · Vice: R$ 90 mil · Vitória: R$ 30 mil
            </p>
          </div>
          <div class="btn-group">
            ${
              champ
                ? `<span class="pos-badge pos-ALA">${ic("trophy", "qf-gold")} ${esc(champ.name)}</span>`
                : isPreDay
                ? `<button class="btn btn-blue" id="btn-go-preseason">${ic("bolt", "qf-amber")} Jogar ${esc(pre.stage)}</button>`
                : ""
            }
            ${
              !champ
                ? `<button class="btn btn-sm" id="btn-skip-preseason" title="Simular rapidamente todo o torneio de pré-temporada">Simular Pré-Temp.</button>`
                : ""
            }
          </div>
        </div>

        <div class="bracket-grid" style="grid-template-columns:repeat(3,minmax(210px,1fr))">
          ${stageOrder
            .map((stName) => {
              const matches = byStage[stName] || [];
              const count = expectedCounts[stName];
              const cards = [];
              for (let i = 0; i < count; i++) {
                cards.push(renderPreCard(matches[i] || null));
              }
              return `
                <div class="bracket-col ${pre.stage === stName && !champ ? "active-stage" : ""}">
                  <div class="bracket-col-title">${stName}</div>
                  <div class="bracket-matches">${cards.join("")}</div>
                </div>`;
            })
            .join("")}
        </div>
      </div>
    `;
  }

  function renderCopaLnfBracket(app, leagueRows) {
    const copa = app.state.copaLnf;
    if (!copa) {
      const remaining = Math.max(0, 5 - (app.state.currentRoundIdx || 0));
      const top8 = (leagueRows || []).slice(0, 8);
      return `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${ic("trophy", "qf-gold")} Copa LNF ${app.state.league.season} — Classificação em Andamento</h2>
              <p class="muted">Mata-mata entre os <strong>8 melhores da LNF</strong> e os <strong>8 melhores da LNF Silver</strong>. Sorteio automático após a 5ª rodada (faltam ${remaining} rodada(s)).</p>
            </div>
            <span class="pos-badge pos-ALA">G-8 Garante Vaga</span>
          </div>
          <h3 style="font-size:0.9rem;margin-bottom:8px;color:var(--gold)">G-8 Atual da Sua Divisão (${esc(app.state.league.leagueName)})</h3>
          <div class="sub-list">
            ${top8
              .map(
                (r, idx) => `
              <div class="sub-row ${r.teamId === app.state.userTeamId ? "selected" : ""}">
                <span class="club-inline">
                  <strong>${idx + 1}º</strong>
                  ${renderClubLogo(r, 22)}
                  <strong>${esc(r.name)}</strong>
                </span>
                <span class="muted">${r.pts} pts (${r.played} J)</span>
              </div>`
              )
              .join("")}
          </div>
        </div>
      `;
    }

    const stageOrder = ["Oitavas de Final", "Quartas de Final", "Semifinal", "Final"];
    const expectedCounts = { "Oitavas de Final": 8, "Quartas de Final": 4, Semifinal: 2, Final: 1 };
    const byStage = {};
    if (Array.isArray(copa.historyStages)) {
      copa.historyStages.forEach((st) => {
        byStage[st.stage] = st.matches;
      });
    }
    if (copa.stage && !byStage[copa.stage]) {
      byStage[copa.stage] = copa.matches;
    }

    const renderCupCard = (fx) => {
      if (!fx) {
        return `
          <div class="bracket-match tbd">
            <div class="bracket-team"><span class="muted">A definir</span><span class="bracket-score">-</span></div>
            <div class="bracket-team"><span class="muted">A definir</span><span class="bracket-score">-</span></div>
          </div>`;
      }
      const h = app.getTeamById(fx.homeId);
      const a = app.getTeamById(fx.awayId);
      if (!h || !a) return "";
      const hWin = fx.played && fx.winnerId === h.id;
      const aWin = fx.played && fx.winnerId === a.id;
      const isUser = h.id === app.state.userTeamId || a.id === app.state.userTeamId;
      const penNote = fx.penalties ? `<div class="bracket-pen">Pênaltis: ${fx.penalties.home} x ${fx.penalties.away}</div>` : "";
      return `
        <div class="bracket-match ${isUser ? "user-match" : ""}">
          <div class="bracket-team ${hWin ? "winner" : fx.played ? "loser" : ""}">
            <span class="club-inline">${renderClubLogo(h, 20)}<span>${esc(h.name)}</span></span>
            <span class="bracket-score">${fx.played ? fx.homeScore : "-"}</span>
          </div>
          <div class="bracket-team ${aWin ? "winner" : fx.played ? "loser" : ""}">
            <span class="club-inline">${renderClubLogo(a, 20)}<span>${esc(a.name)}</span></span>
            <span class="bracket-score">${fx.played ? fx.awayScore : "-"}</span>
          </div>
          ${penNote}
        </div>`;
    };

    const champ = copa.championId ? app.getTeamById(copa.championId) : null;
    const userFx = app.getUserCopaLnfFixture ? app.getUserCopaLnfFixture() : null;
    const isCopaDay = Boolean(userFx && copa.date && (app.state.currentDate || "") >= copa.date);

    return `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${ic("trophy", "qf-gold")} Copa LNF ${app.state.league.season} — Chaveamento</h2>
            <p class="muted">
              ${
                champ
                  ? `Campeão da Copa LNF: ${esc(champ.name)}! (Premiação: R$ 250 mil)`
                  : `Fase atual: <strong>${esc(copa.stage)}</strong> · Data: <strong>${window.FM.Engine.formatDateBR(copa.date)}</strong>`
              }
            </p>
          </div>
          <div class="btn-group">
            ${
              champ
                ? `<span class="pos-badge pos-ALA">${ic("trophy", "qf-gold")} ${esc(champ.name)}</span>`
                : isCopaDay
                ? `<button class="btn btn-amber" id="btn-go-copa-lnf">${ic("trophy", "qf-gold")} Jogar ${esc(copa.stage)}</button>`
                : userFx
                ? `<span class="pos-badge pos-FIXO">Você está nas ${esc(copa.stage)}!</span>`
                : `<span class="muted">Seu clube não está nesta fase</span>`
            }
          </div>
        </div>

        <div class="bracket-grid">
          ${stageOrder
            .map((stName) => {
              const matches = byStage[stName] || [];
              const count = expectedCounts[stName];
              const cards = [];
              for (let i = 0; i < count; i++) {
                cards.push(renderCupCard(matches[i] || null));
              }
              return `
                <div class="bracket-col ${copa.stage === stName && !champ ? "active-stage" : ""}">
                  <div class="bracket-col-title">${stName}</div>
                  <div class="bracket-matches">${cards.join("")}</div>
                </div>`;
            })
            .join("")}
        </div>
      </div>
    `;
  }

  function renderStandingsTab(app) {
    const scorers = [];
    app.state.league.teams.forEach((t) => {
      t.players.forEach((p) => {
        if ((p.goals || 0) > 0) {
          scorers.push({ name: p.name, team: t.short, goals: p.goals });
        }
      });
    });
    scorers.sort((a, b) => b.goals - a.goals);

    // Em modos Mata-Mata puro (Desafio dos Estados / Copa), exibe o Chaveamento em vez de tabela
    if ((app.state.schedule || []).length === 0 && app.state.playoffs) {
      return renderKnockoutBracket(app, scorers);
    }

    const rows = Object.values(app.state.standings).sort((a, b) => {
      if (b.pts !== a.pts) return b.pts - a.pts;
      const gdA = a.gf - a.ga;
      const gdB = b.gf - b.ga;
      if (gdB !== gdA) return gdB - gdA;
      return b.gf - a.gf;
    });
    const div = app.state.division || null;
    const hasCopaLnf = div === "lnf" || div === "silver";
    const hasPreseason = Boolean(app.state.preseason);
    const prizes = window.FM.Engine.getCompetitionPrizes(
      div,
      app.state.league.leagueName,
      app.state.isNationalMode
    );
    const subNavHtml =
      hasCopaLnf || hasPreseason
        ? `
      <div class="btn-group" style="margin-bottom:14px">
        <button class="btn ${app.standingsView !== "copaLnf" && app.standingsView !== "preseason" ? "btn-primary" : ""}" data-standings-view="league">
          Tabela &amp; Jogos (${esc(app.state.league.leagueName)})
        </button>
        ${
          hasPreseason
            ? `<button class="btn ${app.standingsView === "preseason" ? "btn-blue" : ""}" data-standings-view="preseason">
                ${ic("bolt", "qf-amber")} Pré-Temporada ${app.state.preseason.championId ? "(Encerrada)" : `(${esc(app.state.preseason.stage)})`}
              </button>`
            : ""
        }
        ${
          hasCopaLnf
            ? `<button class="btn ${app.standingsView === "copaLnf" ? "btn-amber" : ""}" data-standings-view="copaLnf">
                ${ic("trophy", "qf-gold")} Copa LNF ${app.state.copaLnf ? `(${esc(app.state.copaLnf.championId ? "Encerrada" : app.state.copaLnf.stage)})` : "(G-8 x G-8)"}
              </button>`
            : ""
        }
      </div>`
        : "";

    if (hasPreseason && app.standingsView === "preseason") {
      return subNavHtml + renderPreseasonBracket(app);
    }
    if (hasCopaLnf && app.standingsView === "copaLnf") {
      return subNavHtml + renderCopaLnfBracket(app, rows);
    }

    const prizeStripHtml =
      prizes.champion > 0
        ? `<div class="muted" style="margin-top:12px;padding:10px 12px;border-radius:10px;background:rgba(7,12,24,0.65);border:1px solid rgba(250,204,21,0.22);font-size:0.8rem">
            <strong style="color:var(--gold)">Premiações da Temporada:</strong>
            ${ic("trophy", "qf-gold")} Campeão: <strong>${window.FM.Data.formatMoney(prizes.champion)}</strong> ·
            ${ic("medal", "qf-silver")} Vice: <strong>${window.FM.Data.formatMoney(prizes.runnerUp)}</strong> ·
            ${ic("medal", "qf-bronze")} Semifinal: <strong>${window.FM.Data.formatMoney(prizes.semi)}</strong> ·
            Vitória/jogo: <strong>${window.FM.Data.formatMoney(prizes.matchWin)}</strong>
          </div>`
        : "";

    const currentRound = app.state.schedule[app.state.currentRoundIdx];

    return `
      ${subNavHtml}
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Classificação — ${esc(app.state.league.leagueName)}</h2>
            <span class="muted">Temporada ${app.state.league.season}</span>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th><th>Time</th><th>P</th><th>J</th><th>V</th><th class="hide-mobile">E</th><th class="hide-mobile">D</th><th class="hide-mobile">GP</th><th class="hide-mobile">GC</th><th>SG</th>
                </tr>
              </thead>
              <tbody>
                ${rows
                  .map((r, i) => {
                    const isUser = r.teamId === app.state.userTeamId;
                    const isPromo = div === "silver" && i < 4;
                    const isReleg = div === "lnf" && rows.length >= 12 && i >= rows.length - 4;
                    const rowCls = [
                      isUser ? "highlight-row" : "",
                      isPromo ? "zone-promo" : "",
                      isReleg ? "zone-releg" : ""
                    ].filter(Boolean).join(" ");
                    return `
                  <tr class="${rowCls}">
                    <td><strong>${i + 1}</strong></td>
                    <td>
                      <span class="club-inline">
                        ${renderClubLogo(r, 22)}
                        <strong>${esc(r.name)}</strong>
                        ${isPromo ? `<span class="pos-badge pos-ALA" style="font-size:0.62rem">ACESSO</span>` : ""}
                        ${isReleg ? `<span class="pos-badge pos-PIVO" style="font-size:0.62rem">Z-4</span>` : ""}
                      </span>
                    </td>
                    <td><strong>${r.pts}</strong></td>
                    <td>${r.played}</td>
                    <td>${r.wins}</td>
                    <td class="hide-mobile">${r.draws}</td>
                    <td class="hide-mobile">${r.losses}</td>
                    <td class="hide-mobile">${r.gf}</td>
                    <td class="hide-mobile">${r.ga}</td>
                    <td>${r.gf - r.ga}</td>
                  </tr>`;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
          ${prizeStripHtml}
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Jogos &amp; Artilharia</h2>
          </div>

          ${
            currentRound
              ? `
            <h3 style="font-size:0.9rem;margin-bottom:8px;color:var(--amber)">Rodada ${currentRound.round} (Atual)</h3>
            <div class="sub-list" style="margin-bottom:18px">
              ${currentRound.matches
                .map((fx) => {
                  const h = app.getTeamById(fx.homeId);
                  const a = app.getTeamById(fx.awayId);
                  return `<div class="sub-row"><span class="club-inline">${renderClubLogo(h, 20)} ${esc(h.name)}</span><strong>x</strong><span class="club-inline">${esc(a.name)} ${renderClubLogo(a, 20)}</span></div>`;
                })
                .join("")}
            </div>
          `
              : app.state.playoffs
              ? `
            <h3 style="font-size:0.9rem;margin-bottom:8px;color:var(--amber)">Mata-Mata — ${esc(app.state.playoffs.stage)}</h3>
            ${
              app.state.playoffs.championId
                ? `<p style="margin-bottom:12px;color:var(--accent);font-weight:700;font-size:1.05rem">Campeão: ${esc(app.getTeamById(app.state.playoffs.championId).name)}!</p>`
                : ""
            }
            <div class="sub-list" style="margin-bottom:18px">
              ${app.state.playoffs.matches
                .map((fx) => {
                  const h = app.getTeamById(fx.homeId);
                  const a = app.getTeamById(fx.awayId);
                  const scoreTxt = fx.played
                    ? `${fx.homeScore} x ${fx.awayScore}${fx.penalties ? ` (${fx.penalties.home}x${fx.penalties.away} pên.)` : ""}`
                    : "x";
                  return `<div class="sub-row"><span>${esc(h.name)}</span><strong>${scoreTxt}</strong><span>${esc(a.name)}</span></div>`;
                })
                .join("")}
            </div>
          `
              : `<p style="margin-bottom:16px;color:var(--accent);font-weight:700">Líder: ${esc(rows[0].name)}!</p>`
          }

          <h3 style="font-size:0.9rem;margin-bottom:8px">Artilheiros da Liga</h3>
          ${
            scorers.length === 0
              ? `<p class="muted">Nenhum gol marcado ainda.</p>`
              : `
            <table>
              <thead><tr><th>Jogador</th><th>Time</th><th>Gols</th></tr></thead>
              <tbody>
                ${scorers
                  .slice(0, 8)
                  .map((s) => `<tr><td>${esc(s.name)}</td><td>${esc(s.team)}</td><td><strong>${s.goals}</strong></td></tr>`)
                  .join("")}
              </tbody>
            </table>`
          }

          ${
            app.state.history && app.state.history.length > 0
              ? `
            <h3 style="font-size:0.9rem;margin:18px 0 8px;color:var(--amber)">Sala de Troféus</h3>
            <div class="sub-list">
              ${app.state.history
                .map(
                  (h) => `
                <div class="sub-row">
                  <span>Temp. ${h.season}</span>
                  <strong>${esc(h.championName)}</strong>
                  <span class="muted">Artilheiro: ${esc(h.topScorer)}</span>
                </div>`
                )
                .join("")}
            </div>`
              : ""
          }
        </div>
      </div>
    `;
  }

  function renderEditorTab(app) {
    const team = app.getTeamById(app.editorTeamId) || app.state.league.teams[0];

    return `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Editor de Clube</h2>
              <p class="muted">Personalize nome, sigla, cor e atletas de qualquer clube da competição atual.</p>
            </div>
          </div>

          <div class="form-grid">
            <div class="field">
              <label for="ed-select-team">Selecionar Time</label>
              <select id="ed-select-team">
                ${app.state.league.teams
                  .map((t) => `<option value="${t.id}" ${t.id === team.id ? "selected" : ""}>${esc(t.name)}</option>`)
                  .join("")}
              </select>
            </div>
            <div class="field">
              <label for="ed-team-name">Nome do Clube</label>
              <input type="text" id="ed-team-name" value="${esc(team.name)}" />
            </div>
            <div class="field">
              <label for="ed-team-short">Sigla (3 letras)</label>
              <input type="text" id="ed-team-short" maxlength="4" value="${esc(team.short)}" />
            </div>
            <div class="field">
              <label for="ed-team-color">Cor</label>
              <input type="color" id="ed-team-color" value="${team.color}" />
            </div>
          </div>
          <button class="btn btn-primary" id="btn-save-team-info">Salvar Dados do Time</button>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Jogadores de ${esc(team.name)} (${team.players.length})</h2>
          </div>

          <div class="form-grid" style="background:var(--surface-2);padding:12px;border-radius:10px;border:1px solid var(--border)">
            <div class="field">
              <label>Novo Jogador</label>
              <input type="text" id="new-p-name" placeholder="Nome ou apelido" />
            </div>
            <div class="field">
              <label>Idade</label>
              <input type="number" id="new-p-age" value="23" min="16" max="45" />
            </div>
            <div class="field">
              <label>Posição</label>
              <select id="new-p-pos">
                <option value="GK">GK (Goleiro)</option>
                <option value="FIXO">FIXO</option>
                <option value="ALA" selected>ALA</option>
                <option value="PIVO">PIVO</option>
              </select>
            </div>
            <div class="field" style="justify-content:flex-end">
              <button class="btn btn-primary" id="btn-add-player">+ Adicionar</button>
            </div>
          </div>

          <div class="table-wrap" style="max-height:420px;overflow-y:auto">
            <table>
              <thead>
                <tr>
                  <th>Nome</th><th>Idade</th><th>Pos</th><th>FIN</th><th>PAS</th><th>MAR</th><th>GOL</th><th></th>
                </tr>
              </thead>
              <tbody>
                ${team.players
                  .map(
                    (p) => `
                  <tr>
                    <td><input type="text" style="width:130px" value="${esc(p.name)}" data-ed-p="${p.id}" data-field="name" /></td>
                    <td><input type="number" style="width:58px" value="${p.age}" min="16" max="45" data-ed-p="${p.id}" data-field="age" /></td>
                    <td>
                      <select data-ed-p="${p.id}" data-field="pos">
                        ${["GK", "FIXO", "ALA", "PIVO"]
                          .map((pos) => `<option value="${pos}" ${p.pos === pos ? "selected" : ""}>${pos}</option>`)
                          .join("")}
                      </select>
                    </td>
                    <td><input type="number" style="width:56px" value="${p.attrs.fin}" min="1" max="99" data-ed-p="${p.id}" data-attr="fin" /></td>
                    <td><input type="number" style="width:56px" value="${p.attrs.pas}" min="1" max="99" data-ed-p="${p.id}" data-attr="pas" /></td>
                    <td><input type="number" style="width:56px" value="${p.attrs.mar}" min="1" max="99" data-ed-p="${p.id}" data-attr="mar" /></td>
                    <td><input type="number" style="width:56px" value="${p.attrs.gk}" min="1" max="99" data-ed-p="${p.id}" data-attr="gk" /></td>
                    <td>
                      <button class="btn btn-sm btn-red" data-del-p="${p.id}" ${team.players.length <= 5 ? "disabled" : ""}>X</button>
                    </td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function renderOutgoingOffersList(outgoingOffers, budget, windowOpen) {
    const { formatMoney } = window.FM.Data;
    if (!Array.isArray(outgoingOffers) || outgoingOffers.length === 0) return "";
    const statusBadge = {
      pending: { label: "Aguardando", cls: "pos-FIXO" },
      counter: { label: "Contraproposta", cls: "pos-PIVO" },
      accepted: { label: "Aceita", cls: "pos-ALA" },
      rejected_club: { label: "Clube Recusou", cls: "pos-GK" },
      rejected_player: { label: "Jogador Recusou", cls: "pos-GK" }
    };
    return `
      <div class="sub-list">
        ${outgoingOffers
          .map((o) => {
            const st = statusBadge[o.status] || statusBadge.pending;
            const borderColor =
              o.status === "accepted"
                ? "rgba(25,195,125,0.5)"
                : o.status === "counter"
                ? "rgba(250,204,21,0.5)"
                : o.status === "rejected_player" || o.status === "rejected_club"
                ? "rgba(248,113,113,0.45)"
                : "rgba(56,189,248,0.4)";
            return `
            <div class="sub-row" style="flex-direction:column;align-items:stretch;gap:8px;border-color:${borderColor}">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                <span class="club-inline">
                  ${renderClubLogo({ logo: o.fromTeamLogo, name: o.fromTeamName }, 24)}
                  <strong>${esc(o.playerName)}</strong>
                  <span class="muted">(${esc(o.fromTeamShort)} · ${o.playerPos} · OVR ${o.playerOvr})</span>
                </span>
                <span class="pos-badge ${st.cls}">${st.label}</span>
              </div>
              <div class="muted" style="font-size:0.82rem">${esc(o.reason)}</div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                <span style="font-size:0.86rem">
                  Sua oferta: <strong>${formatMoney(o.amount)}</strong>
                  ${o.status === "counter" && o.counterAmount ? ` · Pedida: <strong style="color:var(--gold)">${formatMoney(o.counterAmount)}</strong>` : ""}
                </span>
                <div class="btn-group">
                  ${
                    o.status === "pending"
                      ? `<button class="btn btn-sm btn-blue" data-check-outgoing="${o.id}">Ver Resposta</button>
                         <button class="btn btn-sm btn-red" data-dismiss-outgoing="${o.id}">Cancelar</button>`
                      : o.status === "counter"
                      ? `<button class="btn btn-sm btn-amber" data-accept-counter="${o.id}" ${windowOpen && budget >= (o.counterAmount || 0) ? "" : "disabled"}>Aceitar (${formatMoney(o.counterAmount)})</button>
                         <button class="btn btn-sm btn-red" data-dismiss-outgoing="${o.id}">Recusar</button>`
                      : o.status === "accepted"
                      ? `<button class="btn btn-sm btn-primary" data-accept-outgoing="${o.id}" ${windowOpen && budget >= o.amount ? "" : "disabled"}>Finalizar Contratação</button>
                         <button class="btn btn-sm" data-dismiss-outgoing="${o.id}">Desistir</button>`
                      : `<button class="btn btn-sm" data-dismiss-outgoing="${o.id}">Fechar</button>`
                  }
                </div>
              </div>
            </div>`;
          })
          .join("")}
      </div>`;
  }

  function renderMarketTab(app) {
    const { calcOverall, calcBuyPrice, calcSellValue, calcFreeAgentFee, calcSalary, formatMoney } = window.FM.Data;
    const userTeam = app.getUserTeam();
    const budget = userTeam.budget || 0;
    const payroll = userTeam.players.reduce((s, p) => s + calcSalary(p), 0);
    const filter = app.marketPosFilter || "ALL";
    const stateFilter = app.marketStateFilter || "ALL";
    const clubFilter = app.marketClubFilter || "ALL";
    const divFilter = app.marketDivFilter || "ALL";
    const ageFilter = app.marketAgeFilter || "ALL";
    const minOvr = Number(app.marketMinOvr) || 0;
    const sortBy = app.marketSortBy || "ovr";
    const affordableOnly = Boolean(app.marketAffordableOnly);
    const searchQuery = (app.marketSearchQuery || "").trim();

    const userDiv = app.state.division || null;
    const hasSisterMarket = (userDiv === "lnf" || userDiv === "silver") && Array.isArray(app.state.sisterTeams) && app.state.sisterTeams.length > 0;
    const primaryDivLabel = userDiv === "lnf" ? "LNF" : userDiv === "silver" ? "SILVER" : "";
    const sisterDivLabel = userDiv === "lnf" ? "SILVER" : userDiv === "silver" ? "LNF" : "";

    // Para clubes da LNF Silver: identifica os 4 clubes da LNF principal que estão em má fase (menor força média)
    const strugglingLnfIds = new Set();
    if (userDiv === "silver" && hasSisterMarket) {
      app.state.sisterTeams
        .slice()
        .sort((a, b) => {
          const avgA = a.players.reduce((s, p) => s + calcOverall(p), 0) / Math.max(1, a.players.length);
          const avgB = b.players.reduce((s, p) => s + calcOverall(p), 0) / Math.max(1, b.players.length);
          return avgA - avgB;
        })
        .slice(0, 4)
        .forEach((t) => strugglingLnfIds.add(t.id));
    }

    const marketTeams = [
      ...app.state.league.teams
        .filter((t) => t.id !== userTeam.id)
        .map((t) => ({ team: t, divTag: primaryDivLabel, isSister: false })),
      ...(hasSisterMarket
        ? app.state.sisterTeams.map((t) => ({ team: t, divTag: sisterDivLabel, isSister: true }))
        : [])
    ];

    const otherClubs = marketTeams
      .map((entry) => ({ ...entry.team, _divTag: entry.divTag }))
      .sort((a, b) => a.name.localeCompare(b.name));
    const normStr = (s) =>
      String(s || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
    const normQ = normStr(searchQuery);
    const windowOpen = app.isTransferWindowOpen();
    const seasonYear = app.state.league.season || 2026;

    const freeAgentsAll = app.state.freeAgents || [];
    const statesList = [...new Set(freeAgentsAll.map((p) => p.state).filter(Boolean))].sort();
    const freeAgents = freeAgentsAll
      .filter((p) => (filter === "ALL" || p.pos === filter) && (stateFilter === "ALL" || p.state === stateFilter))
      .map((p) => ({
        player: p,
        ovr: calcOverall(p),
        pot: window.FM.Data.ensurePlayerPotential(p),
        fee: calcFreeAgentFee(p)
      }))
      .sort((a, b) => b.ovr - a.ovr);

    const available = [];
    marketTeams.forEach(({ team: t, divTag, isSister }) => {
      if (clubFilter !== "ALL" && t.id !== clubFilter) return;
      if (divFilter !== "ALL" && divTag !== divFilter) return;
      const starterIds = new Set(t.starters || []);
      const isStrugglingLnf = userDiv === "silver" && isSister && strugglingLnfIds.has(t.id);

      t.players.forEach((p) => {
        // Regra LNF Silver -> LNF Principal: só pode contratar se o clube da LNF estiver mal OU o jogador não estiver jogando (reserva)
        let lnfNote = "";
        if (userDiv === "silver" && isSister) {
          const isReserve = !starterIds.has(p.id);
          if (!isStrugglingLnf && !isReserve) return;
          lnfNote = isReserve ? "Reserva LNF" : "Clube em crise";
        }
        if (filter !== "ALL" && p.pos !== filter) return;
        if (ageFilter === "u23" && p.age > 23) return;
        if (ageFilter === "prime" && (p.age < 24 || p.age > 30)) return;
        if (ageFilter === "vet" && p.age < 31) return;
        const ovr = calcOverall(p);
        if (minOvr > 0 && ovr < minOvr) return;
        const value = calcBuyPrice(p);
        if (affordableOnly && value > budget) return;
        if (normQ && !normStr(p.name).includes(normQ) && !normStr(t.name).includes(normQ) && !normStr(t.short).includes(normQ)) {
          return;
        }
        available.push({
          team: t,
          divTag,
          lnfNote,
          player: p,
          ovr,
          pot: window.FM.Data.ensurePlayerPotential(p),
          value,
          salary: calcSalary(p)
        });
      });
    });
    if (sortBy === "pot") available.sort((a, b) => b.pot - a.pot || b.ovr - a.ovr);
    else if (sortBy === "price_asc") available.sort((a, b) => a.value - b.value || b.ovr - a.ovr);
    else if (sortBy === "age_asc") available.sort((a, b) => a.player.age - b.player.age || b.ovr - a.ovr);
    else available.sort((a, b) => b.ovr - a.ovr);

    const hasActiveClubFilters =
      filter !== "ALL" || clubFilter !== "ALL" || divFilter !== "ALL" || ageFilter !== "ALL" || minOvr > 0 || affordableOnly || Boolean(searchQuery);

    return `
      <div class="card" style="margin-bottom:14px;padding:12px 16px;border-color:${windowOpen ? "rgba(34,197,94,0.55)" : "rgba(239,68,68,0.6)"};background:${windowOpen ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.12)"}">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <div>
            <strong style="color:${windowOpen ? "#4ade80" : "#fca5a5"};font-family:var(--font-display);text-transform:uppercase">
              ${windowOpen ? "Janela de Transferências Aberta" : "Janela de Transferências Fechada"}
            </strong>
            <p class="muted" style="margin-top:2px">
              ${
                windowOpen
                  ? `Contratações e vendas liberadas até <strong>31/03/${seasonYear}</strong> (ou pós-temporada).`
                  : `Prazo encerrado em 31/03/${seasonYear}. Novas contratações só serão liberadas ao final da temporada!`
              }
            </p>
          </div>
          <span class="pos-badge ${windowOpen ? "pos-ALA" : "pos-PIVO"}">${windowOpen ? "ABERTA" : "FECHADA"}</span>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px">
        <div class="card-header">
          <div>
            <h2 class="card-title">Jogadores Sem Clube — Extras &amp; Agentes Livres (${freeAgents.length})</h2>
            <p class="muted">Caixa: <strong>${formatMoney(budget)}</strong> · Sem multa de clube (apenas luvas).</p>
          </div>
          <div class="btn-group">
            <select id="market-state-filter">
              <option value="ALL" ${stateFilter === "ALL" ? "selected" : ""}>Todos os estados</option>
              ${statesList.map((uf) => `<option value="${uf}" ${stateFilter === uf ? "selected" : ""}>${uf}</option>`).join("")}
            </select>
            <select id="market-pos-filter">
              <option value="ALL" ${filter === "ALL" ? "selected" : ""}>Todas posições</option>
              <option value="GK" ${filter === "GK" ? "selected" : ""}>Goleiros</option>
              <option value="FIXO" ${filter === "FIXO" ? "selected" : ""}>Fixos</option>
              <option value="ALA" ${filter === "ALA" ? "selected" : ""}>Alas</option>
              <option value="PIVO" ${filter === "PIVO" ? "selected" : ""}>Pivôs</option>
            </select>
          </div>
        </div>

        <div class="table-wrap" style="max-height:320px;overflow-y:auto">
          <table>
            <thead>
              <tr>
                <th>UF</th><th>Pos</th><th>Jogador</th><th>Idade</th><th>OVR</th><th>POT</th><th>FIN</th><th>DRI</th><th>Luvas</th><th>Ação</th>
              </tr>
            </thead>
            <tbody>
              ${
                freeAgents.length === 0
                  ? `<tr><td colspan="10" class="muted" style="text-align:center;padding:16px">Nenhum agente livre disponível para este filtro.</td></tr>`
                  : freeAgents
                      .map(
                        (item) => `
                  <tr>
                    <td><span class="pos-badge pos-FIXO">${esc(item.player.state || "BR")}</span></td>
                    <td><span class="pos-badge pos-${item.player.pos}">${item.player.pos}</span></td>
                    <td><strong>${esc(item.player.name)}</strong></td>
                    <td>${item.player.age}</td>
                    <td>${renderOvrBadge(item.ovr)}</td>
                    <td><span class="muted" style="font-weight:700;color:${item.pot > item.ovr ? "var(--accent)" : "var(--text-muted)"}">${item.pot}</span></td>
                    <td>${item.player.attrs.fin}</td>
                    <td>${item.player.attrs.dri}</td>
                    <td>${formatMoney(item.fee)}</td>
                    <td>
                      <button class="btn btn-sm btn-primary" data-sign-free="${item.player.id}" ${windowOpen && budget >= item.fee ? "" : "disabled"}>
                        Contratar
                      </button>
                    </td>
                  </tr>`
                      )
                      .join("")
              }
            </tbody>
          </table>
        </div>
      </div>

      ${
        (app.state.outgoingOffers || []).length > 0
          ? `
        <div class="card" style="margin-bottom:14px">
          <div class="card-header">
            <div>
              <h2 class="card-title">${ic("transfer")} Minhas Propostas Enviadas (${app.state.outgoingOffers.length})</h2>
              <p class="muted">Acompanhe as respostas dos clubes e dos jogadores às suas propostas oficiais.</p>
            </div>
          </div>
          ${renderOutgoingOffersList(app.state.outgoingOffers, budget, windowOpen)}
        </div>`
          : ""
      }

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Mercado de Clubes (${available.length})</h2>
              <p class="muted">
                Folha por rodada: <strong>${formatMoney(payroll)}</strong>
                ${
                  userDiv === "lnf"
                    ? " · Você pode contratar livremente da LNF e da LNF Silver."
                    : userDiv === "silver"
                    ? " · Da LNF principal: liberados apenas reservas sem espaço ou atletas de clubes em crise."
                    : ""
                }
              </p>
            </div>
            <input
              type="text"
              id="market-search-input"
              placeholder="Pesquisar jogador ou clube..."
              value="${esc(searchQuery)}"
              style="min-width:190px;flex:1;max-width:260px"
            />
          </div>

          <div class="btn-group" style="margin-bottom:12px;gap:6px">
            <select id="market-club-pos-filter" style="flex:1 1 110px">
              <option value="ALL" ${filter === "ALL" ? "selected" : ""}>Posição: Todas</option>
              <option value="GK" ${filter === "GK" ? "selected" : ""}>Goleiro (GK)</option>
              <option value="FIXO" ${filter === "FIXO" ? "selected" : ""}>Fixo</option>
              <option value="ALA" ${filter === "ALA" ? "selected" : ""}>Ala</option>
              <option value="PIVO" ${filter === "PIVO" ? "selected" : ""}>Pivô</option>
            </select>
            ${
              hasSisterMarket
                ? `<select id="market-div-filter" style="flex:1 1 115px">
                    <option value="ALL" ${divFilter === "ALL" ? "selected" : ""}>Liga: LNF + Silver</option>
                    <option value="LNF" ${divFilter === "LNF" ? "selected" : ""}>Só LNF Principal</option>
                    <option value="SILVER" ${divFilter === "SILVER" ? "selected" : ""}>Só LNF Silver</option>
                  </select>`
                : ""
            }
            <select id="market-club-filter" style="flex:1 1 130px">
              <option value="ALL" ${clubFilter === "ALL" ? "selected" : ""}>Clube: Todos</option>
              ${otherClubs.map((c) => `<option value="${c.id}" ${clubFilter === c.id ? "selected" : ""}>${esc(c.name)}${c._divTag ? ` (${c._divTag})` : ""}</option>`).join("")}
            </select>
            <select id="market-age-filter" style="flex:1 1 115px">
              <option value="ALL" ${ageFilter === "ALL" ? "selected" : ""}>Idade: Todas</option>
              <option value="u23" ${ageFilter === "u23" ? "selected" : ""}>Jovens (≤ 23)</option>
              <option value="prime" ${ageFilter === "prime" ? "selected" : ""}>Auge (24–30)</option>
              <option value="vet" ${ageFilter === "vet" ? "selected" : ""}>Experientes (31+)</option>
            </select>
            <select id="market-ovr-filter" style="flex:1 1 100px">
              <option value="0" ${minOvr === 0 ? "selected" : ""}>OVR: Todos</option>
              <option value="75" ${minOvr === 75 ? "selected" : ""}>OVR 75+</option>
              <option value="80" ${minOvr === 80 ? "selected" : ""}>OVR 80+</option>
              <option value="85" ${minOvr === 85 ? "selected" : ""}>OVR 85+</option>
            </select>
            <select id="market-sort-filter" style="flex:1 1 125px">
              <option value="ovr" ${sortBy === "ovr" ? "selected" : ""}>Ordenar: OVR</option>
              <option value="pot" ${sortBy === "pot" ? "selected" : ""}>Maior Potencial</option>
              <option value="price_asc" ${sortBy === "price_asc" ? "selected" : ""}>Menor Preço</option>
              <option value="age_asc" ${sortBy === "age_asc" ? "selected" : ""}>Mais Jovem</option>
            </select>
            <button class="btn btn-sm ${affordableOnly ? "btn-primary" : ""}" id="btn-market-affordable" title="Mostrar apenas jogadores que cabem no seu caixa atual">
              ${affordableOnly ? `${ic("check", "qf-green")} No meu caixa` : "No meu caixa"}
            </button>
            ${
              hasActiveClubFilters
                ? `<button class="btn btn-sm" id="btn-market-reset-filters">Limpar</button>`
                : ""
            }
          </div>

          <div class="table-wrap" style="max-height:480px;overflow-y:auto">
            <table>
              <thead>
                <tr>
                  <th>Pos</th><th>Jogador</th><th>Clube</th><th>Idade</th><th>OVR</th><th>POT</th><th>Valor</th><th>Ação</th>
                </tr>
              </thead>
              <tbody>
                ${
                  available.length === 0
                    ? `<tr><td colspan="8" class="muted" style="text-align:center;padding:18px">Nenhum jogador encontrado para "${esc(searchQuery)}".</td></tr>`
                    : available
                        .slice(0, 50)
                        .map(
                          (item) => `
                  <tr>
                    <td><span class="pos-badge pos-${item.player.pos}">${item.player.pos}</span></td>
                    <td>
                      <strong>${esc(item.player.name)}</strong>
                      ${item.lnfNote ? `<span class="pos-badge pos-FIXO" style="font-size:0.6rem;margin-left:4px">${esc(item.lnfNote)}</span>` : ""}
                    </td>
                    <td>
                      <span class="club-inline">
                        ${renderClubLogo(item.team, 18)} ${esc(item.team.short)}
                        ${item.divTag ? `<span class="muted" style="font-size:0.65rem">(${item.divTag})</span>` : ""}
                      </span>
                    </td>
                    <td>${item.player.age}</td>
                    <td>${renderOvrBadge(item.ovr)}</td>
                    <td><span class="muted" style="font-weight:700;color:${item.pot > item.ovr ? "var(--accent)" : "var(--text-muted)"}">${item.pot}</span></td>
                    <td>${formatMoney(item.value)}</td>
                    <td>
                      ${(() => {
                        const activeOffer = (app.state.outgoingOffers || []).find(
                          (o) =>
                            o.playerId === item.player.id &&
                            (o.status === "pending" || o.status === "counter" || o.status === "accepted")
                        );
                        if (activeOffer) {
                          return `<button class="btn btn-sm" disabled>Em negociação</button>`;
                        }
                        const canPropose =
                          windowOpen && budget >= Math.min(10000, Math.round(item.value * 0.7)) && item.team.players.length > 6;
                        return `<button class="btn btn-sm btn-primary" data-propose-team="${item.team.id}" data-propose-player="${item.player.id}" ${canPropose ? "" : "disabled"}>Propor</button>`;
                      })()}
                    </td>
                  </tr>`
                        )
                        .join("")
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Vender do Seu Elenco (${userTeam.players.length})</h2>
              <p class="muted">Mínimo de 6 atletas no elenco para manter reservas.</p>
            </div>
          </div>
          <div class="table-wrap" style="max-height:480px;overflow-y:auto">
            <table>
              <thead>
                <tr>
                  <th>Pos</th><th>Jogador</th><th>OVR</th><th>Valor</th><th>Salário</th><th>Ação</th>
                </tr>
              </thead>
              <tbody>
                ${userTeam.players
                  .map((p) => {
                    const val = calcSellValue(p);
                    const sal = calcSalary(p);
                    return `
                    <tr>
                      <td><span class="pos-badge pos-${p.pos}">${p.pos}</span></td>
                      <td><strong>${esc(p.name)}</strong></td>
                      <td>${renderOvrBadge(calcOverall(p))}</td>
                      <td>${formatMoney(val)}</td>
                      <td>${formatMoney(sal)}</td>
                      <td>
                        <button class="btn btn-sm btn-red" data-sell-player="${p.id}" ${windowOpen && userTeam.players.length <= 6 ? "disabled" : windowOpen ? "" : "disabled"}>
                          Vender
                        </button>
                      </td>
                    </tr>`;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function renderStartScreen(app) {
    const slots = window.FM.Storage.getSlotsSummary();
    const firstEmpty = slots.find((s) => s.empty);
    const targetSlot = app.selectedNewCareerSlot || (firstEmpty ? firstEmpty.slot : 1);
    const targetSlotObj = slots.find((s) => s.slot === targetSlot);

    const comp = app.selectedCompetition || "lnf2026";
    const previewTeams = app.getPreviewTeamsForComp(comp);
    const chosenClubId =
      app.selectedStartClubId && previewTeams.some((t) => t.id === app.selectedStartClubId)
        ? app.selectedStartClubId
        : previewTeams[0].id;

    const savedJourney = window.FM.JourneyData ? window.FM.JourneyData.loadJourney() : null;

    const isMobileApp = Boolean(window.FM.Desktop && window.FM.Desktop.isMobileApp && window.FM.Desktop.isMobileApp());
    const isDesktopApp = Boolean(window.FM.Desktop && window.FM.Desktop.isTauri && window.FM.Desktop.isTauri() && !isMobileApp);
    const startView = app.startView || app.mobileStartView || "home";

    // 1. Versão APK Mobile — Tela Principal limpa
    if (isMobileApp && startView !== "manager_setup") {
      return `
      <div class="welcome-screen mobile-app-home">
        <header class="home-header">
          <div class="home-brand">
            <img class="home-logo-thumb" src="assets/logo-quinta-falta.png" alt="Quinta Falta" />
            <span class="home-wordmark">Quinta Falta</span>
          </div>
          <span class="pos-badge pos-ALA" style="font-size:0.7rem">VERSÃO MOBILE</span>
        </header>

        <section class="welcome-hero hero-split">
          <div class="hero-copy">
            <h1>Cinco em quadra.<br />Nenhuma falta sobrando.</h1>
            <p>
              Assuma a prancheta dos clubes da LNF e LNF Silver ou crie seu atleta na várzea até a Seleção Brasileira.
              <span class="hero-inline-tag">${ic("futsal-ball")} Futsal Brasileiro 2026</span>
            </p>
            <div class="hero-cta-row">
              <button class="btn btn-primary hero-cta-btn" id="btn-hero-manager">${ic("futsal-ball")} Modo Manager</button>
              <button class="btn btn-amber hero-cta-btn" id="btn-hero-journey">
                ${savedJourney ? `${ic("sparkle")} Continuar Minha Jornada (${esc(savedJourney.athlete.nickname)})` : `${ic("sparkle")} Jogar Minha Jornada`}
              </button>
            </div>
          </div>
          <div class="hero-visual-3d">
            <img class="hero-card-3d" src="assets/hero-falcao-3d.jpg" alt="Quinta Falta 3D" />
          </div>
        </section>

        <div class="card mobile-about-card">
          <div class="card-header" style="margin-bottom:10px">
            <div>
              <h2 class="card-title">${ic("trophy", "qf-gold")} Sobre o Quinta Falta</h2>
              <p class="muted">Simulador completo de futsal brasileiro feito para jogar onde estiver.</p>
            </div>
          </div>
          <div class="mobile-info-grid">
            <div class="mobile-info-item">
              <div class="mobile-info-ic">${ic("users", "qf-green")}</div>
              <div>
                <strong>Modo Manager</strong>
                <p class="muted">Comande clubes reais, ajuste táticas ao vivo, faça substituições volantes e negocie propostas no mercado.</p>
              </div>
            </div>
            <div class="mobile-info-item">
              <div class="mobile-info-ic">${ic("sparkle", "qf-gold")}</div>
              <div>
                <strong>Minha Jornada</strong>
                <p class="muted">Crie seu atleta, evolua atributos e habilidades, encare minigames decisivos e chegue à Seleção Brasileira.</p>
              </div>
            </div>
            <div class="mobile-info-item">
              <div class="mobile-info-ic">${ic("stadium", "qf-blue")}</div>
              <div>
                <strong>Competições Oficiais 2026</strong>
                <p class="muted">LNF, LNF Silver com acesso/rebaixamento, Campeonato Brasileiro, Taça Brasil, Copa LNF e Desafio dos Estados.</p>
              </div>
            </div>
            <div class="mobile-info-item">
              <div class="mobile-info-ic">${ic("bolt", "qf-amber")}</div>
              <div>
                <strong>100% Offline &amp; Quadra 2D</strong>
                <p class="muted">Transmissão tática 2D ao vivo, salvamento automático local no aparelho e sem necessidade de internet.</p>
              </div>
            </div>
          </div>
          <div class="muted" style="margin-top:12px;font-size:0.74rem;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">
            <span>Quinta Falta · v1.0.0 Mobile</span>
            <span>Feito para fãs de futsal brasileiro</span>
          </div>
        </div>
      </div>
      `;
    }

    // 2. Versão Web — Tela cheia (Hero 100vh + Sobre o Jogo abaixo + Modal JOGAR AQUI!)
    if (!isMobileApp && !isDesktopApp && startView !== "manager_setup") {
      return `
      <div class="web-landing-screen">
        <div class="web-hero-stage">
          <header class="home-header">
            <div class="home-brand">
              <img class="home-logo-thumb" src="assets/logo-quinta-falta.png" alt="Quinta Falta" />
              <span class="home-wordmark">Quinta Falta</span>
            </div>
            <button class="home-update-pill" id="btn-header-play">
              <span class="home-pulse-dot"></span> JOGAR NO NAVEGADOR
            </button>
            <div class="home-nav-links">
              <button class="home-link-btn" id="btn-header-manager">Modo Manager</button>
              <button class="home-link-btn" id="btn-header-journey">Modo Minha Jornada</button>
            </div>
          </header>

          <section class="welcome-hero hero-split">
            <div class="hero-copy">
              <h1>Cinco em quadra.<br />Nenhuma falta sobrando.</h1>
              <p>
                Assuma a prancheta dos clubes da LNF e LNF Silver ou crie seu atleta na várzea até a Seleção Brasileira.
                <span class="hero-inline-tag">${ic("futsal-ball")} Futsal Brasileiro 2026</span>
              </p>
              <div class="hero-cta-row">
                <a class="btn btn-primary hero-cta-btn" id="btn-hero-mobile" href="assets/downloads/QuintaFalta-Mobile.apk" download="QuintaFalta-Mobile.apk" data-apk-ready="true" style="text-decoration:none;display:inline-flex;align-items:center;gap:8px">${ic("download")} Versão Mobile</a>
                <a class="btn btn-amber hero-cta-btn" id="btn-hero-pc" href="assets/downloads/QuintaFalta-Setup-1.0.0.exe" download="QuintaFalta-Setup-1.0.0.exe" style="text-decoration:none;display:inline-flex;align-items:center;gap:8px">${ic("download")} Versão de PC (Windows)</a>
              </div>
            </div>
            <div class="hero-visual-3d">
              <img class="hero-card-3d" src="assets/hero-falcao-3d.jpg" alt="Quinta Falta 3D" />
            </div>
          </section>

          <div class="web-scroll-cue">↓ Role para baixo e conheça tudo sobre o Quinta Falta</div>
        </div>

        <section class="web-about-section">
          <div class="card">
            <div class="card-header" style="margin-bottom:12px">
              <div>
                <span class="pos-badge pos-ALA" style="margin-bottom:6px;display:inline-block">SOBRE O JOGO</span>
                <h2 class="card-title" style="font-size:1.35rem">${ic("trophy", "qf-gold")} O Simulador Definitivo de Futsal Brasileiro</h2>
                <p class="muted" style="margin-top:4px">Jogue direto no navegador, baixe no Windows PC ou leve no bolso com o aplicativo Android.</p>
              </div>
              <button class="btn btn-amber" id="btn-footer-play">${ic("futsal-ball")} JOGAR NO NAVEGADOR</button>
            </div>

            <div class="web-features-grid">
              <div class="web-feature-card">
                <div class="mobile-info-ic">${ic("users", "qf-green")}</div>
                <h3>Modo Manager Completo</h3>
                <p class="muted">Comande clubes reais da LNF, LNF Silver, Brasileiro, Taça Brasil, Copa LNF e Desafio dos Estados. Ajuste formações (3-1, 2-2, 4-0), estilo de jogo, marcação, intensidade, goleiro-linha e substituições volantes ao vivo.</p>
              </div>

              <div class="web-feature-card">
                <div class="mobile-info-ic">${ic("sparkle", "qf-gold")}</div>
                <h3>Modo Minha Jornada</h3>
                <p class="muted">Crie seu próprio atleta do zero, faça treinos pré-jogo, encare decisões criativas com leitura defensiva, minigames de finalização/drible/passe/defesa, evolua atributos e chegue à Seleção Brasileira.</p>
              </div>

              <div class="web-feature-card">
                <div class="mobile-info-ic">${ic("stadium", "qf-blue")}</div>
                <h3>Transmissão Tática 2D</h3>
                <p class="muted">Acompanhe cada lance em uma quadra 2D estilo transmissão esportiva com placar integrado, câmera acompanhando a bola, linhas de passe, comemorações de gol e narração visual em tempo real.</p>
              </div>

              <div class="web-feature-card">
                <div class="mobile-info-ic">${ic("transfer", "qf-amber")}</div>
                <h3>Mercado de Propostas Realista</h3>
                <p class="muted">Envie propostas oficiais por atletas rivais, negocie contrapropostas, lide com recusas de estrelas de clubes rivais e receba bônus anual de patrocínios para todos os clubes.</p>
              </div>

              <div class="web-feature-card">
                <div class="mobile-info-ic">${ic("chart-up", "qf-green")}</div>
                <h3>Análise Pós-Jogo &amp; Notas</h3>
                <p class="muted">Avaliações individuais reais por posição (Goleiro, Fixo, Ala e Pivô), decisões contextuais do treinador durante a partida e relatório tático explicando o resultado.</p>
              </div>

              <div class="web-feature-card">
                <div class="mobile-info-ic">${ic("bolt", "qf-amber")}</div>
                <h3>Web, PC Windows &amp; Android APK</h3>
                <p class="muted">Jogue grátis online agora mesmo ou instale a versão nativa no PC ou celular com suporte offline e salvamento local de até 3 carreiras + Minha Jornada.</p>
              </div>
            </div>
          </div>
        </section>
      </div>
      `;
    }

    // 3. Página dedicada do Modo Manager (ou tela Desktop Tauri)
    const topSectionHtml =
      startView === "manager_setup"
        ? `
        <header class="home-header" style="margin-bottom:12px">
          <button class="btn btn-sm" id="btn-start-back-home">← Voltar ao Início</button>
          <span class="home-wordmark" style="font-size:1rem">${ic("futsal-ball")} Modo Manager — Escolha sua Carreira</span>
          <button class="btn btn-sm btn-amber" id="btn-header-journey">${ic("sparkle")} Ir p/ Minha Jornada</button>
        </header>
      `
        : `
        <header class="home-header">
          <div class="home-brand">
            <img class="home-logo-thumb" src="assets/logo-quinta-falta.png" alt="Quinta Falta" />
            <span class="home-wordmark">Quinta Falta</span>
          </div>
          <button class="home-update-pill" id="btn-header-play">
            <span class="home-pulse-dot"></span> JOGAR AQUI!
          </button>
          <div class="home-nav-links">
            <button class="home-link-btn" id="btn-header-manager">Modo Manager</button>
            <button class="home-link-btn" id="btn-header-journey">Modo Minha Jornada</button>
          </div>
        </header>

        <section class="welcome-hero hero-split">
          <div class="hero-copy">
            <h1>Cinco em quadra.<br />Nenhuma falta sobrando.</h1>
            <p>
              Assuma a prancheta dos clubes da LNF e LNF Silver ou crie seu atleta na várzea até a Seleção Brasileira.
              <span class="hero-inline-tag">${ic("futsal-ball")} Futsal Brasileiro 2026</span>
            </p>
            <div class="hero-cta-row">
              <button class="btn btn-primary hero-cta-btn" id="btn-hero-manager">${ic("futsal-ball")} Modo Manager</button>
              <button class="btn btn-amber hero-cta-btn" id="btn-hero-journey">${savedJourney ? `${ic("sparkle")} Continuar Jornada (${esc(savedJourney.athlete.nickname)})` : `${ic("sparkle")} Jogar Minha Jornada`}</button>
            </div>
          </div>
          <div class="hero-visual-3d">
            <img class="hero-card-3d" src="assets/hero-falcao-3d.jpg" alt="Quinta Falta 3D" />
          </div>
        </section>
      `;

    return `
      <div class="welcome-screen">
        ${topSectionHtml}

        <div class="card" id="manager-careers-section">
          <div class="card-header">
            <div>
              <h2 class="card-title">Suas Carreiras (Até 3 Slots)</h2>
              <p class="muted">Continue uma carreira salva ou escolha um slot livre para iniciar uma nova.</p>
            </div>
          </div>

          <div class="comp-grid">
            ${slots
              .map((s) =>
                s.empty
                  ? `
                <div class="comp-card ${targetSlot === s.slot ? "selected" : ""}" data-pick-slot="${s.slot}">
                  <span class="comp-tag" style="background:rgba(148,163,184,0.18);color:var(--text-muted)">Slot ${s.slot} · Vazio</span>
                  <h3>Carreira Livre</h3>
                  <p class="muted" style="margin-bottom:10px">Nenhum save neste slot. Clique para selecionar e iniciar uma nova carreira abaixo.</p>
                  <span class="pos-badge ${targetSlot === s.slot ? "pos-ALA" : "pos-FIXO"}">${targetSlot === s.slot ? "Selecionado p/ Nova Carreira" : "Usar este Slot"}</span>
                </div>`
                  : `
                <div class="comp-card ${targetSlot === s.slot ? "selected" : ""}" data-pick-slot="${s.slot}">
                  <span class="comp-tag">Slot ${s.slot} · ${esc(s.progress)}</span>
                  <div class="club-inline" style="margin:6px 0 8px">
                    ${renderClubLogo({ logo: s.clubLogo, name: s.clubName }, 32)}
                    <div>
                      <strong style="font-size:1rem">${esc(s.clubName)}</strong>
                      <div class="muted" style="font-size:0.78rem">${esc(s.leagueName)} · ${window.FM.Engine.formatDateBR(s.currentDate)}</div>
                    </div>
                  </div>
                  <div class="btn-group">
                    <button class="btn btn-sm btn-primary" data-load-slot="${s.slot}">Continuar</button>
                    <button class="btn btn-sm btn-red" data-delete-slot="${s.slot}">Apagar</button>
                  </div>
                </div>`
              )
              .join("")}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">1. Escolha a Competição</h2>
              <p class="muted">Selecione o formato de torneio para iniciar uma nova carreira.</p>
            </div>
          </div>

          <div class="comp-grid">
            <div class="comp-card ${comp === "lnf2026" ? "selected" : ""}" data-select-comp="lnf2026">
              <span class="comp-tag">Elite · 16 Clubes</span>
              <h3>LNF 2026 (Liga Nacional)</h3>
              <p class="muted">Todos contra todos em 15 rodadas com elencos e escudos reais + Mata-Mata (Quartas, Semi e Final).</p>
            </div>

            <div class="comp-card ${comp === "silver2026" ? "selected" : ""}" data-select-comp="silver2026">
              <span class="comp-tag" style="background:rgba(203,213,225,0.2);color:var(--silver)">Divisão de Acesso · 16 Clubes</span>
              <h3>LNF Silver 2026</h3>
              <p class="muted">A 2ª divisão oficial da LNF com Vasco, São Caetano, ACEL, América-RN, Sport, Blumenau e mais 10 clubes reais!</p>
            </div>

            <div class="comp-card ${comp === "brasileiro2026" ? "selected" : ""}" data-select-comp="brasileiro2026">
              <span class="comp-tag" style="background:rgba(34,197,94,0.2);color:var(--accent)">CBFS · 10 Clubes</span>
              <h3>Campeonato Brasileiro 2026</h3>
              <p class="muted">Competição oficial da CBFS com 10 clubes e 247 jogadores reais (Atlético Piauiense, Traipu, Chapecoense, Criciúma, América-MG e mais) + Mata-Mata.</p>
            </div>

            <div class="comp-card ${comp === "tacabrasil2026" ? "selected" : ""}" data-select-comp="tacabrasil2026">
              <span class="comp-tag" style="background:rgba(168,85,247,0.22);color:#c084fc">53ª Edição · 10 Clubes</span>
              <h3>Taça Brasil Adulto 2026</h3>
              <p class="muted">Divisão Especial da CBFS com ACBF, Joinville, Pato, Minas, Atlético Piauiense, Traipu, São João do Jaguaribe, IAPE, Russas e ESMAC!</p>
            </div>

            <div class="comp-card ${comp === "copa" ? "selected" : ""}" data-select-comp="copa">
              <span class="comp-tag" style="background:rgba(245,158,11,0.2);color:var(--gold)">Regional · 16 Clubes</span>
              <h3>Copa Quinta Falta</h3>
              <p class="muted">Mata-mata nacional com 4 clubes de cada região (Sul, Sudeste, Nordeste e Norte/Centro-Oeste)! Oitavas até a Final com pênaltis.</p>
            </div>

            <div class="comp-card ${comp === "estados" ? "selected" : ""}" data-select-comp="estados">
              <span class="comp-tag" style="background:rgba(56,189,248,0.22);color:var(--blue)">Seleções · 16 Estados</span>
              <h3>Desafio dos Estados</h3>
              <p class="muted">Os 10 melhores jogadores de cada estado reunidos sob o escudo oficial de sua Federação! Mata-mata das Oitavas até a Final.</p>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">2. Escolha seu Clube</h2>
              <p class="muted">Clique no clube que você deseja comandar e inicie a temporada.</p>
            </div>
            <button class="btn btn-primary" data-start-new-career="1" style="padding:11px 22px;font-size:0.96rem">
              ${targetSlotObj && !targetSlotObj.empty ? `Sobrescrever Slot ${targetSlot} e Iniciar` : `Iniciar Nova Carreira no Slot ${targetSlot}`}
            </button>
          </div>

          <div class="club-grid">
            ${previewTeams
              .map(
                (t) => `
              <div class="club-card ${t.id === chosenClubId ? "selected" : ""}" data-select-club="${t.id}">
                ${renderClubLogo(t, 32)}
                <div>
                  <div class="club-card-name">${esc(t.name)}</div>
                  <div class="muted" style="font-size:0.74rem">${esc(t.city || t.short)}</div>
                </div>
              </div>`
              )
              .join("")}
          </div>

          <div class="mobile-only" style="margin-top:14px">
            <button class="btn btn-primary" data-start-new-career="1" style="width:100%;padding:12px 18px;font-size:0.95rem">
              ${targetSlotObj && !targetSlotObj.empty ? `Sobrescrever Slot ${targetSlot} e Iniciar` : `Iniciar Nova Carreira no Slot ${targetSlot}`}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function renderCalendarTab(app) {
    const MONTHS = [
      "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
      "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
    ];
    const currentDate = app.state.currentDate || "2026-03-01";
    const [curY, curM] = currentDate.split("-").map(Number);
    const viewY = app.calendarYear || curY;
    const viewM = app.calendarMonth || curM; // 1..12

    // Mapa de datas -> evento do clube do usuário
    const eventsByDate = {};
    (app.state.schedule || []).forEach((r) => {
      if (!r.date) return;
      const fx = r.matches.find((m) => m.homeId === app.state.userTeamId || m.awayId === app.state.userTeamId);
      if (fx) {
        const isHome = fx.homeId === app.state.userTeamId;
        const opp = app.getTeamById(isHome ? fx.awayId : fx.homeId);
        eventsByDate[r.date] = {
          kind: "league",
          label: `Rodada ${r.round}`,
          isHome,
          opp,
          played: Boolean(r.played),
          homeScore: fx.homeScore,
          awayScore: fx.awayScore
        };
      }
    });

    if (app.state.preseason) {
      const allPreStages = [
        ...(Array.isArray(app.state.preseason.historyStages) ? app.state.preseason.historyStages : []),
        ...(!app.state.preseason.championId
          ? [{ stage: app.state.preseason.stage, date: app.state.preseason.date, matches: app.state.preseason.matches }]
          : [])
      ];
      allPreStages.forEach((st) => {
        if (!st.date) return;
        const fx = (st.matches || []).find(
          (m) => m.homeId === app.state.userTeamId || m.awayId === app.state.userTeamId
        );
        if (fx) {
          const isHome = fx.homeId === app.state.userTeamId;
          const opp = app.getTeamById(isHome ? fx.awayId : fx.homeId);
          eventsByDate[st.date] = {
            kind: "preseason",
            label: `Pré-Temp. (${st.stage.split(" ")[0]})`,
            icon: "bolt",
            isHome,
            opp,
            played: Boolean(fx.played),
            homeScore: fx.homeScore,
            awayScore: fx.awayScore
          };
        }
      });
    }

    if (app.state.copaLnf) {
      const allCopaStages = [
        ...(Array.isArray(app.state.copaLnf.historyStages) ? app.state.copaLnf.historyStages : []),
        ...(!app.state.copaLnf.championId
          ? [{ stage: app.state.copaLnf.stage, date: app.state.copaLnf.date, matches: app.state.copaLnf.matches }]
          : [])
      ];
      allCopaStages.forEach((st) => {
        if (!st.date) return;
        const fx = (st.matches || []).find(
          (m) => m.homeId === app.state.userTeamId || m.awayId === app.state.userTeamId
        );
        if (fx) {
          const isHome = fx.homeId === app.state.userTeamId;
          const opp = app.getTeamById(isHome ? fx.awayId : fx.homeId);
          eventsByDate[st.date] = {
            kind: "copaLnf",
            label: `Copa LNF (${st.stage.split(" ")[0]})`,
            icon: "trophy",
            isHome,
            opp,
            played: Boolean(fx.played),
            homeScore: fx.homeScore,
            awayScore: fx.awayScore
          };
        }
      });
    }

    if (app.state.playoffs && app.state.playoffs.date && !app.state.playoffs.championId) {
      const fx = app.state.playoffs.matches.find(
        (m) => m.homeId === app.state.userTeamId || m.awayId === app.state.userTeamId
      );
      if (fx) {
        const isHome = fx.homeId === app.state.userTeamId;
        const opp = app.getTeamById(isHome ? fx.awayId : fx.homeId);
        eventsByDate[app.state.playoffs.date] = {
          kind: "playoff",
          label: app.state.playoffs.stage,
          isHome,
          opp,
          played: Boolean(fx.played),
          homeScore: fx.homeScore,
          awayScore: fx.awayScore
        };
      }
    }

    const firstWeekday = new Date(Date.UTC(viewY, viewM - 1, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewY, viewM, 0)).getUTCDate();
    const selectedDate = app.selectedCalendarDate || currentDate;

    const cells = [];
    for (let i = 0; i < firstWeekday; i++) {
      cells.push(`<div class="cal-day empty"></div>`);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${viewY}-${String(viewM).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const ev = eventsByDate[dateStr];
      const isToday = dateStr === currentDate;
      const isPast = dateStr < currentDate;
      const isSelected = dateStr === selectedDate;
      const classes = [
        "cal-day",
        isPast ? "past" : "",
        isToday ? "today" : "",
        ev ? "match-day" : "",
        isSelected ? "selected-day" : ""
      ].filter(Boolean).join(" ");

      let inner = "";
      if (ev && ev.opp) {
        let resTag = "";
        if (ev.played && typeof ev.homeScore === "number") {
          const myG = ev.isHome ? ev.homeScore : ev.awayScore;
          const opG = ev.isHome ? ev.awayScore : ev.homeScore;
          const letter = myG > opG ? "V" : myG === opG ? "E" : "D";
          const cls = myG > opG ? "W" : myG === opG ? "D" : "L";
          resTag = `<span class="cal-result-tag cal-result-${cls}">${letter} ${myG}x${opG}</span>`;
        }
        inner = `
          <div class="cal-match-chip" title="${esc(ev.label)} vs ${esc(ev.opp.name)}">
            ${renderClubLogo(ev.opp, 18)}
            <span>${ev.isHome ? "C" : "F"} ${esc(ev.opp.short)}</span>
          </div>
          ${resTag || `<span class="muted" style="font-size:0.65rem">${ev.icon ? ic(ev.icon) + " " : ""}${esc(ev.label)}</span>`}
        `;
      }

      const isDeadline = viewM === 3 && d === 31;
      const trDay = (app.state.trainingDays || {})[dateStr];
      const trainingChip = trDay
        ? `<span class="pos-badge pos-FIXO" style="font-size:0.6rem;padding:1px 5px;opacity:${trDay.done ? "0.55" : "1"}">${trDay.done ? `TREINO ${ic("check", "qf-green")}` : "TREINO"}</span>`
        : "";
      cells.push(`
        <div class="${classes}" data-cal-date="${dateStr}">
          <div class="cal-day-num">
            <span>${d}</span>
            ${isToday ? `<span style="font-size:0.62rem;color:var(--blue)">HOJE</span>` : isDeadline ? `<span style="font-size:0.58rem;color:var(--red)">JANELA</span>` : ""}
          </div>
          <div>${inner || trainingChip || (isDeadline ? `<span style="font-size:0.62rem;color:#fca5a5;font-weight:700">Fech. Janela</span>` : "")}</div>
        </div>
      `);
    }

    const nextMatchDate = app.getNextMatchDate();
    const isMatchToday = nextMatchDate && nextMatchDate === currentDate;
    const todayTraining = (app.state.trainingDays || {})[currentDate];
    const hasPendingTrainingToday = Boolean(todayTraining && !todayTraining.done);
    const selEvent = eventsByDate[selectedDate];
    const selTraining = (app.state.trainingDays || {})[selectedDate];

    return `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Calendário — ${MONTHS[viewM - 1]} ${viewY}</h2>
              <p class="muted">Hoje: <strong>${window.FM.Engine.formatDateBR(currentDate)}</strong> · Clique em qualquer data futura para simular até lá.</p>
            </div>
            <div class="btn-group">
              <button class="btn btn-sm" id="btn-cal-prev">◀ Mês</button>
              <button class="btn btn-sm" id="btn-cal-today">Hoje</button>
              <button class="btn btn-sm" id="btn-cal-next">Mês ▶</button>
            </div>
          </div>

          <div class="cal-weekdays">
            <div class="cal-weekday">Dom</div>
            <div class="cal-weekday">Seg</div>
            <div class="cal-weekday">Ter</div>
            <div class="cal-weekday">Qua</div>
            <div class="cal-weekday">Qui</div>
            <div class="cal-weekday">Sex</div>
            <div class="cal-weekday">Sáb</div>
          </div>

          <div class="cal-grid">
            ${cells.join("")}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Avançar Temporada</h2>
          </div>

          <div class="btn-group" style="margin-bottom:16px">
            ${
              hasPendingTrainingToday
                ? `<button class="btn btn-amber" id="btn-run-training-today" style="width:100%">Realizar Treino de Hoje</button>`
                : ""
            }
            ${
              isMatchToday
                ? `<button class="btn btn-primary" id="btn-cal-play-today" style="width:100%">Dia de Jogo! Ir para a Partida</button>`
                : `
                  <button class="btn btn-blue" id="btn-advance-day" style="flex:1">Avançar +1 Dia</button>
                  <button class="btn btn-primary" id="btn-advance-next-match" style="flex:1" ${nextMatchDate ? "" : "disabled"}>
                    Ir até Próximo Jogo
                  </button>
                `
            }
          </div>

          <div class="card" style="background:rgba(7,11,20,0.65);padding:14px;margin-bottom:14px">
            <h3 style="font-size:0.9rem;color:var(--gold);margin-bottom:6px">Data Selecionada: ${window.FM.Engine.formatDateBR(selectedDate)}</h3>
            ${
              selEvent && selEvent.opp
                ? `
                <div class="club-inline" style="margin-bottom:8px">
                  ${renderClubLogo(selEvent.opp, 30)}
                  <div>
                    <strong>${esc(selEvent.label)} — ${selEvent.isHome ? "Em Casa" : "Fora"} vs ${esc(selEvent.opp.name)}</strong>
                    <div class="muted">${selEvent.played ? `Placar final: ${selEvent.homeScore} x ${selEvent.awayScore}` : "Partida agendada"}</div>
                  </div>
                </div>`
                : selTraining
                ? `<p class="muted" style="margin-bottom:8px"><strong>Dia de Treino</strong> (${selTraining.done ? `Concluído ${ic("check", "qf-green")}` : "Agendado"}) — jovens abaixo de 30 anos evoluem atributos.</p>`
                : `<p class="muted" style="margin-bottom:8px">Dia livre para descanso e mercado de transferências.</p>`
            }
            ${
              selectedDate > currentDate
                ? `<button class="btn btn-amber" id="btn-sim-until-date" data-target-date="${selectedDate}" style="width:100%">
                    Simular até ${window.FM.Engine.formatDateBR(selectedDate)} (estilo FIFA)
                  </button>`
                : ""
            }
          </div>

          <h3 style="font-size:0.88rem;margin-bottom:8px">Próximos Jogos Agendados</h3>
          <div class="sub-list">
            ${(app.state.schedule || [])
              .filter((r) => !r.played)
              .slice(0, 5)
              .map((r) => {
                const fx = r.matches.find((m) => m.homeId === app.state.userTeamId || m.awayId === app.state.userTeamId);
                if (!fx) return "";
                const isHome = fx.homeId === app.state.userTeamId;
                const opp = app.getTeamById(isHome ? fx.awayId : fx.homeId);
                return `
                  <div class="sub-row">
                    <span class="muted">${window.FM.Engine.formatDateBR(r.date)}</span>
                    <span class="club-inline">${renderClubLogo(opp, 20)} <strong>${isHome ? "CASA" : "FORA"} vs ${esc(opp.short)}</strong></span>
                    <span class="pos-badge pos-FIXO">R${r.round}</span>
                  </div>`;
              })
              .join("") || `<p class="muted">Fase de pontos corridos concluída.</p>`}
          </div>
        </div>
      </div>
    `;
  }

  function renderNewsTab(app) {
    const { formatMoney } = window.FM.Data;
    const offers = app.state.offers || [];
    const outgoingOffers = app.state.outgoingOffers || [];
    const jobOffers = app.state.jobOffers || [];
    const newsList = app.state.news || [];
    const userTeam = app.getUserTeam();
    const userBudget = userTeam ? userTeam.budget || 0 : 0;
    const windowOpen = app.isTransferWindowOpen();

    const catColor = {
      MERCADO: "pos-ALA",
      PROPOSTA: "pos-PIVO",
      CARREIRA: "pos-GK",
      JANELA: "pos-PIVO",
      DESTAQUE: "pos-GK",
      LIGA: "pos-FIXO",
      BASTIDORES: "pos-FIXO"
    };

    return `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Propostas &amp; Convites</h2>
              <p class="muted">Ofertas de clubes rivais pelos seus atletas e convites de trabalho no fim da temporada.</p>
            </div>
          </div>

          ${
            jobOffers.length > 0
              ? `
            <h3 style="font-size:0.9rem;color:var(--gold);margin-bottom:8px">Convites para Mudar de Clube (${jobOffers.length})</h3>
            <div class="sub-list" style="margin-bottom:16px">
              ${jobOffers
                .map(
                  (j) => `
                <div class="sub-row" style="flex-direction:column;align-items:stretch;gap:8px;border-color:rgba(250,204,21,0.45)">
                  <div class="club-inline">
                    ${renderClubLogo({ logo: j.logo, name: j.clubName }, 32)}
                    <div>
                      <strong>${esc(j.clubName)}</strong> ${j.city ? `<span class="muted">· ${esc(j.city)}</span>` : ""}
                      <div class="muted">Caixa do clube: <strong>${formatMoney(j.budget)}</strong></div>
                    </div>
                  </div>
                  <p class="muted" style="font-size:0.82rem">${esc(j.message)}</p>
                  <div class="btn-group">
                    <button class="btn btn-sm btn-primary" data-accept-job="${j.id}">Assumir ${esc(j.clubName)}</button>
                    <button class="btn btn-sm btn-red" data-reject-job="${j.id}">Recusar</button>
                  </div>
                </div>`
                )
                .join("")}
            </div>`
              : ""
          }

          <h3 style="font-size:0.9rem;color:var(--blue);margin-bottom:8px">Propostas por Jogadores Seus (${offers.length})</h3>
          ${
            app.state.isNationalMode
              ? `<p class="muted" style="margin-bottom:10px">Modo Seleções: negociações e propostas ficam desativadas. Foque no título do Desafio dos Estados!</p>`
              : offers.length === 0
              ? `<p class="muted" style="margin-bottom:10px">Nenhuma proposta pendente no momento. Avance os dias durante a janela de transferências (Março) para receber ofertas.</p>`
              : `
            <div class="sub-list">
              ${offers
                .map(
                  (o) => `
                <div class="sub-row" style="flex-direction:column;align-items:stretch;gap:8px;border-color:rgba(56,189,248,0.45)">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                    <span class="club-inline">
                      ${renderClubLogo({ logo: o.buyerLogo, name: o.buyerName }, 26)}
                      <strong>${esc(o.buyerName)}</strong> quer <strong>${esc(o.playerName)}</strong>
                    </span>
                    <span class="pos-badge pos-${o.playerPos}">${o.playerPos} · OVR ${o.playerOvr}</span>
                  </div>
                  <div style="font-size:0.92rem">Oferta oficial: <strong style="color:var(--accent)">${formatMoney(o.amount)}</strong></div>
                  <div class="btn-group">
                    <button class="btn btn-sm btn-primary" data-accept-offer="${o.id}">Aceitar e Vender</button>
                    <button class="btn btn-sm btn-red" data-reject-offer="${o.id}">Recusar</button>
                  </div>
                </div>`
                )
                .join("")}
            </div>`
          }

          ${
            !app.state.isNationalMode
              ? `
            <h3 style="font-size:0.9rem;color:var(--accent);margin:16px 0 8px">Propostas Enviadas por Você (${outgoingOffers.length})</h3>
            ${
              outgoingOffers.length === 0
                ? `<p class="muted" style="margin-bottom:10px">Você ainda não enviou propostas. Vá na aba Transferências e clique em <strong>Propor</strong> em qualquer atleta.</p>`
                : renderOutgoingOffersList(outgoingOffers, userBudget, windowOpen)
            }`
              : ""
          }
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Notícias do Mundo do Futsal</h2>
              <p class="muted">Atualizadas diariamente conforme a temporada avança.</p>
            </div>
          </div>

          <div class="sub-list" style="max-height:540px;overflow-y:auto">
            ${
              newsList.length === 0
                ? `<p class="muted">Nenhuma notícia ainda. Avance os dias no Calendário para acompanhar a temporada!</p>`
                : newsList
                    .map(
                      (n) => `
                <div class="sub-row" style="flex-direction:column;align-items:flex-start;gap:4px">
                  <div style="display:flex;align-items:center;justify-content:space-between;width:100%;gap:8px">
                    <span class="pos-badge ${catColor[n.category] || "pos-FIXO"}">${esc(n.category)}</span>
                    <span class="muted" style="font-size:0.74rem">${window.FM.Engine.formatDateBR(n.date)}</span>
                  </div>
                  <strong style="font-size:0.92rem">${esc(n.title)}</strong>
                  <p class="muted" style="font-size:0.82rem">${esc(n.body)}</p>
                </div>`
                    )
                    .join("")
            }
          </div>
        </div>
      </div>
    `;
  }

  window.FM.UI = {
    showToast,
    showEventScreen,
    renderStartScreen,
    renderHomeDashboardTab,
    renderCalendarTab,
    renderNewsTab,
    renderSquadTab,
    renderMatchTab,
    renderStandingsTab,
    renderMarketTab,
    renderEditorTab
  };
})();
