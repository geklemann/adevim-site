// © 2026 GK Soluções Empresariais LTDA (CNPJ 60.180.675/0001-91) · Todos os direitos reservados. Veja LICENSE e AUTORIA.md.
// As páginas de decisão do site (leva 7 da evolução, 27/12/2026): /descobrir/ (o Adevim certo, o plano que cabe e quanto
// precisa render), /disponibilidade/, /novidades/ e o /ecossistema/. As contas são funções puras, testadas em
// testes/site_decidir.test.mjs; os preços e os limites vêm do gerador (site/ferramentas.mjs), nunca escritos aqui.

const cabe = (planos, chave, n) => planos.find((p) => p[chave] === null || p[chave] >= n) || null;

/**
 * O histórico medido de um sistema: um item por dia, do mais antigo ao de hoje. Dia sem linha (ou sem teste) é "nada":
 * sem medição, nunca "no ar". linhas: [{ dia, testes, respondeu }]; hoje: 'AAAA-MM-DD'.
 */
export function historicoDispo(linhas, hoje, dias = 90) {
  const por = new Map(linhas.map((l) => [l.dia, l])), t0 = Date.parse(`${hoje}T12:00:00Z`);
  const barras = Array.from({ length: dias }, (_, i) => {
    const dia = new Date(t0 - (dias - 1 - i) * 864e5).toISOString().slice(0, 10), l = por.get(dia), testes = l?.testes || 0, respondeu = l?.respondeu || 0;
    return { dia, testes, respondeu, estado: !testes ? 'nada' : respondeu === testes ? 'ok' : 'parte' };
  });
  const medidos = barras.filter((b) => b.testes);
  return { barras, medidos: medidos.length, comFalha: medidos.filter((b) => b.estado === 'parte').length, testes: medidos.reduce((s, b) => s + b.testes, 0), respondeu: medidos.reduce((s, b) => s + b.respondeu, 0) };
}

/** Todos os sistemas somados, do primeiro dia medido até hoje (no máximo 60 dias), para o início do site; sem medição, null. */
export function somaDispo(linhas, hoje) {
  const por = new Map();
  for (const l of linhas.filter((x) => x.testes)) {
    const x = por.get(l.dia) || { dia: l.dia, testes: 0, respondeu: 0 };
    x.testes += l.testes; x.respondeu += l.respondeu; por.set(l.dia, x);
  }
  const h = historicoDispo([...por.values()], hoje, 60);
  if (!h.medidos) return null;
  const barras = h.barras.slice(h.barras.findIndex((b) => b.testes));
  return { ...h, barras, desde: barras[0].dia };
}

/**
 * r: { perfil: 'empresa'|'escritorio'|'mei', regime: 'simples'|'outro', industria, online, pedidos, pessoas, usuarios,
 *      empresas, documentos, quer: ['gestao','notas','normas','pessoas','seguranca','economia','folha','servicos','nfse'] }
 * c: o catálogo { produto: { nome, planos: [{ id, nome, m, ate }] } , adicionais }
 * Devolve [{ id, nome, plano, m, porque, adicional, planos, indice, sob }].
 */
