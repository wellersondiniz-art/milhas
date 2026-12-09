// O letreiro da tela inicial só mostra programas e lojas que existem nos dados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const ler = async (c) => readFile(new URL(`../${c}`, import.meta.url), 'utf8');
const lista = (x, chave) => (Array.isArray(x) ? x : x[chave]);

test('cada nome do letreiro está em dados/programas.json ou dados/lojas.json', async () => {
  const html = await ler('site/index.html');
  const programas = lista(JSON.parse(await ler('dados/programas.json')), 'programas');
  const lojas = lista(JSON.parse(await ler('dados/lojas.json')), 'lojas');
  const nomes = new Set([...programas, ...lojas].map((r) => r.nome));
  const listas = [...html.matchAll(/<ul class="letreiro__lista"( aria-hidden="true")?>(.*?)<\/ul>/g)];
  assert.equal(listas.length, 2, 'uma lista para ler e uma cópia escondida que fecha o laço');
  assert.equal(listas[0][1], undefined, 'a primeira lista é a que o leitor de tela lê');
  assert.equal(listas[1][1], ' aria-hidden="true"');
  assert.equal(listas[0][2], listas[1][2], 'a cópia é igual à original');
  const itens = [...listas[0][2].matchAll(/<li class="letreiro__item">([^<]+)<\/li>/g)].map((m) => m[1]);
  assert.ok(itens.length >= 6);
  for (const nome of itens) assert.ok(nomes.has(nome), `"${nome}" não está nos dados`);
});
