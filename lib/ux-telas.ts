/**
 * Ajustes de dimensionamento e usabilidade das telas depois do menu lateral (auditoria de 22/12).
 * Só CSS, anexado no fim da página para valer sobre os estilos anteriores. A ordem importa: computador, operação, celular.
 */

// Computador: a área útil é a tela menos os 264px do menu (Início, BI e Minha Equipe).
const CSS_DESKTOP = `
/* ===== Ajuste desktop/notebook: conteúdo = viewport - 264px (menu lateral) ===== */
@media (min-width:901px){
  .page .head .hl{column-gap:16px}
  /* 1. Largura útil: o teto de 1240/1360px deixava faixas vazias em 1920+ */
  body .page.wrap{max-width:1760px;padding-inline:clamp(16px,1.6vw,32px)}

  /* 2. Barra de filtros: campos elásticos para caber numa linha */
  body .filters{gap:10px 12px;padding:10px 14px}
  body .filters .f:not(.nc):not(.dpf){flex:1 1 130px;min-width:0;max-width:220px}
  body .filters .f:not(.nc):not(.dpf) select{width:100%;min-width:0}
  body .filters .f.dpf{flex:1 1 180px;width:auto;min-width:0;max-width:380px}
  body .filters .dpf .dpb{width:100%;min-width:0}
  /* data: o resumo cortado perdia o mês; se não couber, quebra em 2 linhas */
  body .filters .dpf .dpb{white-space:normal;line-height:1.2;padding-block:0;text-align:left}
  body .filters .dpf .dpb>*{white-space:normal;text-overflow:clip}
  body .filters .sp{flex:0 1 0}
  body .filters .lnk2{margin-left:auto}

  /* 3. Nomes de equipe nos gráficos quebram em 2 linhas (antes "Contine...") */
  .page .cch .gl{white-space:normal;text-overflow:clip;line-height:1.15;min-height:2.3em;overflow-wrap:anywhere}

  /* 4. KPIs: coluna cresce conforme o valor (faturamento não invade a vizinha) */
  .page .strip:not(.tight):not(.tot){display:grid;grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:minmax(min-content,1fr)}
  .page .strip:not(.tight) .v{white-space:nowrap}

  /* 5. Início: filtro de vertical ao lado da saudação (economiza ~90px) */
  .page.ini2{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:16px;align-content:start;align-items:end}
  .page.ini2>*{grid-column:1/-1;min-width:0}
  .page.ini2>.hi{grid-column:1;grid-row:1;margin-bottom:12px}
  body .page.ini2>.filters{grid-column:2;grid-row:1;background:none;border:0;padding:0;margin:0 0 12px}
  .page.ini2 .ir:not(.ul){grid-template-columns:minmax(175px,1.3fr) minmax(48px,1fr) 80px 56px 48px;gap:10px;padding-block:8px}

  /* 6. Tabela de equipes: cabeçalhos quebram linha, menos colunas ficam fora da tela */
  .page table.att th,.page table.att td{padding-inline:10px}
  .page table.att thead th,.page table.att thead th button{white-space:normal;vertical-align:bottom}
  /* o estilo da lista "Precisa de atenção" (.att button) vazava para o cabeçalho e riscava cada título */
  .page table.att thead th button{border-top:0;padding:4px 0;justify-content:flex-start;gap:4px}
  .page table.att thead th.r button{justify-content:flex-end;text-align:right}
  .page table.att thead tr+tr th:not(:first-child){min-width:92px}
  .page table.att thead tr+tr th:not(:first-child){max-width:120px}
  .page table.att thead tr+tr th:not(:first-child) button{max-width:110px}
  .page table.att thead tr+tr th:nth-child(5){min-width:104px}
}

/* Telas médias (conteúdo até ~1340px): tipografia e espaçamentos mais compactos */
@media (min-width:901px) and (max-width:1600px){
  body .filters{gap:8px 6px;padding-inline:10px}
  body .filters .segc button{padding:0 6px;font-size:12.5px}
  body .filters .lnk2{font-size:13px;padding-inline:0}
  body .filters .f.dpf{flex:2 1 195px}
  body .filters .f:not(.nc):not(.dpf){flex:1 1 128px}
  body .filters .f:not(.nc):not(.dpf) select{font-size:13px;padding:0 22px 0 8px}
  body .filters .dpf .dpb{font-size:11.5px}
  .page .strip:not(.tight) .v{font-size:24px}
  .page .strip:not(.tight):not(.tot)>div{padding-inline:12px}
  .page .strip:not(.tight):not(.tot)>div:first-child{padding-left:0}
  .page .cch .cv{font-size:9.5px;letter-spacing:-.02em}
  /* Detalhe das vendas: VGC deixa de ficar cortado à direita */
  .page .vt{font-size:12.5px}
  .page .vt th,.page .vt td{padding-inline:5px}
  .page .vpanel{padding-inline:14px}
}

@media (min-width:1201px) and (max-width:1300px){
  .page .vt{font-size:12px}
  .page .vt th,.page .vt td{padding-inline:3px}
  .page .vpanel{padding-inline:8px}
}

/* Notebook baixo (768px de altura ou menos) */
@media (min-width:901px) and (max-height:830px){
  body .page:not(.fit){padding-top:14px}
  .page:not(.fit) .head{margin-bottom:8px}
  .page:not(.fit) .head h1{font-size:24px}
  body .page:not(.fit)>.filters{margin-bottom:10px}
  body .page:not(.fit)>.filters .f select,body .page:not(.fit)>.filters .segc{height:34px}
  body .page:not(.fit)>.filters .f:not(.nc):after{bottom:13px}
  body .page>.filters .dpb{height:34px;min-height:34px}
  .page .strip:not(.tight){margin-bottom:10px}
  .page .strip:not(.tight)>div{min-height:0;padding-block:8px}
  .page .sechead{margin-block:8px}
  .page.ini2 .hello{font-size:28px}
  .page.ini2 .ir:not(.ul){padding-block:6px}
  .page.ini2 .ir.ul{padding-block:7px}
}

/* Metas: os dois gráficos de baixo dividem a linha meio a meio (rótulos não se sobrepõem) */
@media (min-width:1201px) and (max-width:1700px){
  .page .fitbody.mz>.panel:nth-child(4){grid-column:1 / span 6!important}
  .page .fitbody.mz>.panel:nth-child(5){grid-column:7 / span 6!important}
}

/* 901–1200px (conteúdo < 940px): não dá para caber tudo numa tela; rola a página */
@media (min-width:901px) and (max-width:1200px){
  body .page.wrap.fit{height:auto;min-height:0}
  .page .fitbody.fz{flex:none;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:none;grid-auto-rows:270px}
  .page .fitbody.fz>.panel{grid-column:auto!important;grid-row:auto!important}
  .page .fitbody.mz{flex:none;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:none;grid-auto-rows:auto}
  .page .fitbody.mz>.panel{grid-column:1/-1!important;grid-row:auto!important;height:260px}
  .page .fitbody.mz>.panel.gp{grid-column:auto!important;height:220px}
  .page .strip.tight .v{font-size:18px;white-space:nowrap}
  .page .strip.tight>div{padding-right:6px}
  .page .strip.tight>div+div{padding-left:10px}
  .page .strip.tot .v,.page .strip:not(.tight) .v{font-size:21px}
  /* 7 KPIs viram 4 por linha */
  .page .strip:not(.tight):not(.tot){grid-auto-flow:row;grid-template-columns:repeat(4,minmax(0,1fr))}
  .page.ini2 .ih,.page.ini2 .ib{grid-template-columns:minmax(0,1fr)}
}
`;