export function recomendar(r, c) {
  const quer = new Set(r.quer || []), out = [];
  const n = (k) => Math.max(0, Number(r[k]) || 0);
  const por = (id, plano, porque, extra = {}) => {
    const planos = extra.planos || c[id].planos;
    out.push({ id, nome: extra.nome || c[id].nome, plano: plano?.nome || 'Sob medida', planoId: plano?.id || null, m: plano ? plano.m : null, porque, adicional: false, planos, indice: planos.indexOf(plano), ...extra });
  };
  if (r.perfil === 'mei') {
    const comp = quer.has('nfse');
    por('mei', c.mei.planos[comp ? 1 : 0], comp ? 'Você emite nota de serviço ou quer o cliente marcando o horário sozinho.' : 'Agenda, recibo, caixa e o DAS do mês no celular.');
    return out;
  }
  const esc = r.perfil === 'escritorio';
  if (esc && quer.has('gestao')) { const e = n('empresas') || 1; por('escritorio', cabe(c.escritorio.planos, 'ate', e), `Sua carteira tem ${e} ${e === 1 ? 'empresa' : 'empresas'}.`); }
  if (!esc && quer.has('gestao')) {
    const u = n('usuarios') || 1, plano = cabe(c.erp.planos, 'ate', u);
    por('erp', plano, `${u === 1 ? '1 pessoa' : `${u} pessoas`} no sistema, com todos os módulos${r.industria ? ', inclusive a produção, o MRP e a qualidade' : ''}.`);
  }
  if (!esc && r.online) {
    const p = n('pedidos') || 1; let plano = cabe(c.ecommerce.planos, 'ate', p);
    por('ecommerce', plano, plano ? `São ${p.toLocaleString('pt-BR')} pedidos por mês nas lojas.` : `São ${p.toLocaleString('pt-BR')} pedidos por mês, acima do maior plano.`);
  }
  // Para quem já leva o ERP ou o Escritório, o adicional com desconto vale quando existe e quando é menor.
  const base = out.find((x) => (x.id === 'erp' || x.id === 'escritorio') && x.planoId);
  const comBase = (id, plano, porque, planos) => {
    const a = c.adicionais[id], v = !base || !a ? null : esc ? (typeof a.escritorio === 'number' ? a.escritorio : a.escritorio?.[base.planoId]) : id === 'reforma' && n('documentos') > c.adicionais.docsReforma ? null : a.erp;
    if (v && (!plano || v < plano.m)) por(id, { id: 'adicional', nome: `Adicional do ${base.nome}`, m: v }, porque, { adicional: true, planos: [], indice: -1 });
    else por(id, plano, porque, { planos });
  };
  const grupo = (id) => c[id].planos.filter((p) => p.grupo === (esc ? 'escritorio' : 'empresa'));
  if (quer.has('notas')) { const g = grupo('reforma'), v = (esc ? n('empresas') : n('documentos')) || 1; comBase('reforma', cabe(g, 'ate', v), esc ? 'As notas de toda a carteira, conferidas ao entrar.' : `São ${v.toLocaleString('pt-BR')} notas por mês para conferir.`, g); }
  if (quer.has('normas')) { const u = n('usuarios') || 1, g = c.normas.planos; comBase('normas', cabe(g, 'ate', u), `${u === 1 ? '1 pessoa vai' : `${u} pessoas vão`} consultar as normas.`, g); }
  for (const [id, txt] of [['pessoas', 'avaliar e desenvolver'], ['seguranca', 'manter com exame, EPI e treinamento em dia']]) {
    if (!quer.has(id)) continue;
    const g = grupo(id), v = (esc ? n('empresas') : n('pessoas')) || 1;
    comBase(id, cabe(g, 'ate', v), esc ? `Para ${v} ${v === 1 ? 'empresa' : 'empresas'} da carteira.` : `${v} ${v === 1 ? 'pessoa' : 'pessoas'} para ${txt}.`, g);
  }
  const time = n('usuarios') || 1;
  for (const [id, txt] of [['operacoes', 'Máquina parada, processos e rotinas no celular'], ['atende', 'Uma fila só para todas as conversas'], ['contratos', 'O aviso antes do prazo e o reajuste calculado'], ['editor', 'A foto na regra de cada loja'], ['licitacoes', 'O edital que combina e o menor preço'], ['rural', 'O resultado de cada talhão e o livro-caixa'], ['condominio', 'As taxas, a manutenção e a assembleia']]) if (!esc && quer.has(id)) por(id, cabe(c[id].planos, 'ate', time), `${txt}, para ${time === 1 ? '1 pessoa' : `${time} pessoas`}.`, { planos: c[id].planos });
  if (quer.has('economia')) { const g = c.economia.planos; por('economia', g[esc ? 2 : 1], esc ? 'O CFO de até 5 empresas da carteira.' : 'Juros, inflação e câmbio nos números da sua empresa.', { planos: g }); }
  return out;
}

/** O total por mês; `sob` diz se algum item ficou sob medida (fora da soma). */
export const total = (lista) => ({ m: Math.round(lista.reduce((s, x) => s + (x.m || 0), 0) * 100) / 100, sob: lista.some((x) => x.m === null) });

/**
 * Quanto precisa render: `horasPagam` é quantas horas por mês o Adevim precisa poupar para se pagar (preço ÷ valor da
 * hora). A economia usa só o que a pessoa informou: horas do trabalho × a parte que ela espera poupar × o valor da hora.
 */
export function retorno({ custo, horas, valorHora, parte }) {
  const v = Number(valorHora) || 0, h = Math.max(0, Number(horas) || 0), p = Math.min(1, Math.max(0, Number(parte) || 0));
  if (!(v > 0) || !(custo > 0)) return null;
  const poupadas = h * p, economia = poupadas * v;
  return { horasPagam: custo / v, poupadas, economia, saldo: economia - custo, parteMinima: h > 0 ? custo / v / h : null };
}

