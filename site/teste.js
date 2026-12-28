// © 2026 GK Soluções Empresariais LTDA (CNPJ 60.180.675/0001-91) · Todos os direitos reservados. Veja LICENSE e AUTORIA.md.
// O formulário de /teste-gratis/ (site/teste.mjs): guarda o nome da empresa e o e-mail SÓ neste navegador e abre a criação da
// conta no Jarvis Reforma (comum/casca/teste_gratis.js lê). Com os testes desligados na Central, mostra o contato.
export function validarPedido({ empresa, email } = {}) {
  const e = String(empresa || '').trim().replace(/\s+/g, ' ').slice(0, 120), m = String(email || '').trim().toLowerCase();
  if (e.length < 2) return { erro: 'Digite o nome da empresa.', campo: 'empresa' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m)) return { erro: 'Confira o e-mail.', campo: 'email' };
  return { empresa: e, email: m };
}
if (typeof document !== 'undefined') {
  const f = document.querySelector('[data-teste]'), msg = f?.querySelector('[data-msg]'), cfg = window.CONCILIA_CONFIG || {};
  f?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const v = validarPedido({ empresa: f.elements.empresa.value, email: f.elements.email.value });
    if (v.erro) { msg.textContent = v.erro; f.elements[v.campo].focus(); return; }
    try { localStorage.setItem('jarvis-teste-gratis', JSON.stringify({ ...v, em: Date.now() })); } catch { /* segue: a tela da licença também tem o botão */ }
    location.href = f.dataset.app;
  });
  if (f && cfg.supabaseUrl) {
    fetch(`${cfg.supabaseUrl}/rest/v1/rpc/teste_gratis_aberto`, { method: 'POST', headers: { apikey: cfg.supabaseAnonKey, Authorization: `Bearer ${cfg.supabaseAnonKey}`, 'Content-Type': 'application/json' }, body: '{}' })
      .then((r) => (r.ok ? r.json() : null)).then((r) => { if (r?.ligado === false) { f.hidden = true; document.querySelector('[data-fechado]').hidden = false; } }).catch(() => { /* sem resposta: o app decide */ });
  }
}