// Computador: Gestão de pauta, Operação e Administração.
const CSS_OPERACAO = `
/* ops.css — Gestão de pauta, Operação e Administração no computador (menu lateral de 264px) */
@media (min-width:901px){
/* abas sempre abaixo do título: mesmo lugar em todas as telas */
.page .head .hl{flex-direction:column;align-items:flex-start;gap:8px}
/* usa a largura disponível (era 1240px) nas telas de pauta, operação e administração */
.page.wrap:has(.head .stabs [data-go^="pauta-"],.head .stabs [data-go^="operacao-"],.head .stabs [data-go="equipe-reativacao"],.head .stabs [data-go^="admin-"]){max-width:1600px;padding-inline:clamp(16px,2vw,32px)}

/* tabelas cabem na área útil: texto longo quebra, números e datas não */
.page .tw:has(table[data-tsk="plq"],table[data-tsk="ptq"]) table,.page .tw.lt table,.page:has(.re-g) .tw table{min-width:0}
.page .tw:has(table[data-tsk="plq"],table[data-tsk="ptq"]) :is(th,td),.page .tw.lt :is(th,td),.page:has(.re-g) .tw :is(th,td){padding:10px 8px;white-space:normal;vertical-align:middle;font-size:13px}
.page .tw:has(table[data-tsk="plq"],table[data-tsk="ptq"]) :is(th,td):first-child,.page .tw.lt :is(th,td):first-child,.page:has(.re-g) .tw :is(th,td):first-child{padding-left:14px}
.page .tw table[data-tsk="plq"] td:is(:nth-child(1),:nth-child(2),:nth-child(5)),.page .tw table[data-tsk="ptq"] td:is(:nth-child(1),:nth-child(4),:nth-child(5)),.page:has(.re-g) .tw td:is(:nth-child(2),:nth-child(5),:nth-child(6),:nth-child(7)),.page .tw.lt td:nth-child(n+4){white-space:nowrap}
.page .tw.lt td:first-child{overflow-wrap:break-word;min-width:210px}

/* Imóveis em pauta: situações e Exportar CSV na mesma faixa */
.page:has(table[data-tsk="ptq"]) .tabs{gap:2px}
.page:has(table[data-tsk="ptq"]) .tabs button{padding:6px 5px;font-size:13px;white-space:nowrap}
.page .tw table[data-tsk="ptq"] .tag{white-space:nowrap}

/* Roletas: cartão compacto */
.page>section.rol{padding:16px 18px}
.page>section.rol .nextbox{padding:10px 14px}
.page>section.rol .nextbox .next{font-size:22px;margin:2px 0}
.page>section.rol .list li{padding:5px 0;min-height:38px}
.page>section.rol .editbar{margin-top:0}
.page>section.rol .tools:empty{display:none}
.page>section.rol .list li.nx{margin-inline:0;padding-inline:6px}

/* Usuários: filtros e totais sem sobra de linha */
.page:has(#u-q) .filters .f{flex:1 1 150px;min-width:0;max-width:260px}
.page:has(#u-q) .filters .f :is(select,input){width:100%;min-width:0}
.page:has(#u-q) .strip{grid-template-columns:repeat(5,minmax(0,1fr))}
.page:has(#u-q) .strip>div{padding-block:12px}

/* Fila sorteada (check-in): em colunas, sem esticar na tela toda */
.page:has([data-sorteio])>ul.list{display:block;columns:260px 4;column-gap:28px}
.page:has([data-sorteio])>ul.list li{break-inside:avoid}

/* Gaveta de usuário: a seta fica dentro do campo */
.admdr .fg .f select{width:100%;max-width:none;min-width:0}

/* Reativação: campos de data lado a lado, histórico logo abaixo */
.re-g .re-pn{padding:18px 20px}
}

/* 901 a 1199px: tabelas mais densas para não cortar colunas */
@media (min-width:901px) and (max-width:1199px){
.page .tw:has(table[data-tsk="plq"],table[data-tsk="ptq"]) :is(th,td),.page:has(.re-g) .tw :is(th,td),.page .tw.lt :is(th,td){padding:8px 4px;font-size:12px}
.page .tw :is(th,td):first-child{padding-left:8px}
.page .tw table[data-tsk] td .tag{white-space:normal;padding-inline:6px}
}

/* telas com largura suficiente: duas colunas */
@media (min-width:1280px){
.page:has(>section.rol){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:16px;align-content:start}
.page:has(>section.rol)>*{grid-column:1/-1;min-width:0}
.page:has(>section.rol)>section.rol{grid-column:auto}
.page>section.rol .rolg{grid-template-columns:minmax(0,1fr)}
.page>section.rol .rolg{grid-template-rows:none}
.page>section.rol .rolg>*{grid-column:1/-1;grid-row:auto}

/* Imóveis em pauta: os dois blocos de filtro na mesma linha */
.page:has(table[data-tsk="ptq"]){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:12px;align-content:start}
.page:has(table[data-tsk="ptq"])>*{grid-column:1/-1;min-width:0}
.page:has(table[data-tsk="ptq"])>span{display:none}
.page:has(table[data-tsk="ptq"])>.filters{grid-column:auto;flex-wrap:nowrap}
.page:has(table[data-tsk="ptq"])>.filters .f{flex:1 1 0;min-width:0}
.page:has(table[data-tsk="ptq"])>.filters .f :is(select,input){width:100%;min-width:0}
.page:has(table[data-tsk="ptq"])>.filters .sp{display:none}
.page:has(table[data-tsk="ptq"])>.filters .lnk2{flex:none}

.re-g .form{grid-template-columns:repeat(3,minmax(0,1fr))}
}
`;

