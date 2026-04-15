/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Question } from './types';

export const PERGUNTAS: Question[] = [
  { id: 'q1', cat: '📋 Gestão Financeira', texto: 'Eu tenho uma conta corrente bancária em meu nome para pagar contas.', tipo: 'simNao' },
  { id: 'q2', cat: '📋 Gestão Financeira', texto: 'Eu tenho dinheiro suficiente a cada mês para pagar meu aluguel/financiamento imobiliário e outras despesas domésticas.', tipo: 'likert' },
  { id: 'q3', cat: '📋 Gestão Financeira', texto: 'Eu tenho dinheiro suficiente para pagar uma emergência, como um conserto inesperado de carro.', tipo: 'likert' },
  { id: 'q4', cat: '📋 Gestão Financeira', texto: 'Eu tenho metas financeiras escritas, com uma data e custo em R$ (por exemplo, R$100.000 para um carro em quatro anos).', tipo: 'likert' },
  { id: 'q5', cat: '📋 Gestão Financeira', texto: 'Eu tenho um plano escrito (orçamento) para gastar e/ou economizar meu dinheiro.', tipo: 'likert' },
  { id: 'q6', cat: '📋 Gestão Financeira', texto: 'Eu mantenho registros financeiros organizados e consigo encontrar documentos importantes facilmente.', tipo: 'likert' },
  { id: 'q7', cat: '📋 Gestão Financeira', texto: 'Eu conheço minha alíquota de imposto de renda (por exemplo, 15%, 27,5%).', tipo: 'likert' },
  { id: 'q8', cat: '📋 Gestão Financeira', texto: 'Eu calculo meu patrimônio líquido (ativos menos dívidas) anualmente.', tipo: 'likert' },
  { id: 'q9', cat: '💰 Poupança / Investimento', texto: 'Eu economizo regularmente para metas financeiras de longo prazo, como educação para meus filhos, uma casa nova, uma viagem especial ou aposentadoria.', tipo: 'likert' },
  { id: 'q10', cat: '💰 Poupança / Investimento', texto: 'Eu tenho pelo menos três meses de despesas reservadas em uma conta de fácil acesso (por exemplo, caderneta de poupança ou tesouro direto).', tipo: 'likert' },
  { id: 'q11', cat: '💰 Poupança / Investimento', texto: 'Eu aumento minhas economias quando recebo uma renda extra, aumento salarial, adicional de férias ou 13º salário.', tipo: 'likert' },
  { id: 'q12', cat: '💰 Poupança / Investimento', texto: 'Eu tenho uma conta de investimento pessoal para aposentadoria.', tipo: 'simNao' },
  { id: 'q13', cat: '💰 Poupança / Investimento', texto: 'Eu tenho dinheiro distribuído por mais de um tipo de investimento (por exemplo, ações, renda fixa, fundos, CDBs).', tipo: 'likert' },
  { id: 'q14', cat: '💰 Poupança / Investimento', texto: 'O rendimento líquido após os impostos de minhas economias e investimentos é maior do que a taxa de inflação.', tipo: 'likert' },
  { id: 'q15', cat: '🛡️ Seguro & Patrimônio', texto: 'Eu tenho seguro para cobrir despesas inesperadas "grandes", como uma conta de internação hospitalar ou invalidez temporária/permanente.', tipo: 'likert' },
  { id: 'q16', cat: '💳 Crédito', texto: 'Menos de 20% do meu salário líquido mensal vai para meus cartões de crédito, empréstimos estudantis e pagamentos de carro.', tipo: 'likert' },
  { id: 'q17', cat: '💳 Crédito', texto: 'Eu pago as contas do cartão de crédito integralmente para evitar cobranças de juros.', tipo: 'likert' },
  { id: 'q18', cat: '🛒 Compras', texto: 'Eu comparo preços para grandes compras, verificando pelo menos três fontes.', tipo: 'likert' },
  { id: 'q19', cat: '🛒 Compras', texto: 'Eu evito compras por impulso e não uso compras como forma de recreação.', tipo: 'likert' },
];

export const BANDS = [
  { min: 0, max: 20, emoji: '😟', label: 'Atenção urgente', desc: 'Você precisa de muita ajuda — mas não se desespere. Nunca é tarde para agir e transformar suas finanças.', color: 'bg-red-50 text-red-700 border-red-200' },
  { min: 21, max: 40, emoji: '😐', label: 'Risco de dificuldades', desc: 'Você está caminhando para dificuldades financeiras. Agora é a hora de agir para reverter a tendência.', color: 'bg-orange-50 text-orange-700 border-orange-200' },
  { min: 41, max: 60, emoji: '🙂', label: 'Resultado razoável', desc: 'Você está fazendo um trabalho razoável na administração de suas finanças e deu alguns passos na direção certa.', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { min: 61, max: 80, emoji: '😊', label: 'Bom trabalho!', desc: 'Você está acima da média na administração de suas finanças. Continue aprimorando seus hábitos!', color: 'bg-green-50 text-green-700 border-green-200' },
  { min: 81, max: 95, emoji: '🌟', label: 'Excelente forma!', desc: 'Você está em excelente forma financeira. Continue com o bom trabalho — você é uma referência!', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
];

export const EMAIL_SOF = "sof.financas.ufmg@gmail.com";
export const ENDERECO_SALA = "Sala 4122 – Faculdade de Ciências Econômicas da UFMG (FACE), Av. Pres. Antônio Carlos, 6627 – Pampulha – Belo Horizonte";
export const LINK_MAPA = "https://www.google.com.br/maps/place/Faculdade+de+Ci%C3%AAncias+Econ%C3%B4micas+da+UFMG/@-19.867945,-43.9655384,17z/data=!4m6!3m5!1s0xa690f52908c74f:0x44b3eddafd6d928c!8m2!3d-19.867677!4d-43.9629001!16s%2Fg%2F1vcjnh5b?entry=ttu&g_ep=EgoyMDI2MDQxMi4wIKXMDSoASAFQAw%3D%3D";
