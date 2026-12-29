// © 2026 GK Soluções Empresariais LTDA (CNPJ 60.180.675/0001-91) · Todos os direitos reservados. Veja LICENSE e AUTORIA.md.
// O formulário de /assinar/ (site/assinar.mjs): manda o pedido à função cobranca, mostra o Pix e avisa o pagamento. O valor vem do
// servidor. O pedido aberto fica só nesta aba (sessionStorage), para a pessoa ir ao app do banco e voltar.
import { qrSvg } from '../simples/motor/qr.js';
import { payloadPix } from '../simples/motor/pix.js';

const GUARDA = 'jarvis-assinar';
export const reais = (v) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
/** O total de hoje pelo ciclo (no anual, 10 mensalidades). */
export const totalDe = (mensal, ciclo) => Math.round(Number(mensal) * (ciclo === 'anual' ? 10 : 1) * 100) / 100;
/** O Pix copia e cola do pedido que o servidor devolveu. */
export const pixDe = (p) => payloadPix({ ...p.pix, valor: p.valor });
export function conferir({ nome, doc, email } = {}) {
  if (String(nome || '').trim().length < 2) return ['nome', 'Digite o nome da empresa.'];
  if (![11, 14].includes(String(doc || '').replace(/[^0-9A-Za-z]/g, '').length)) return ['doc', 'Confira o CNPJ ou o CPF.'];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim())) return ['email', 'Confira o e-mail.'];
  return null;
}
if (typeof document !== 'undefined') iniciar();
function iniciar() {
  const caixa = document.querySelector('[data-assinar]'), cfg = window.CONCILIA_CONFIG || {};
  if (!caixa) return;
  const $ = (s) => caixa.querySelector(s), f = $('form'), diz = (s, t) => { $(s).textContent = t; };
  let pedido = null;
  const passo = (id, foco = true) => { caixa.querySelectorAll('[data-passo]').forEach((x) => { x.hidden = x.dataset.passo !== id; }); if (foco) { $(`[data-passo=${id}] h1`).focus({ preventScroll: true }); scrollTo(0, 0); } };
  const guardar = () => { try { if (pedido) sessionStorage.setItem(GUARDA, JSON.stringify(pedido)); else sessionStorage.removeItem(GUARDA); } catch { /* segue sem guardar */ } };
  async function chamar(corpo) {
    const r = await fetch(`${cfg.supabaseUrl}/functions/v1/cobranca`, { method: 'POST', headers: { apikey: cfg.supabaseAnonKey, Authorization: `Bearer ${cfg.supabaseAnonKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.error) throw new Error(j.error || 'Não consegui agora. Tente de novo em instantes.');
    return j;
  }
  const falha = (e) => (e instanceof TypeError ? 'Sem conexão. Confira a internet e tente de novo.' : e.message);
  function somar() {
    const anual = f.elements.ciclo.value === 'anual';
    diz('[data-total]', reais(totalDe(f.elements.plano.selectedOptions[0]?.dataset.m || 0, f.elements.ciclo.value))); diz('[data-periodo]', anual ? 'por 12 meses' : 'por mês');
  }
  function mostrarPix(foco) {
    const cod = pixDe(pedido);
    $('[data-qr]').innerHTML = qrSvg(cod, { tamanho: 220 }); $('[data-cod]').value = cod; $('[data-cod]').hidden = true;
    diz('[data-resumo]', `${pedido.descricao}, para ${pedido.nome}`); diz('[data-valor]', reais(pedido.valor)); diz('[data-recebe]', pedido.pix.nome); diz('[data-msg2]', '');
    passo('pix', foco);
  }
  function fim(foco) { diz('[data-obrigado]', `Obrigado, ${pedido.nome}.`); diz('[data-email]', pedido.email); passo('fim', foco); }

  const q = new URLSearchParams(location.search), quer = q.get('plano');
  if (quer && [...f.elements.plano.options].some((o) => o.value === quer)) f.elements.plano.value = quer;
  else if (quer) { const o = [...f.elements.plano.options].find((x) => x.value.startsWith(`${quer}-`)); if (o) f.elements.plano.value = o.value; }
  if (q.get('ciclo') === 'anual') f.elements.ciclo.value = 'anual';
  somar();
  f.addEventListener('change', somar);
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const dados = Object.fromEntries(['nome', 'doc', 'email', 'ciclo'].map((k) => [k, f.elements[k].value])), erro = conferir(dados);
    if (erro) { diz('[data-msg]', erro[1]); f.elements[erro[0]].focus(); return; }
    const [produto, ...resto] = f.elements.plano.value.split('-'), b = f.querySelector('button');
    b.disabled = true; diz('[data-msg]', '');
    try { pedido = { ...await chamar({ action: 'assinar', produto, plano: resto.join('-'), ...dados }), em: Date.now() }; guardar(); mostrarPix(true); }
    catch (e) { diz('[data-msg]', falha(e)); } finally { b.disabled = false; }
  });
  $('[data-copiar]').addEventListener('click', async () => {
    const c = $('[data-cod]');
    try { await navigator.clipboard.writeText(c.value); diz('[data-msg2]', 'Pix copiado. Cole no app do seu banco.'); }
    catch { c.hidden = false; c.focus(); c.select(); diz('[data-msg2]', 'Selecione e copie o código abaixo.'); }
  });
  $('[data-paguei]').addEventListener('click', async (ev) => {
    const b = ev.currentTarget; b.disabled = true;
    try { await chamar({ action: 'paguei', pedido: pedido.pedido }); pedido.avisou = true; guardar(); fim(true); } catch (e) { diz('[data-msg2]', falha(e)); } finally { b.disabled = false; }
  });
  $('[data-voltar]').addEventListener('click', () => { pedido = null; guardar(); passo('form'); });
  try { const g = JSON.parse(sessionStorage.getItem(GUARDA) || 'null'); if (g?.pix && Date.now() - g.em < 864e5 && !quer) { pedido = g; if (g.avisou) fim(false); else mostrarPix(false); return; } } catch { /* começa do zero */ }
  // Sem os dados do Pix na Central (ou sem resposta do servidor), a pessoa vai para a equipe.
  if (!cfg.supabaseUrl) { passo('fechado', false); return; }
  chamar({ action: 'aberta' }).then((r) => { if (!r.aberta && !pedido) passo('fechado', false); }).catch(() => { if (!pedido) passo('fechado', false); });
}
