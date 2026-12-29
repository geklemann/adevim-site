// © 2026 GK Soluções Empresariais LTDA (CNPJ 60.180.675/0001-91) · Todos os direitos reservados. Veja LICENSE e AUTORIA.md.
// /conferir-nota/: lê um XML no navegador, sem enviar nada, com o mesmo motor do Adevim Reforma. O motor só é baixado
// quando a pessoa solta o arquivo. As funções puras são testadas em testes/site_conferir.test.mjs.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const LIMITE = 5 * 1024 * 1024;

/** O que a página mostra: { nota, erros, alertas } com a regra, a lei e a rejeição de cada apontamento. */
export function resultadoDaNota(A, motor, xml) {
  const c = A.conferirXml(motor, xml);
  if (c.erro || !c.resultado) return { erro: c.tipo ? `Não deu para ler este XML: ${c.erro || 'arquivo incompleto'}` : 'Este arquivo não é o XML de uma NF-e, NFC-e, CT-e ou NFS-e. Confira se não é o PDF ou o XML de um evento.' };
  const idx = new Map(motor.regras.map((r) => [r.codigo, r])), resumo = A.resumoDoDocumento(c.tipo, c.resultado.nota);
  const linhas = c.resultado.achados.filter((a) => A.gravidadeEfetiva(a) >= 1).map((a) => {
    const r = idx.get(a.regra), rej = [].concat(r?.rejeicao || []).map((x) => String(x.codigo)).filter((x) => /^\d{3,4}$/.test(x));
    return { gravidade: A.gravidadeEfetiva(a), mensagem: a.mensagem, item: a.item, esperado: a.esperado, informado: a.informado, lei: String(r?.fundamento || '').split(/; /)[0], rejeicao: rej.length === 1 ? rej[0] : null };
  });
  return { tipo: A.TIPOS[c.tipo], numero: resumo?.numero || '', emitente: resumo?.emitente?.nome || '', regras: motor.regras.filter((r) => (r.documento || 'nfe') === c.tipo).length, erros: linhas.filter((l) => l.gravidade >= 2), alertas: linhas.filter((l) => l.gravidade === 1) };
}

export function htmlDoResultado(r, { base = '/', codigos = new Set() } = {}) {
  if (r.erro) return `<div class="cn-placar erro"><h2>Arquivo não conferido</h2><p>${esc(r.erro)}</p></div>`;
  const n = r.erros.length, m = r.alertas.length;
  const cartao = (l) => `<li class="cn-achado ${l.gravidade >= 2 ? 'erro' : 'alerta'}"><b>${esc(l.mensagem)}</b>${l.item ? `<small>Item ${esc(l.item)}</small>` : ''}${l.informado != null || l.esperado != null ? `<p>${l.informado != null ? `Está na nota: <strong>${esc(l.informado)}</strong>` : ''}${l.informado != null && l.esperado != null ? ' · ' : ''}${l.esperado != null ? `Esperado: <strong>${esc(l.esperado)}</strong>` : ''}</p>` : ''}<small>${esc(l.lei)}${l.rejeicao && codigos.has(l.rejeicao) ? ` · <a href="${base}rejeicao/${l.rejeicao}/">Rejeição ${l.rejeicao}</a>` : ''}</small></li>`;
  const lista = (t, ls) => (ls.length ? `<h3>${t}</h3><ul class="cn-achados">${ls.map(cartao).join('')}</ul>` : '');
  return `<div class="cn-placar ${n ? 'erro' : m ? 'alerta' : 'ok'}"><h2>${n ? `${n} ${n === 1 ? 'erro' : 'erros'} nesta nota` : m ? 'Nenhum erro, com pontos a conferir' : 'Nenhum erro encontrado'}</h2><p>${esc([r.tipo, r.numero].filter(Boolean).join(' '))}${r.emitente ? `, de ${esc(r.emitente)}` : ''}${m ? ` · ${m} ${m === 1 ? 'alerta' : 'alertas'}` : ''}</p></div>
    ${lista('Erros', r.erros)}${lista('Alertas', r.alertas)}
    <div class="cn-cta"><div><b>E as outras notas do mês?</b><p>O Adevim Reforma busca as notas na SEFAZ, confere todas e avisa o fornecedor do que corrigir.</p></div><a class="btn pri" href="${base}reforma-tributaria/">Conhecer o Adevim Reforma</a></div>
    <p class="cn-fonte">Conferência automática pelas regras publicadas. Ela orienta e não substitui a análise da contabilidade. Uma nota sem erro aqui ainda pode ser recusada por algo que só a SEFAZ vê, como o cadastro do emitente.</p>`;
}

/** As rejeições que casam com a busca: todas as palavras, sem acento. */
const semAcento = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const casa = (texto, busca) => { const t = semAcento(texto); return semAcento(busca).split(/\s+/).filter(Boolean).every((p) => t.includes(p)); };

if (typeof document !== 'undefined') {
  const el = document.querySelector('[data-conferir]');
  if (el) {
    const res = el.querySelector('[data-resultado]'), zona = el.querySelector('[data-zona]'), entrada = el.querySelector('[data-arquivo]'), base = el.dataset.base, codigos = new Set(el.dataset.codigos.split(' '));
    const mostrar = async (ler) => {
      res.innerHTML = '<p>Conferindo a nota…</p>';
      try {
        const A = await import(`${base}escritorio/motor/auditor/apontamentos.js`), [motor, xml] = await Promise.all([A.motorAuditor(), ler()]);
        res.innerHTML = htmlDoResultado(resultadoDaNota(A, motor, xml), { base, codigos });
      } catch (e) { console.warn('conferir', e); res.innerHTML = '<div class="cn-placar erro"><h2>Não deu para conferir agora</h2><p>Verifique a internet e tente de novo.</p></div>'; }
      res.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    };
    const arquivo = (f) => {
      if (!f) return;
      if (f.size > LIMITE || !/\.xml$/i.test(f.name)) { res.innerHTML = htmlDoResultado({ erro: 'Envie o arquivo .xml de uma nota, com até 5 MB.' }); return; }
      mostrar(async () => { const b = await f.arrayBuffer(), utf = new TextDecoder().decode(b); return /encoding=["']iso-8859-1/i.test(utf.slice(0, 200)) ? new TextDecoder('iso-8859-1').decode(b) : utf; });
    };
    entrada.addEventListener('change', () => { arquivo(entrada.files[0]); entrada.value = ''; });
    for (const t of ['dragenter', 'dragover', 'dragleave', 'drop']) zona.addEventListener(t, (e) => { e.preventDefault(); zona.classList.toggle('sobre', t === 'dragenter' || t === 'dragover'); if (t === 'drop') arquivo(e.dataTransfer.files[0]); });
    el.querySelector('[data-exemplo]').addEventListener('click', () => mostrar(async () => (await import(`${base}escritorio/sementes/auditor_xml.js`)).XML_DEMO.find((x) => x.id === 'aud-amostra-demo-02-com-divergencias').xml));
    const busca = document.querySelector('[data-busca-rej]'), itens = [...document.querySelectorAll('[data-lista-rej] li')], aviso = document.querySelector('[data-busca-res]');
    const filtrar = () => { let n = 0; for (const li of itens) { li.hidden = !casa(li.dataset.r, busca.value); if (!li.hidden) n++; } aviso.textContent = busca.value.trim() ? (n ? `${n} ${n === 1 ? 'rejeição' : 'rejeições'}` : 'Nenhuma rejeição da Reforma com esse texto. Confira o código na mensagem da SEFAZ.') : ''; };
    busca.addEventListener('input', filtrar); filtrar();
  }
}
