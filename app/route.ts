import { exigirSessao } from "@/lib/sessao";
import { lerEsboco, aplicarSessao } from "@/lib/esboco";
import { carregarDados, momentoDados, sincronizarDados } from "@/lib/dados";
import { aplicarExtras } from "@/lib/trocas-extra";
import { aplicarHist } from "@/lib/trocas-hist";
import { aplicarAdmin } from "@/lib/admin-extra";
import { aplicarPaginacaoUsuarios } from "@/lib/admin-paginacao";
import { aplicarOperacao, aplicarOperacaoDepois } from "@/lib/operacao-embed";
import { aplicarIntervalo } from "@/lib/operacao-intervalo";
import { idsBitrix } from "@/lib/bitrix-ids";
import { carregarUsuariosAdmin } from "@/lib/usuarios-admin";
import { aplicarPermissoes, restringirDados } from "@/lib/permissoes-cliente";
import { comAjusteCelular } from "@/lib/mobile-css";
import { aplicarUx } from "@/lib/trocas-ux";
import { aplicarMenuCelular } from "@/lib/mobile-nav";
import { aplicarMenuLateral } from "@/lib/menu-lateral";
import { marcarAbertura } from "@/lib/acesso";
import { aplicarRegistroTelas } from "@/lib/acesso-cliente";
import { aplicarProntos } from "@/lib/prontos";
import { comVendasTemporarias, iniciarTemporarias } from "@/lib/vendas-temp";
import { aplicarInicio } from "@/lib/inicio";
import { aplicarDetalhesVendas } from "@/lib/detalhes-vendas";
import { aplicarEquipeExtras } from "@/lib/equipe-extras";
import { aplicarEquipePauta } from "@/lib/equipe-pauta";
import { aplicarPermissaoPauta } from "@/lib/pauta-permissao";
import { aplicarEquipeAtivas } from "@/lib/equipe-ativas";
import { aplicarModeloColunas, modeloDe } from "@/lib/colunas-modelo";
import { aplicarExportarCsv } from "@/lib/exportar-csv";
import { aquecerNegocios } from "@/lib/negocios";
import { aplicarAtualizar } from "@/lib/atualizar";
import { aplicarOrdenarTabelas } from "@/lib/ordenar-tabelas";
import { aplicarUxTelas } from "@/lib/ux-telas";

/** Nome e ícone da aba: o título do esboço antigo fica depois e é ignorado pelo navegador. */
const CABECA = '<head><meta charset="utf-8">';
const ABA = '<title>Gestão Brognoli</title><link rel="icon" href="/icon.svg" type="image/svg+xml">';
function comAba(html: string): string {
  if (html.split(CABECA).length !== 2) throw new Error("cabeçalho da página não encontrado");
  return html.replace(CABECA, () => CABECA + ABA);
}

/** Só fora da produção: faixa fixa e título [DEV], para ninguém confundir os ambientes. */
function comFaixaDev(html: string): string {
  if (process.env.VERCEL_ENV === "production") return html;
  const fim = "</body></html>";
  if (!html.endsWith(fim)) throw new Error("fim da página não encontrado");
  const faixa =
    '<style>@media(min-width:901px){.faixa-dev{left:264px!important}}</style><div class="faixa-dev" style="position:fixed;left:0;right:0;bottom:0;z-index:2000;background:#FDC10C;color:#3B3B3B;font:600 12px Albert Sans,sans-serif;text-align:center;padding:4px 8px;pointer-events:none">AMBIENTE DE DESENVOLVIMENTO — não é a versão em uso</div>';
  return html.replace("<title>Gestão Brognoli</title>", "<title>[DEV] Gestão Brognoli</title>").slice(0, -fim.length) + faixa + fim;
}

export const dynamic = "force-dynamic";
export const maxDuration = 120; // a renovação dos dados na Nekt roda depois da resposta

/** A aplicação: a última versão validada do esboço, atrás do login. */
export async function GET(req: Request) {
  const { perfil, permissoes } = await exigirSessao();
  if (permissoes["equipe-desempenho"] === true) aquecerNegocios(); // deixa os negócios por corretor prontos antes de alguém abrir a tela
  await marcarAbertura(perfil.id); // registra o acesso de quem já estava com a sessão aberta
  try {
    if (new URL(req.url).searchParams.has("atz")) await sincronizarDados(); // veio do botão: usa a cópia mais nova do banco
    // As idas ao banco independentes andam juntas (cada uma custa uma viagem de rede): usuários do admin, vendas temporárias e dados.
    const usuariosP = perfil.admin ? carregarUsuariosAdmin() : Promise.resolve([]);
    const temporariasP = iniciarTemporarias(perfil);
    const [usuarios, dadosBase] = await Promise.all([usuariosP, carregarDados(perfil)]);
    const dados = restringirDados(await comVendasTemporarias(dadosBase, perfil, temporariasP), permissoes);
    if (permissoes["operacao-roletas"] || permissoes["operacao-checkin"]) {
      const ids = await idsBitrix(); // ID do Bitrix de cada corretor, para o check-in manual e para casar a fila das roletas
      for (const c of dados.cors) { const u = ids.get(c.nome + "|" + c.team); if (u && !c.ina) (c as { u?: string }).u = u; } // só o cadastro de hoje (equipe do perfil/organograma); o que nasce de venda não recebe ID
    }
    if (permissoes["equipe-desempenho"] !== true) delete dados.cm; // comissões por venda: só para quem vê o Desempenho
    const emDados = await momentoDados();
    const html = comFaixaDev(aplicarUxTelas(aplicarOrdenarTabelas(aplicarAtualizar(aplicarProntos(aplicarMenuLateral(aplicarMenuCelular(aplicarUx(comAjusteCelular(
      aplicarRegistroTelas(
        comAba(
          aplicarModeloColunas(aplicarExportarCsv(aplicarEquipeAtivas(aplicarPermissaoPauta(aplicarEquipePauta(aplicarEquipeExtras(aplicarDetalhesVendas(aplicarInicio(
            aplicarPermissoes(
              aplicarPaginacaoUsuarios(aplicarAdmin(aplicarHist(aplicarExtras(aplicarOperacaoDepois(aplicarSessao(aplicarIntervalo(aplicarOperacao(await lerEsboco())), perfil, dados)))), usuarios)),
              permissoes,
            ),
          ))))))), modeloDe(permissoes)),
        ),
      ),
    ))))), emDados))));
    return new Response(html, {
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store" },
    });
  } catch {
    return new Response("Não foi possível carregar o painel. Avise a INTEGRA.", { status: 500 });
  }
}
