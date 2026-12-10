// Tela "Quanto rende abastecer": leitura dos campos e textos dos cards.
// Funções puras. Nenhuma conta de pontos é feita aqui: tudo vem do motor
// (calcularAbastecimento). Aqui só se lê o que a pessoa digitou e se escolhem
// as palavras.

import { LITROS_MAXIMOS_ML, formatarLitros, formatarPrecoLitro } from '../motor/index.js';

/**
 * Litros digitados → mililitros (inteiro). Aceita "40", "40,5", "40.5" e até
 * 3 casas depois da vírgula. Devolve { ml, erro }: ml null quando vazio ou inválido.
 */
export function lerLitros(texto) {
  const limpo = String(texto ?? '').replace(/\s/g, '').replace(/l(itros?)?$/i, '');
  if (!limpo) return { ml: null, erro: 'Digite quantos litros você vai abastecer.' };
  const m = /^(\d{1,9})(?:[,.](\d{1,3}))?$/.exec(limpo);
  if (!m) return { ml: null, erro: 'Use só números e, se precisar, vírgula. Por exemplo: 40 ou 40,5.' };
  const ml = Number(m[1]) * 1000 + Number((m[2] ?? '').padEnd(3, '0'));
  if (ml === 0) return { ml: null, erro: 'A quantidade precisa ser maior que zero.' };
  if (ml > LITROS_MAXIMOS_ML) return { ml: null, erro: `O máximo é ${formatarLitros(LITROS_MAXIMOS_ML)}.` };
  return { ml, erro: '' };
}

// Faixa em que um preço de litro (ou m³ de GNV) faz sentido no Brasil. Fora
// dela, é quase certo erro de digitação (vírgula no lugar errado): avisamos e
// não calculamos. Em milésimos de real.
export const PRECO_PLAUSIVEL_MIN = 1_000; // R$ 1,000
export const PRECO_PLAUSIVEL_MAX = 20_000; // R$ 20,000

/**
 * Preço do litro digitado → milésimos de real (inteiro), como na bomba.
 * Aceita vírgula ou ponto e até 3 casas: "6,29", "6.29", "6,299", "R$ 6,29", "6".
 * Devolve { milesimos, erro }: milesimos null quando vazio (o preço é opcional)
 * ou inválido; erro '' quando está tudo certo.
 */
export function lerPreco(texto) {
  const limpo = String(texto ?? '').replace(/\s/g, '').replace(/^R\$/i, '');
  if (!limpo) return { milesimos: null, erro: '' };
  const m = /^(\d{1,6})(?:[,.](\d{0,3}))?$/.exec(limpo);
  if (!m) return { milesimos: null, erro: 'Use só números e vírgula, como na bomba. Por exemplo: 6,29.' };
  const milesimos = Number(m[1]) * 1000 + Number((m[2] ?? '').padEnd(3, '0'));
  if (milesimos === 0) return { milesimos: null, erro: '' };
  const faixa = `o litro costuma custar entre R$ ${PRECO_PLAUSIVEL_MIN / 1000},00 e R$ ${PRECO_PLAUSIVEL_MAX / 1000},00`;
  if (milesimos < PRECO_PLAUSIVEL_MIN) {
    return { milesimos: null, erro: `${formatarPreco(milesimos)} o litro parece baixo demais: ${faixa}. Confira a vírgula.` };
  }
  if (milesimos > PRECO_PLAUSIVEL_MAX) {
    // Quem digitou "6299" pensando em R$ 6,299 ganha a sugestão pronta.
    const semVirgula = m[2] === undefined && milesimos / 1000 >= PRECO_PLAUSIVEL_MIN && milesimos / 1000 <= PRECO_PLAUSIVEL_MAX;
    const dica = semVirgula ? ` Se for ${formatarPrecoLitro(milesimos / 1000)}, digite com vírgula: ${formatarPrecoLitro(milesimos / 1000).replace(/^R\$ /, '')}.` : ' Confira a vírgula.';
    return { milesimos: null, erro: `${formatarPreco(milesimos)} o litro parece alto demais: ${faixa}.${dica}` };
  }
  return { milesimos, erro: '' };
}

