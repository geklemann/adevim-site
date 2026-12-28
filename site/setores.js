// © 2026 GK Soluções Empresariais LTDA (CNPJ 60.180.675/0001-91) · Todos os direitos reservados. Veja LICENSE e AUTORIA.md.
// A conta do preço das páginas por setor (site/setores.mjs). Nada é enviado. A parte pura é testada em testes/site_setores.test.mjs.
/** "1.234,56", "1234.56" ou "10,5" em número; vazio ou inválido: null. */
export function numero(t) {
  const s = String(t ?? '').replace(/[R$%\s]/g, '');
  if (!s) return null;
  const n = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '') : s);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
/** O preço final com a redução do setor: { aliquota, imposto, final, semReducao } ou null. */
export function contaDoSetor({ preco, aliquota, reducao }) {
  if (preco == null || aliquota == null || aliquota > 100 || !(reducao >= 0 && reducao <= 100)) return null;
  const c = (v) => Math.round((v + Number.EPSILON) * 100) / 100, efetiva = (aliquota * (100 - reducao)) / 100, imposto = c((preco * efetiva) / 100);
  return { aliquota: Math.round(efetiva * 1e4) / 1e4, imposto, final: c(preco + imposto), semReducao: c(preco + c((preco * aliquota) / 100)) };
}
if (typeof document !== 'undefined') {
  const brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  for (const f of document.querySelectorAll('[data-setor]')) {
    const saida = f.querySelector('[data-saida]');
    const calcular = () => {
      const r = contaDoSetor({ preco: numero(f.elements.preco.value), aliquota: numero(f.elements.aliquota.value), reducao: Number(f.elements.reducao.value) });
      if (!r) { saida.textContent = f.elements.aliquota.value.trim() ? 'Confira o preço e a alíquota: use só números, até 100%.' : 'Digite a alíquota cheia para ver o preço final.'; return; }
      saida.innerHTML = `<span>Alíquota do setor <b>${r.aliquota.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%</b></span><span>IBS e CBS <b>${brl(r.imposto)}</b></span><span>Preço final <b class="st-final">${brl(r.final)}</b></span><small>Sem a redução do setor seria ${brl(r.semReducao)}.</small>`;
    };
    f.addEventListener('input', calcular); f.addEventListener('submit', (e) => { e.preventDefault(); calcular(); });
    calcular();
  }
}