// Celular e tablet (até 900px).
const CSS_CELULAR = `
/* ===== Celular e tablet (até 900px). Desktop não é afetado. ===== */
@media(max-width:900px){
/* Toque: alvos de 44px */
.bl{min-height:44px;font-size:14px!important}
.panel .bll{max-height:440px}
.tsb,.att th button,.tw thead th button{min-height:44px}
.tw th:has(>button){padding-top:4px;padding-bottom:4px}
.pexp{width:44px;height:44px}
.filters select,.filters input,.editbar .f select,.editbar input{height:44px;min-height:44px}
.filters .lnk2,.atz .lnk2{min-height:44px}
.page .btn,.editbar .btn,.pgr .btn,.re-lk{min-height:44px}
.page .segc button{min-height:40px}
.tabs button{min-height:44px}

/* Texto mínimo 12px */
.g3 figcaption,:is(.ini2,.xb) .ev .col span,:is(.ini2,.xb) .ir .nm small,.page .novo{font-size:12px}
.page .d,.strip.tight .d{font-size:12px}
.gl{font-size:12px}
.cv{font-size:11px}

/* Abas, resumo de filtros */
.fsum{margin-bottom:12px}

/* Cabeçalho dos quadros: título usa a largura, legenda desce, botão ampliar fica no canto */
.ph{flex-wrap:wrap}
.ph h2{flex:1 1 0;min-width:0}
.ph .leg{order:3;flex:1 0 100%}
:is(.ini2,.xb) .panel .ph{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:8px;align-items:start}
:is(.ini2,.xb) .panel .ph>*{grid-column:1;min-width:0}
:is(.ini2,.xb) .panel .ph>.pexp{grid-column:2;grid-row:1 / span 2}

/* Gráficos de colunas com 7 ou mais grupos: rolam de lado em vez de sobrepor números e cortar nomes */
.panel .pb.chartbox:has(.cgr:nth-child(7)),.xb .chartbox:has(.cgr:nth-child(7)){overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;background:linear-gradient(90deg,#fff 30%,rgba(255,255,255,0)) left center/36px 100% no-repeat local,linear-gradient(270deg,#fff 30%,rgba(255,255,255,0)) right center/36px 100% no-repeat local,radial-gradient(farthest-side at 0 50%,rgba(0,0,0,.18),rgba(0,0,0,0)) left center/10px 100% no-repeat scroll,radial-gradient(farthest-side at 100% 50%,rgba(0,0,0,.18),rgba(0,0,0,0)) right center/10px 100% no-repeat scroll;background-color:#fff}
.cch:has(>.cgr:nth-child(7)) .cgr{flex:1 0 96px!important;min-width:96px}
.cch:has(>.cgr:nth-child(7)) .cgr:has(.cc1~.cc1){flex-basis:112px!important;min-width:112px}

/* Velocímetros: altura limitada */
.fitbody .panel.gp{min-height:0}
.g3{height:auto}
.g3 svg{flex:none;height:150px;max-width:100%}

/* Roletas */
.rol .next,.rol .nextbox .next{font-size:22px}
.rol .empty{padding:4px 0!important}
.rol{padding:14px 16px;margin-bottom:12px}
.rolg{row-gap:12px;gap:12px}
.editbar .f{flex:1 1 200px;min-width:0}
.editbar .f select{width:100%;min-width:0}
.editbar>.btn{flex:0 0 auto}

/* Paginação */
.pgr{flex-wrap:wrap;gap:8px}
.pgr>span:last-child{margin-left:auto}
.pgr .btn{white-space:nowrap}

/* Seta de lista não faz sentido em campo de busca */
.filters .f:has(input)::after{display:none}

/* Reativação: resultado logo depois do formulário; regras por último */
.re-g{display:flex;flex-direction:column;align-items:stretch;gap:12px}
.re-g>div:first-child{display:contents}
.re-g>div:first-child>.re-pn{order:1}
.re-g>div:first-child>.re-pn+.re-pn{order:3;margin-top:0!important}
.re-g>.re-stk{order:2}
.re-pn{padding:16px}
.re-seg{display:flex;width:100%;max-width:420px}
.re-seg .btn{flex:1;min-width:0;height:auto;line-height:1.25;padding:6px 8px}
.re-dt,.page .re-dt{height:44px}
.re-o{min-height:44px}
}

/* ===== Tablet (600 a 900px): usa a largura em duas colunas ===== */
@media(min-width:600px) and (max-width:900px){
.fitbody.fz,.fitbody.mz{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}
.fitbody.mz>.panel:not(.gp){grid-column:1 / -1!important}
.fitbody.fz>.panel{align-self:stretch}
.g3 svg{height:190px}
.page:has(>.rol){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:12px;align-content:start;align-items:start}
.page:has(>.rol)>*{grid-column:1 / -1;min-width:0}
.page:has(>.rol)>.rol{grid-column:auto}
/* indicadores: sem sobreposição de valores */
.strip:not(.tight){grid-template-columns:repeat(auto-fit,minmax(170px,1fr));overflow:hidden}
.strip:not(.tight)>div{padding:14px 12px!important;border-left:0!important;box-shadow:-1px 0 0 var(--line)}
.strip:not(.tight) .v{font-size:24px}
}

/* ===== Celular ===== */
@media(max-width:600px){
.filters select,.filters input,.editbar .f select,.editbar input,.re-dt{font-size:16px}
.filters{gap:8px;padding:10px 12px;margin-bottom:10px}
.strip>div:last-child:nth-child(odd){grid-column:1 / -1}
.strip{margin-bottom:20px}
.strip>div{min-height:0}
.stabs{gap:0}
.stabs button{padding-left:8px;padding-right:8px;font-size:13.5px}

/* Filtros em situação (pauta): uma linha que rola */
.page>.tabs{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.page>.tabs button{flex:none;white-space:nowrap;border-color:var(--line)}

/* Início: equipe em duas linhas (nome, valor, % / barra) */
:is(.ini2,.xb) .ir:not(.ul){grid-template-columns:minmax(0,1fr) auto 54px;column-gap:8px;row-gap:8px}
:is(.ini2,.xb) .ir:not(.ul) .pc2{justify-self:end}
.ini2 .panel{padding-left:14px;padding-right:14px}

/* Desempenho: 1ª coluna estreita para caberem números ao lado */
.att{min-width:0}
.att th,.att td{padding-left:8px;padding-right:8px}
.att td.name,.att thead tr:first-child th:first-child,.att tfoot td:first-child{width:132px;min-width:132px;max-width:132px;white-space:normal}
.att tr.atc td.name{padding-left:18px}
.att .atb{gap:4px;font-size:13px;min-height:44px;align-items:center;width:100%}
.att .atb>span{min-width:0;overflow-wrap:anywhere}
.att thead tr+tr th{max-width:120px;min-width:92px}
.att th button{white-space:normal;line-height:1.25}

/* Usuários: cada pessoa vira um cartão (tudo visível, sem rolar de lado) */
.tw.lt:has(tr[data-uedit]) table{display:block;width:100%;min-width:0!important}
.tw.lt:has(tr[data-uedit]) thead{display:block;overflow-x:auto;border-bottom:1px solid var(--line)}
.tw.lt:has(tr[data-uedit]) thead tr{display:flex;width:max-content}
.tw.lt:has(tr[data-uedit]) thead th{display:block;position:static;border:0;padding:0 12px;width:auto;min-width:0}
.tw.lt:has(tr[data-uedit]) tbody{display:block}
.tw.lt tr[data-uedit]{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;padding:10px 12px;border-bottom:1px solid var(--line)}
.tw.lt tr[data-uedit]>td{display:block;position:static;padding:0!important;border:0!important;background:transparent!important;width:auto;min-width:0;font-size:13px;white-space:normal}
.tw.lt tr[data-uedit]>td.name{flex:1 0 100%;font-size:14px;overflow-wrap:anywhere}
.tw.lt tr[data-uedit]>td:nth-child(n+3)::before{content:"· ";color:var(--g500)}
.tw.lt tr[data-uedit]>td:nth-child(4)::before{content:"· Telas: "}
.tw.lt tr[data-uedit]>td:nth-child(5)::before{content:"· Acesso: "}
.filters .atz{flex:1 1 100%;width:100%;justify-content:space-between;margin:0;grid-column:1 / -1}
.filters .atz small{white-space:nowrap}
.filters button[data-unew]{flex:1 1 100%;grid-column:1 / -1}

/* Reativação: datas lado a lado */
.re-pn .form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.re-pn .form>div:only-child{grid-column:1 / -1}
.re-pn .form>div{min-width:0}
}

/* Gráfico dos 6 meses: valor em duas linhas para não encostar no vizinho */
@media(max-width:480px){
:is(.ini2,.xb) .ev .col b{font-size:11px;white-space:normal;text-align:center;line-height:1.15;max-width:48px}
}

/* Ajustes finais de texto e toque */
@media(max-width:900px){
.page .cv,.xb .cv{font-size:11.5px}
.page .cc1 .cl,.xb .cc1 .cl{font-size:12px}
:is(.ini2,.xb) .ev .col small,.page .segc small{font-size:12px}
:is(.ini2,.xb) .ev .col b{font-size:11.5px}
.page .segc button{min-height:44px}
.att .atb{min-height:44px;align-items:center}
/* código do imóvel/venda: área de toque maior sem aumentar a linha */
.tw a.nl{position:relative}
.tw a.nl::after{content:"";position:absolute;inset:-14px -8px}
}
`;

export function aplicarUxTelas(html: string): string {
  const fim = "</body></html>";
  if (!html.endsWith(fim)) throw new Error("fim da página não encontrado");
  return html.slice(0, -fim.length) + "<style>" + CSS_DESKTOP + CSS_OPERACAO + CSS_CELULAR + "</style>" + fim;
}