/** R$ com 3 casas, aceitando valores acima do máximo do motor (só para a mensagem de erro). */
function formatarPreco(milesimos) {
  const reais = Math.floor(milesimos / 1000).toLocaleString('pt-BR');
  return `R$ ${reais},${String(milesimos % 1000).padStart(3, '0')}`;
}

function nomeNoMeio(nome) {
  return /^[A-Z]{2}/.test(nome) ? nome : nome[0].toLowerCase() + nome.slice(1);
}

/** Título do resultado: "40 litros de gasolina comum" ou "R$ 200,00 de etanol comum, na Shell". */
export function tituloDoAbastecimento(resumo, nomeRede) {
  const quanto = resumo.informado === 'litros' ? resumo.litros_texto : resumo.reais_texto;
  return `${quanto} de ${nomeNoMeio(resumo.combustivel.nome)}${nomeRede ? `, nos postos ${nomeRede}` : ''}`;
}

/** Frase "abasteça assim": rede, programa do posto e cartão. */
export function fraseDoAbastecimento(jeito) {
  const cartao = jeito.cartao?.nome;
  if (jeito.tipo === 'combustivel') {
    const base = `Abasteça nos postos ${jeito.rede.nome} usando o ${jeito.programa_do_posto.nome}`;
    return cartao ? `${base} e pague com o cartão ${cartao}.` : `${base}.`;
  }
  const onde = jeito.rede ? `nos postos ${jeito.rede.nome}` : 'em qualquer posto';
  if (cartao) return `Abasteça ${onde} e pague com o cartão ${cartao}. Os pontos vão para o ${jeito.programa.nome}.`;
  return 'Sem programa do posto e sem cartão, este abastecimento não rende pontos.';
}

/** Linha da validade: regra do programa ou só o cartão. */
export function textoValidadeDoAbastecimento(jeito) {
  if (jeito.validade_da_regra) return `Validade da regra: ${jeito.validade_da_regra.texto}`;
  return 'Sem programa do posto: são só os pontos de sempre do cartão.';
}

/** O que fazer antes de abastecer: condições, prazo e validade dos pontos. */
export function textosAntesDeAbastecer(jeito) {
  const fazer = [...jeito.condicoes_a_cumprir];
  if (jeito.prazo_de_credito?.texto) fazer.push(jeito.prazo_de_credito.texto);
  if (jeito.validade_dos_pontos?.texto) fazer.push(jeito.validade_dos_pontos.texto);
  return fazer;
}

function pontos(texto) {
  return texto === '1' ? '1 ponto' : `${texto} pontos`;
}

/** Frase curta para o leitor de tela quando o resultado fica pronto. */
export function anuncioDoAbastecimento(resultado, titulo) {
  const [melhor] = resultado.jeitos;
  if (!melhor) {
    return resultado.falta_preco.length
      ? `Resultado para ${titulo}: informe o preço do litro para calcular.`
      : `Resultado para ${titulo}: nenhum jeito de ganhar pontos encontrado.`;
  }
  const numero = melhor.valor_estimado_em_reais && melhor.total_pontos > 0
    ? `${melhor.valor_estimado_em_reais.texto} em pontos (${pontos(melhor.total_pontos_texto)})`
    : melhor.total_pontos > 0 ? pontos(melhor.total_pontos_texto) : 'nenhum ponto';
  const outros = resultado.jeitos.length > 1
    ? ` Há mais ${resultado.jeitos.length - 1} ${resultado.jeitos.length === 2 ? 'jeito' : 'jeitos'} logo abaixo.`
    : '';
  return `Resultado para ${titulo}. O melhor jeito rende ${numero}. ${fraseDoAbastecimento(melhor)}${outros}`;
}
