import assert from "node:assert/strict";
import { test } from "node:test";
import { avisoDaBranch, ordemDeIntegracao } from "./integrar.mjs";

const pr = (numero, extra = {}) => ({
  number: numero,
  headRefName: `ramo-${numero}`,
  isCrossRepository: false,
  author: { login: "GiovaneGrandi", is_bot: false },
  ...extra,
});

test("junta do PR mais novo para o mais antigo", () => {
  const ordem = ordemDeIntegracao([pr(15), pr(22), pr(18)]);
  assert.deepEqual(
    ordem.map((p) => p.number),
    [22, 18, 15],
  );
});

test("deixa de fora os PRs de robôs, como o Dependabot", () => {
  const robo = pr(13, { author: { login: "app/dependabot", is_bot: true } });
  assert.deepEqual(
    ordemDeIntegracao([pr(15), robo]).map((p) => p.number),
    [15],
  );
});

test("deixa de fora PRs vindos de fora do repositório", () => {
  const defora = pr(30, { isCrossRepository: true });
  assert.deepEqual(
    ordemDeIntegracao([pr(15), defora]).map((p) => p.number),
    [15],
  );
});

test("avisa quando a branch da pasta de trabalho não está na versão aberta", () => {
  const aviso = avisoDaBranch({ branch: "dobravel/fold8-ultra", incluida: false });
  assert.match(aviso, /dobravel\/fold8-ultra/);
  assert.match(aviso, /aqui/);
});

test("não avisa quando a branch entrou, ou sem branch nenhuma", () => {
  assert.equal(avisoDaBranch({ branch: "main", incluida: true }), null);
  assert.equal(avisoDaBranch({ branch: "", incluida: false }), null);
});
