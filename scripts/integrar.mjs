// Monta, numa pasta à parte, o projeto como um todo: a main com todos os PRs abertos juntos.
// É essa pasta que os scripts testar-no-emulador entregam ao emulador, para o app mostrar todas
// as mudanças, e não só as da branch em uso na pasta de trabalho, que não é tocada.
//
//   node scripts/integrar.mjs   prepara a pasta e imprime PASTA=<caminho> (relatório no stderr)
//
// A pasta é um git worktree deste repositório, refeito a cada vez a partir da origin/main. Os PRs
// entram do mais novo para o mais antigo: um PR empilhado sobre outro já traz o de baixo, e a
// mudança mais recente prevalece. O PR que conflitar com o que já entrou fica de fora, com aviso.
// Ficam de fora também os PRs de robôs (Dependabot) e os vindos de fora do repositório, que é
// público: código de terceiros não roda nesta máquina sem alguém revisar. Nada daqui é enviado ao
// GitHub: os commits de junção só existem nesta pasta.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
// Mesmo comprimento de "BookWorm": um caminho mais longo esbarra no limite de 260 caracteres do
// Windows na compilação nativa.
const PASTA = resolve(process.env.BOOKWORM_PASTA_TODOS ?? join(RAIZ, "..", "bw-todos"));

/** Os PRs que entram, na ordem em que entram. */
export function ordemDeIntegracao(prs) {
  return prs
    .filter((pr) => !pr.author?.is_bot && !pr.isCrossRepository)
    .sort((a, b) => b.number - a.number);
}

/**
 * Sem este aviso, quem abre o emulador para ver a própria branch, ainda sem PR, vê a versão antiga
 * e conclui que a mudança não funciona.
 */
export function avisoDaBranch({ branch, incluida }) {
  if (!branch || incluida) return null;
  return `[!] A branch ${branch} NÃO está nesta versão: ela não tem PR aberto, ou tem commits que ainda não subiram.\n    Para vê-la no emulador, rode o mesmo atalho com "aqui" no fim.`;
}

const avisar = (texto) => console.error(texto);

function rodar(programa, args, cwd = RAIZ) {
  return spawnSync(programa, args, { cwd, encoding: "utf8" });
}

// Os commits de junção levam um autor próprio: não dependem da identidade de quem roda e não se
// confundem com trabalho de alguém.
const naPasta = (...args) =>
  rodar("git", ["-C", PASTA, "-c", "user.name=BookWorm", "-c", "user.email=integracao@bookworm.local", ...args]);

const mesmoCaminho = (a, b) =>
  resolve(a).replace(/\\/g, "/").toLowerCase() === resolve(b).replace(/\\/g, "/").toLowerCase();

function prepararPasta() {
  if (!existsSync(PASTA)) {
    const r = rodar("git", ["worktree", "add", "--detach", PASTA, "origin/main"]);
    if (r.status !== 0) throw new Error(`não deu para criar ${PASTA}:\n${r.stderr}`);
    return;
  }
  // Só refaz a pasta se ela for um worktree deste repositório: nunca apaga uma pasta qualquer.
  const lista = rodar("git", ["worktree", "list", "--porcelain"]).stdout;
  const nossa = lista
    .split("\n")
    .filter((linha) => linha.startsWith("worktree "))
    .some((linha) => mesmoCaminho(linha.slice("worktree ".length), PASTA));
  if (!nossa) throw new Error(`${PASTA} existe e não é a pasta de integração. Mova-a ou apague-a.`);
  naPasta("merge", "--abort");
  const r = naPasta("reset", "--hard", "--quiet", "origin/main");
  if (r.status !== 0) throw new Error(`não deu para voltar ${PASTA} à main:\n${r.stderr}`);
}

function prsAbertos() {
  const r = rodar("gh", [
    "pr",
    "list",
    "--state",
    "open",
    "--limit",
    "100",
    "--json",
    "number,title,headRefName,isCrossRepository,author",
  ]);
  if (r.status !== 0) {
    avisar("[!] Não deu para listar os PRs abertos (o gh está instalado e logado?). Segue só a main.");
    return [];
  }
  return JSON.parse(r.stdout);
}

function juntar(pr) {
  const ramo = `origin/${pr.headRefName}`;
  if (rodar("git", ["rev-parse", "--verify", "--quiet", ramo]).status !== 0) {
    return { entrou: false, motivo: "a branch não foi baixada" };
  }
  if (naPasta("merge-base", "--is-ancestor", ramo, "HEAD").status === 0) {
    return { entrou: true, motivo: "já vinha num PR acima" };
  }
  const r = naPasta("merge", "--no-ff", "--no-edit", "-m", `Junta #${pr.number}: ${pr.title}`, ramo);
  if (r.status === 0) return { entrou: true };
  const conflitos = naPasta("diff", "--name-only", "--diff-filter=U").stdout.trim().split("\n");
  naPasta("merge", "--abort");
  const mostrar = conflitos.slice(0, 3).join(", ") + (conflitos.length > 3 ? "…" : "");
  return { entrou: false, motivo: `conflita com o que já entrou (${mostrar})` };
}

function principal() {
  if (rodar("git", ["fetch", "--quiet", "--prune", "origin"]).status !== 0) {
    avisar("[!] Sem acesso ao GitHub: segue com o que já estava baixado.");
  }
  prepararPasta();
  const prs = ordemDeIntegracao(prsAbertos());
  const fora = [];
  for (const pr of prs) {
    const { entrou, motivo } = juntar(pr);
    if (entrou) avisar(`    + #${pr.number} ${pr.title}${motivo ? ` (${motivo})` : ""}`);
    else fora.push(`    - #${pr.number} ${pr.title}: ${motivo}`);
  }
  if (fora.length > 0) {
    avisar("    Ficaram de fora:");
    for (const linha of fora) avisar(linha);
  }
  const branch = rodar("git", ["branch", "--show-current"]).stdout.trim();
  const ponta = rodar("git", ["rev-parse", "HEAD"]).stdout.trim();
  const incluida = naPasta("merge-base", "--is-ancestor", ponta, "HEAD").status === 0;
  const aviso = avisoDaBranch({ branch, incluida });
  if (aviso) avisar(aviso);
  console.log(`PASTA=${PASTA}`);
}

if (process.argv[1] && mesmoCaminho(process.argv[1], fileURLToPath(import.meta.url))) {
  try {
    principal();
  } catch (erro) {
    avisar(`[x] ${erro.message}`);
    process.exit(1);
  }
}
