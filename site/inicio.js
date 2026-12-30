// © 2026 GK Soluções Empresariais LTDA (CNPJ 60.180.675/0001-91) · Todos os direitos reservados. Veja LICENSE e AUTORIA.md.
// As seções do início abaixo da segurança dos dados (28/12/2026). Os produtos, os links e as capturas vêm do gerador
// (site/vitrine/gerar.mjs); aqui só as escolhas da pessoa. A disponibilidade é a medida no servidor: sem resposta ou sem
// medição, nada de "no ar".
const q=(s,r=document)=>r.querySelector(s);
const cat=q('#catalogo-jarvis'),raiz=q('#descubra');
if(cat&&raiz){
const{products:P,demos:T}=JSON.parse(cat.textContent),COR=['#69eacf','#bc98ff','#ffb266','#5cf3dc','#79c5ff','#93ecaa','#e3a7ff','#ffbb86','#83d2ff','#35e0b4','#b1a5ff','#5cc9ff','#ff8fc8','#ffc04d','#a6dd5b','#ff9f80'];
const ic=i=>`<span class="icon" style="--ic:${COR[i]}">${P[i].icon}</span>`,nome=i=>'Adevim '+P[i].name;
// Descubra o seu
const D={'Tenho uma empresa':[['Não sei quanto sobra no fim do mês',0,5,'Vendas, contas, estoque e notas no mesmo lugar, com o caixa previsto.'],['Tenho medo da Reforma nas notas',3,0,'Cada nota conferida antes de emitir e depois de chegar, com o que corrigir.'],['Quero cuidar melhor da equipe',6,7,'Avaliação, conversas e plano de desenvolvimento, ligados ao cadastro da folha.'],['Exames, EPI e eSocial atrasados',7,6,'Os prazos de cada pessoa e os eventos do eSocial prontos para enviar.'],['Máquina para e ninguém sabe a vez',9,0,'O aviso no celular e a vez de cada área até a máquina voltar.'],['Contrato renova sem eu saber',10,0,'O aviso antes do prazo e o reajuste com a conta aberta.'],['Quero vender ao governo',13,10,'Os editais que combinam, os documentos e o menor preço.']],
'Vendo pela internet':[['Não sei o lucro de cada venda',2,0,'Tarifa, frete, imposto e custo de cada pedido, até o que sobrou.'],['O marketplace repassa a menor',2,3,'Cada repasse conferido com o pedido, e a diferença apontada.'],['Preciso de um ERP por trás da loja',0,2,'Estoque, compras, financeiro e notas da operação inteira.'],['Mensagem chega por todo lado',11,2,'WhatsApp, e-mail, site e telefone numa fila só.'],['Foto recusada no anúncio',12,2,'A foto do produto no tamanho e na regra de cada loja.']],
'Sou da contabilidade':[['Prazos demais, clientes demais',1,3,'A carteira inteira numa fila, com o prazo de cada tarefa.'],['Conferir as notas dos clientes',3,1,'As notas de toda a carteira conferidas, por empresa e por regra.'],['Dúvida de como lançar',4,1,'O débito, o crédito e o item da norma de cada fato.']],
'Trabalho por conta':[['Agenda, orçamento e recibo',8,0,'Tudo pelo celular, com o lucro do mês e quem ainda deve.'],['DAS e limite do ano',8,5,'O DAS do mês, o quanto falta para o limite e a declaração pronta.']],
'Cuido de terra ou de prédio':[['Não sei quanto a lavoura deixou',14,5,'O resultado de cada talhão, com o preço da saca que empata.'],['O livro-caixa do produtor',14,1,'As receitas, as despesas e o arquivo do LCDPR para o validador.'],['Taxa atrasada e rateio do prédio',15,10,'Quem pagou, quem falta e o rateio que fecha no centavo.'],['Assembleia sem confusão',15,10,'A pauta, os votos com o quórum da lei e a ata.']]};
let a=Object.keys(D)[0],b=1;
const quem=q('#quem'),dor=q('#dor'),res=q('#resposta');
const mostra=()=>{quem.innerHTML=Object.keys(D).map(k=>`<button type="button" aria-pressed="${k===a}">${k}</button>`).join('');dor.innerHTML=D[a].map((x,i)=>`<button type="button" aria-pressed="${i===b}">${x[0]}</button>`).join('');const[,i,j,t]=D[a][b];res.style.setProperty('--tom',COR[i]);res.innerHTML=`${ic(i)}<h3>${nome(i)}</h3><p>${t}</p><div class="acs"><a class="btn primary" href="${P[i].demo}">Abrir a demonstração</a><a class="btn outline" href="#planos/${P[i].slug}">Ver o preço</a></div><p class="junto">Combina com o <a href="${P[j].href}">${nome(j)}</a>.</p>`};
quem.onclick=e=>{const x=e.target.closest('button');if(x){a=x.textContent;b=0;const i=[...quem.children].indexOf(x);mostra();quem.children[i].focus()}};
dor.onclick=e=>{const x=e.target.closest('button');if(x){b=[...dor.children].indexOf(x);mostra();dor.children[b].focus()}};mostra();
// Demonstrações
const lis=q('#lista-demo'),qd=q('#quadro-demo');const demo=n=>{const{i,img:im,t}=T[n];lis.innerHTML=T.map((x,k)=>`<button type="button" aria-pressed="${k===n}">${ic(x.i)}${P[x.i].name}</button>`).join('');qd.innerHTML=`<img src="${im}" loading="lazy" decoding="async" alt="Tela do ${nome(i)} com dados de exemplo" width="1600" height="900"><div><div><b>${nome(i)}</b><p>${t}</p></div><a class="btn primary" href="${P[i].demo}">Abrir sem cadastro</a></div>`};
lis.onclick=e=>{const x=e.target.closest('button');if(x){const n=[...lis.children].indexOf(x),r=lis.scrollLeft;demo(n);lis.scrollLeft=r;lis.children[n].focus({preventScroll:true})}};demo(0);
// O caminho de uma venda
const C=[[2,'Vendeu','O pedido entra com a tarifa, o frete e o lucro já calculados. O que o marketplace pagar a menos aparece na lista.'],[0,'Separou e cobrou','O estoque baixa, a nota sai e o recebimento entra no caixa previsto.'],[3,'Conferiu a nota','Antes de transmitir, o Adevim Reforma confere os impostos. A nota do fornecedor é conferida quando chega.'],[1,'Fechou o mês','As notas, o extrato e os documentos seguem para o contador. As guias e os prazos voltam para a empresa.'],[5,'Decidiu','Com os números da empresa, você vê o efeito dos juros, da inflação e do dólar no seu caixa.']];
const cm=q('#passos'),cx=q('#passo-txt');const passo=n=>{cm.innerHTML=C.map((x,k)=>`<button type="button" aria-pressed="${k===n}">${ic(x[0])}<span>${x[1]}</span></button>`).join('');cx.innerHTML=`<b>${nome(C[n][0])}.</b> ${C[n][2]}`};
cm.onclick=e=>{const x=e.target.closest('button');if(x){const n=[...cm.children].indexOf(x);passo(n);cm.children[n].focus()}};passo(0);

// As quatro seções viram abas (29/12/2026, escolhido pelo dono: o início mais curto). Sem este script, ficam uma embaixo da outra.
const AB=[['descubra','Descubra o seu'],['demonstracoes','Demonstrações'],['gratis','Grátis'],['caminho','Como tudo se liga']],bar=q('#abas');
bar.innerHTML=`<div class="wrap" role="tablist" aria-label="Conheça o Adevim">${AB.map(([k,t])=>`<button type="button" role="tab" id="aba-${k}" aria-controls="${k}">${t}</button>`).join('')}</div>`;bar.hidden=false;
const tabs=[...bar.querySelectorAll('button')],aba=k=>AB.forEach(([x],i)=>{const on=x===k,s=q('#'+x);tabs[i].setAttribute('aria-selected',on);tabs[i].tabIndex=on?0:-1;s.hidden=!on;s.setAttribute('role','tabpanel');s.setAttribute('aria-labelledby','aba-'+x)});
bar.onclick=e=>{const x=e.target.closest('button');if(x)aba(AB[tabs.indexOf(x)][0])};
bar.onkeydown=e=>{const n=tabs.indexOf(e.target),k={ArrowRight:n+1,ArrowLeft:n-1,Home:0,End:tabs.length-1}[e.key];if(n>=0&&k!==undefined){e.preventDefault();const i=(k+tabs.length)%tabs.length;aba(AB[i][0]);tabs[i].focus()}};
// Um link para uma das seções (#gratis…) abre a aba dela
const pelaUrl=()=>{const k=location.hash.slice(1),ok=AB.some(([x])=>x===k);if(ok){aba(k);bar.scrollIntoView({behavior:'instant'})}return ok};
if(!pelaUrl())aba('descubra');addEventListener('hashchange',pelaUrl);

// Disponibilidade medida (a mesma leitura de /disponibilidade/)
const cfg=window.CONCILIA_CONFIG||{},num=n=>n.toLocaleString('pt-BR'),dia=s=>s.split('-').reverse().join('/');
if(cfg.supabaseUrl)Promise.all([
  import(new URL('decidir.js'+new URL(import.meta.url).search,import.meta.url)),
  fetch(`${cfg.supabaseUrl}/rest/v1/rpc/disponibilidade_historico`,{method:'POST',headers:{apikey:cfg.supabaseAnonKey,Authorization:`Bearer ${cfg.supabaseAnonKey}`,'Content-Type':'application/json'},body:'{}'}).then(r=>r.ok?r.json():Promise.reject()),
]).then(([{somaDispo},l])=>{
  const h=somaDispo(l,new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'}));
  if(!h)return;
  const n=q('#dispo-num'),b=q('#dispo-barras');
  n.textContent=`${num(h.respondeu)} de ${num(h.testes)}`;n.hidden=false;
  q('#dispo-txt').textContent=`testes responderam desde ${dia(h.desde)}. ${h.comFalha?`${num(h.comFalha)} ${h.comFalha===1?'dia teve':'dias tiveram'} falha.`:'Nenhum dia com falha.'}`;
  if(h.barras.length>=7){b.innerHTML=h.barras.map(x=>`<i class="${{nada:'n',parte:'p'}[x.estado]||''}" title="${dia(x.dia)}: ${x.testes?`${x.respondeu} de ${x.testes} testes responderam`:'sem medição'}"></i>`).join('');b.hidden=false}
}).catch(()=>{});
}
