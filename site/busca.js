// © 2026 GK Soluções Empresariais LTDA (CNPJ 60.180.675/0001-91) · Todos os direitos reservados. Veja LICENSE e AUTORIA.md.
// A busca do menu do alto (29/12/2026, pedido do dono: "bem inteligente e funcional"): entende o código de rejeição, a
// pergunta de preço e o assunto, pelo índice que o gerador monta (busca.json). Por palavras, no navegador: sem IA e sem
// guardar o que a pessoa escreveu.
const sem = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const partes = (s) => sem(s).split(/[^a-z0-9]+/).filter(Boolean);
const VAZIAS = new Set('de da do das dos a o e em um uma minha meu para pra com que como qual no na os as por eu quero ver tenho preciso quanto quais'.split(' '));
const PRECO = /\b(preco|valor|custa|custo|mensalidade|planos?)\b/;

/** @returns {{nome:string,txt:string,url:string,cor?:string}[]} até 6 respostas, a melhor primeiro. */
export function achar(texto, { produtos, paginas, codigos, rejeicao }) {
  const s = sem(texto).trim();
  if (!s) return [];
  const out = [], conferir = paginas.find((p) => /conferir-nota\/$/.test(p.url));
  const n = (/rejei|nota|erro|codigo|cstat|^\d+$/.test(s) && s.match(/\b\d{3,4}\b/)?.[0]) || '';
  if (n) out.push(codigos[n] ? { nome: `Rejeição ${n}`, txt: codigos[n], url: `${rejeicao}${n}/` } : { nome: `Rejeição ${n}`, txt: 'Ainda sem página para esse código. Confira a nota pelo XML.', url: conferir?.url });
  const itens = [...produtos, ...paginas].map((o) => ({ o, nome: partes(o.nome), todas: partes(`${o.nome} ${o.txt} ${o.busca || ''}`) }));
  const casar = (palavras) => itens.map((i) => {
    let p = 0;
    for (const w of palavras) {
      const r = w.length > 4 ? w.replace(/(es|s)$/, '') : w, bate = (k) => (w.length < 3 ? k === w : k.startsWith(r));
      if (i.nome.some(bate)) p += 4; else if (i.todas.some(bate)) p += 2;
    }
    return { ...i, p };
  }).filter((i) => i.p).sort((a, b) => b.p - a.p).map((i) => i.o);
  const todas = partes(s).filter((w) => !/^\d+$/.test(w)), uteis = todas.filter((w) => !VAZIAS.has(w));
  let lista = casar(uteis);
  // "DAS do mês": a sigla é igual a uma palavra vazia; sem resposta, tenta com ela
  if (!lista.length) lista = casar(todas.filter((w) => w.length > 2));
  if (PRECO.test(s)) {
    const p = casar(uteis.filter((w) => !PRECO.test(w))).find((o) => o.preco);
    if (p) out.push({ nome: `Preço do ${p.nome}`, txt: `A partir de R$ ${p.preco} por mês`, url: p.planos, cor: p.cor });
  }
  return [...out, ...lista].slice(0, 6);
}

export const SUGESTOES = ['nota rejeitada 1027', 'lucro da venda no marketplace', 'quanto custa o Reforma', 'DAS do mês', 'segunda via da fatura'];
let dlg, pintar;
/** Abre a busca (na primeira vez, monta a janela e lê o índice). @param {string} aqui endereço deste arquivo, com a versão */
export async function abrir(aqui) {
  if (!dlg) {
    const r = await fetch(new URL(aqui.replace('busca.js', 'busca.json'), location.href));
    if (!r.ok) throw new Error('busca indisponível');
    const indice = await r.json();
    if (dlg) return void (dlg.open || dlg.showModal());
    const el = (t, p = {}, ...f) => { const e = Object.assign(document.createElement(t), p); e.append(...f); return e; };
    const campo = el('input', { type: 'search', autocomplete: 'off', placeholder: 'O que você precisa resolver?', id: 'busca-site' });
    campo.setAttribute('aria-label', 'O que você precisa resolver?');
    const fechar = el('button', { type: 'button', textContent: 'Fechar' }), res = el('div', { className: 'res' }), voz = el('p', { className: 'sr' });
    voz.setAttribute('aria-live', 'polite');
    dlg = el('dialog', { className: 'busca' }, el('label', {}, campo, fechar), res, voz);
    dlg.setAttribute('aria-label', 'Buscar no site');
    campo.before(new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>', 'image/svg+xml').documentElement);
    document.body.append(dlg);
    pintar = () => {
      const v = campo.value.trim(), l = achar(v, indice);
      voz.textContent = v ? `${l.length} ${l.length === 1 ? 'resposta' : 'respostas'}` : '';
      if (!v) return res.replaceChildren(el('p', { textContent: 'Experimente' }), el('div', { className: 'sug' }, ...SUGESTOES.map((t) => el('button', { type: 'button', textContent: t, onclick: () => { campo.value = t; pintar(); campo.focus(); } }))));
      if (!l.length) return res.replaceChildren(el('p', {}, 'Não achei isso no site. ', el('a', { href: indice.paginas.find((p) => /contato\/$/.test(p.url)).url, textContent: 'Pergunte para a equipe' }), '.'));
      res.replaceChildren(...l.map((o) => el('a', { href: o.url, className: o.cor || '' }, el('b', { textContent: o.nome }), el('small', { textContent: o.txt }))));
    };
    campo.oninput = pintar;
    fechar.onclick = () => dlg.close();
    dlg.onclick = (e) => { if (e.target === dlg || e.target.closest('.res a')) dlg.close(); };
    dlg.onkeydown = (e) => {
      const a = [...res.querySelectorAll(':scope > a')], i = a.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); dlg.close(); }
      if (e.key === 'ArrowDown' && a.length) { e.preventDefault(); a[Math.min(i + 1, a.length - 1)].focus(); }
      if (e.key === 'ArrowUp' && i >= 0) { e.preventDefault(); (a[i - 1] || campo).focus(); }
      if (e.key === 'Enter' && e.target === campo && a[0]) { e.preventDefault(); a[0].click(); }
    };
    pintar();
  }
  if (!dlg.open) dlg.showModal();
  const c = dlg.querySelector('input'); c.focus(); c.select();
}