// ── A tela ──
if (typeof document !== 'undefined') {
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const brl = (n) => Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
  const num = (n) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  const f = $('[data-decidir]');
  if (f) {
    const cat = JSON.parse($('#catalogo-decidir').textContent), alvo = $('[data-decidir-res]'), B = f.dataset.base;
    const ler = () => {
      const d = new FormData(f), o = Object.fromEntries(d);
      return { ...o, industria: d.has('industria'), online: d.has('online'), quer: d.getAll('quer') };
    };
    const vizinhos = (x) => {
      if (x.indice < 0) return '';
      const l = [], de = x.planos[x.indice - 1], para = x.planos[x.indice + 1], atual = x.planos[x.indice];
      if (de) l.push(`<li><b>${esc(de.nome)}</b> · ${brl(de.m)}: ${esc(de.obs)}</li>`);
      l.push(`<li class="este"><b>${esc(atual.nome)}</b> · ${brl(atual.m)}: ${esc(atual.obs)} <em>o seu</em></li>`);
      if (para) l.push(`<li><b>${esc(para.nome)}</b> · ${brl(para.m)}: ${esc(para.obs)}</li>`);
      return l.length > 1 ? `<details><summary>Comparar com os planos ao lado</summary><ul class="dc-viz">${l.join('')}</ul></details>` : '';
    };
    const desenhar = () => {
      const r = ler();
      f.dataset.perfil = r.perfil;
      $$('[data-se]', f).forEach((el) => { el.hidden = !el.dataset.se.split(' ').every((k) => (k === 'online' ? r.online : k === 'negocio' ? r.perfil !== 'mei' : k === 'equipe' ? r.quer.includes('pessoas') || r.quer.includes('seguranca') : k[0] === '+' ? r.quer.includes(k.slice(1)) : k === r.perfil)); });
      const l = recomendar({ ...r, online: r.perfil === 'empresa' && r.online, industria: r.perfil === 'empresa' && r.industria }, cat), t = total(l), g = retorno({ custo: t.m, horas: r.horas, valorHora: r.valorHora, parte: Number(r.parte) / 100 });
      const tam = $$('.dc-num', f)[0]; tam.hidden = !$('label:not([hidden])', tam);
      $('[data-parte]', f).textContent = `${r.parte}%`;
      const abertos = new Set($$('details[open]', alvo).map((d) => d.closest('[data-item]').dataset.item));
      alvo.innerHTML = !l.length ? '<p>Marque o que você quer resolver.</p>' : `<div class="dc-total"><small>O seu Adevim</small><b>${brl(t.m)}</b><span>por mês${t.sob ? ', mais o que fica sob medida' : ''} · ${brl(t.m * 10)} no anual</span></div>
${l.map((x) => `<article data-item="${x.id}"><header><h3><a href="${B}${cat[x.id].pagina}/">${esc(x.nome)}</a></h3><b>${x.m === null ? 'Sob medida' : brl(x.m)}</b></header><p><strong>${esc(x.plano)}</strong> · ${esc(x.porque)}</p>${vizinhos(x)}</article>`).join('')}
${g ? `<section class="dc-ret"><h3>Quanto precisa render</h3><p class="dc-pag">O Adevim se paga se poupar <b>${num(g.horasPagam)} horas</b> por mês da equipe.</p>
<p>Pelos seus números: ${num(Number(r.horas) || 0)} h × ${r.parte}% × ${brl(Number(r.valorHora))} = ${brl(Math.round(g.economia * 100) / 100)} em tempo, ${g.saldo >= 0 ? `<b>${brl(Math.round(g.saldo * 100) / 100)} acima</b> do preço` : `<b>${brl(Math.round(-g.saldo * 100) / 100)} abaixo</b> do preço`}.</p>
<small>${g.saldo < 0 && g.parteMinima !== null && g.parteMinima <= 1 ? `Para empatar, seria preciso poupar ${num(Math.ceil(g.parteMinima * 100))}% desse tempo. ` : ''}Os números são os que você digitou. Não entram multas evitadas nem ganho de venda.</small></section>` : ''}
<a class="btn pri" href="${B}contato/?assunto=demonstracao&amp;interesse=${encodeURIComponent(l.map((x) => `${x.nome} ${x.plano}`).join(', ').slice(0, 300))}">Ver com a equipe</a>`;
      abertos.forEach((id) => $(`[data-item="${id}"] details`, alvo)?.setAttribute('open', ''));
    };
    f.addEventListener('input', desenhar);
    f.addEventListener('submit', (e) => e.preventDefault());
    desenhar();
  }

  const dispo = $('[data-dispo]');
  if (dispo) {
    const cfg = window.CONCILIA_CONFIG || {}, h = { apikey: cfg.supabaseAnonKey, Authorization: `Bearer ${cfg.supabaseAnonKey}` };
    const testar = async (li) => {
      const s = $('span', li); li.dataset.estado = ''; s.textContent = 'Testando…';
      try {
        const t0 = performance.now(), banco = li.dataset.alvo === 'banco';
        if (banco && !cfg.supabaseUrl) throw 0;
        const r = await fetch(banco ? `${cfg.supabaseUrl}/auth/v1/health` : li.dataset.alvo, { method: banco ? 'GET' : 'HEAD', cache: 'no-store', headers: banco ? h : {}, signal: AbortSignal.timeout(10000) });
        if (!r.ok) throw 0;
        li.dataset.estado = 'ok'; s.textContent = `No ar · ${Math.round(performance.now() - t0)} ms`; return true;
      } catch { li.dataset.estado = 'falha'; s.textContent = 'Não respondeu daqui'; return false; }
    };
    const rodar = async () => {
      const r = await Promise.all($$('li', dispo).map(testar)), falhas = r.filter((x) => !x).length;
      $('[data-dispo-res]').textContent = falhas === 0 ? 'Tudo responde.' : falhas === r.length ? 'Nada respondeu: confira a sua internet.' : `${falhas} ${falhas === 1 ? 'serviço não respondeu' : 'serviços não responderam'} ao seu navegador.`;
      $('[data-dispo-quando]').textContent = `Teste feito agora, às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}, do seu navegador.`;
    };
    $('[data-dispo-de-novo]').addEventListener('click', rodar);
    rodar();
    const ler = (f) => (cfg.supabaseUrl ? fetch(`${cfg.supabaseUrl}/rest/v1/rpc/${f}`, { method: 'POST', headers: { ...h, 'Content-Type': 'application/json' }, body: '{}' }).then((r) => (r.ok ? r.json() : Promise.reject())) : Promise.reject());
    const histRes = $('[data-dispo-hist-res]'), num = (n) => n.toLocaleString('pt-BR'), pl = (n, um, varios) => `${num(n)} ${n === 1 ? um : varios}`;
    ler('disponibilidade_historico').then((l) => {
      if (!l.length) { histRes.textContent = 'A medição começou agora: o primeiro dia aparece aqui em instantes.'; return; }
      const hoje = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }), dataBR = (d) => d.split('-').reverse().join('/');
      histRes.textContent = `Medido desde ${dataBR(l.reduce((m, x) => (x.dia < m ? x.dia : m), hoje))}. Os dias anteriores não têm medição.`;
      for (const li of $$('[data-hist]')) {
        const x = historicoDispo(l.filter((y) => y.alvo === li.dataset.hist), hoje);
        const frase = !x.medidos ? 'Sem medição' : `${pl(x.respondeu, 'resposta', 'respostas')} em ${pl(x.testes, 'teste', 'testes')} · ${x.comFalha ? pl(x.comFalha, 'dia com falha', 'dias com falha') : 'nenhum dia com falha'}`;
        li.insertAdjacentHTML('beforeend', `<span>${frase}</span><div aria-hidden="true">${x.barras.map((b) => `<i data-e="${b.estado}" title="${dataBR(b.dia)}: ${b.testes ? `${b.respondeu} de ${b.testes} testes responderam` : 'sem medição'}"></i>`).join('')}</div>`);
      }
    }).catch(() => { histRes.textContent = 'Não foi possível ler o histórico agora.'; });
    const avisos = $('[data-dispo-avisos]');
    ler('plataforma_avisos_ativos')
      .then((l) => { avisos.innerHTML = l.length ? l.map((a) => `<p>${esc(a.texto)}${a.fim ? ` <small>até ${new Date(a.fim).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</small>` : ''}</p>`).join('') : '<p>Nenhum aviso nem manutenção agora.</p>'; })
      .catch(() => { avisos.innerHTML = '<p>Não foi possível ler os avisos agora.</p>'; });
  }

  const nov = $('[data-novidades]');
  if (nov) $$('[data-filtro]').forEach((b) => b.addEventListener('click', () => {
    $$('[data-filtro]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    $$('li[data-apps]', nov).forEach((li) => { li.hidden = !!b.dataset.filtro && !li.dataset.apps.split(' ').includes(b.dataset.filtro); });
    $$('section', nov).forEach((s) => { s.hidden = !$('li:not([hidden])', s); });
  }));

  const eco = $('[data-eco]');
  if (eco) {
    const mostrar = (id) => {
      $$('[data-no]', eco).forEach((b) => b.setAttribute('aria-pressed', b.dataset.no === id));
      $$('[data-de]', eco).forEach((l) => { l.hidden = !(l.dataset.de === id || l.dataset.para === id); });
      $$('line', eco).forEach((l) => l.classList.toggle('on', l.dataset.a === id || l.dataset.b === id));
    };
    eco.classList.add('vivo');
    $$('[data-no]', eco).forEach((b) => b.addEventListener('click', () => mostrar(b.dataset.no)));
    mostrar('erp');
  }
}
