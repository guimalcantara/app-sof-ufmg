/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useState, useEffect } from 'react';
import { QuizResult, UserData } from '../types';
import { PERGUNTAS, BANDS } from '../constants';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { RefreshCcw, Calendar, ArrowRight, Mail, MapPin, CheckCircle2, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import ReactConfetti from 'react-confetti';
import Scheduling from './Scheduling';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { dataService } from '../services/dataService';
import Logo from './Logo';

interface ResultsProps {
  result: QuizResult;
  userData: UserData;
  onRestart: () => void;
}

export default function Results({ result, userData, onRestart }: ResultsProps) {
  const [showScheduling, setShowScheduling] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  const band = useMemo(() => {
    return BANDS.find(b => result.total >= b.min && result.total <= b.max) || BANDS[0];
  }, [result.total]);

  const categories = useMemo(() => {
    return Object.entries(result.categories).map(([name, data]) => ({
      name: name,
      displayName: name.split(' ').slice(1).join(' '),
      ...data
    }));
  }, [result.categories]);

  const attentionItems = useMemo(() => {
    return PERGUNTAS.map(p => ({
      ...p,
      score: result.respostas[p.id] || 0
    })).filter(item => item.score <= 3);
  }, [result.respostas]);

  const analysisByGroup = useMemo(() => {
    const groups: Record<string, any[]> = {};
    PERGUNTAS.forEach(p => {
      if (!groups[p.cat]) groups[p.cat] = [];
      groups[p.cat].push({
        ...p,
        score: result.respostas[p.id] || 0
      });
    });
    return groups;
  }, [result.respostas]);

  const toggleGroup = (cat: string) => {
    setExpandedGroups(prev => ({ ...prev, [cat]: !prev[cat] }));
  };

  return (
    <div className="min-h-screen bg-[#fcfcfc] pb-24">
      {result.total >= 61 && <ReactConfetti recycle={false} numberOfPieces={200} gravity={0.1} />}
      
      {/* Header */}
      <div className="bg-white border-b border-[#f0f0f0] px-6 py-8 flex flex-col items-center space-y-6">
        <Logo size="md" />
        <div className="flex items-center gap-2 px-3 py-1 bg-secondary/10 text-secondary rounded-full text-[10px] font-bold uppercase tracking-widest">
          <CheckCircle2 className="w-3 h-3" />
          Avaliação Concluída
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-12 space-y-16">
        {/* Hero Score Section */}
        <section className="text-center space-y-8">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="inline-block"
          >
            <div className="relative">
              <div className="text-[100px] md:text-[140px] font-black tracking-tighter leading-none text-[#1a1a1a]">
                {result.total}
              </div>
              <div className="absolute -top-2 -right-6 text-4xl md:text-5xl">{band.emoji}</div>
            </div>
            <div className="text-[10px] font-bold uppercase tracking-[0.4em] text-[#999999] mt-2">
              Índice de Aptidão Financeira
            </div>
          </motion.div>

          <div className="max-w-xl mx-auto space-y-4">
            <h2 className="text-3xl font-bold text-[#1a1a1a]">
              {band.label}
            </h2>
            <p className="text-base text-[#666666] leading-relaxed">
              {band.desc}
            </p>
          </div>
        </section>

        {/* Categories Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-8 bg-white p-8 rounded-[32px] border border-[#f0f0f0] shadow-sm">
            <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#999999]">
              Desempenho por Área
            </h3>
            <div className="space-y-8">
              {categories.map((cat) => (
                <div key={cat.name} className="space-y-3">
                  <div className="flex justify-between items-end">
                    <span className="text-sm font-bold text-[#1a1a1a]">{cat.displayName}</span>
                    <span className="text-xs font-bold text-primary">{cat.pct}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-[#f8f9fa] rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${cat.pct}%` }}
                      className="h-full bg-primary"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-8 bg-white p-8 rounded-[32px] border border-[#f0f0f0] shadow-sm">
            <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#999999]">
              Níveis de Aptidão
            </h3>
            <div className="space-y-3">
              {BANDS.map((b) => {
                const isActive = b.label === band.label;
                return (
                  <div 
                    key={b.label}
                    className={cn(
                      "flex items-center justify-between p-3 rounded-xl border transition-all",
                      isActive 
                        ? "bg-primary text-white border-primary shadow-lg scale-[1.02]" 
                        : "bg-[#f8f9fa] text-[#999999] border-transparent opacity-60"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-lg">{b.emoji}</span>
                      <span className="text-[10px] font-bold uppercase tracking-wider">{b.label}</span>
                    </div>
                    <span className="text-[10px] font-mono font-bold">{b.min}-{b.max} pts</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Items that deserve attention */}
        <section className="space-y-8">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-[#1a1a1a]">Itens que merecem atenção</h3>
              <p className="text-xs text-[#999999] font-medium">Pontos críticos identificados em sua gestão financeira (nota ≤ 3).</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {attentionItems.length > 0 ? (
              attentionItems.map((item) => (
                <div key={item.id} className="p-5 bg-white border border-red-100 rounded-2xl flex gap-4 items-start shadow-sm">
                  <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center font-bold text-sm shrink-0">
                    {item.score}
                  </div>
                  <p className="text-xs text-[#666666] leading-relaxed font-medium">
                    {item.texto}
                  </p>
                </div>
              ))
            ) : (
              <div className="col-span-full p-8 bg-emerald-50 border border-emerald-100 rounded-[32px] text-center">
                <p className="text-emerald-700 font-bold text-sm">✅ Nenhum item com pontuação crítica. Parabéns!</p>
              </div>
            )}
          </div>
        </section>

        {/* Detailed Analysis */}
        <section className="space-y-8">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
              <Mail className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-[#1a1a1a]">Análise por Grupo</h3>
              <p className="text-xs text-[#999999] font-medium">Veja o detalhamento de cada resposta fornecida no diagnóstico.</p>
            </div>
          </div>

          <div className="space-y-4">
            {Object.entries(analysisByGroup).map(([cat, items]) => {
              const isExpanded = expandedGroups[cat];
              const catData = result.categories[cat];
              return (
                <div key={cat} className="bg-white border border-[#f0f0f0] rounded-[32px] overflow-hidden shadow-sm">
                  <button 
                    onClick={() => toggleGroup(cat)}
                    className="w-full p-6 flex items-center justify-between hover:bg-[#f8f9fa] transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <span className="text-lg">{cat.split(' ')[0]}</span>
                      <div className="text-left">
                        <h4 className="font-bold text-[#1a1a1a]">{cat.split(' ').slice(1).join(' ')}</h4>
                        <p className="text-[10px] font-bold text-primary uppercase tracking-widest">
                          {catData.soma} / {catData.totalPerguntas * 5} pts ({catData.pct}%)
                        </p>
                      </div>
                    </div>
                    {isExpanded ? <ChevronUp className="w-5 h-5 text-[#999999]" /> : <ChevronDown className="w-5 h-5 text-[#999999]" />}
                  </button>
                  
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div 
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="border-t border-[#f0f0f0]"
                      >
                        <div className="p-6 space-y-3">
                          {items.map((item, idx) => (
                            <div 
                              key={item.id} 
                              className={cn(
                                "flex items-center justify-between p-4 rounded-2xl transition-all",
                                item.score <= 3 ? "bg-red-50/50 border border-red-100" : "bg-[#f8f9fa] border border-transparent"
                              )}
                            >
                              <div className="flex gap-4 items-start">
                                <span className="text-[10px] font-bold text-[#999999] mt-0.5">{idx + 1}.</span>
                                <div className="space-y-1">
                                  <p className="text-xs text-[#666666] font-medium leading-relaxed">{item.texto}</p>
                                  {item.score <= 3 && (
                                    <p className="text-[9px] font-bold text-red-500 uppercase tracking-widest">
                                      ⚠ Ação recomendada para melhorar suas finanças
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className={cn(
                                "w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm shrink-0 ml-4",
                                item.score <= 3 ? "bg-red-100 text-red-600" : "bg-white text-primary shadow-sm"
                              )}>
                                {item.score}
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>

        {/* Next Steps */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="flex gap-4 p-8 rounded-[32px] bg-white border border-[#f0f0f0] shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-primary/5 flex items-center justify-center shrink-0">
              <Mail className="w-6 h-6 text-primary" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-bold text-[#1a1a1a]">Análise Disponível</h4>
              <p className="text-xs text-[#666666] leading-relaxed">
                Você pode revisar seu diagnóstico detalhado acima a qualquer momento nesta tela.
              </p>
            </div>
          </div>
          <div className="flex gap-4 p-8 rounded-[32px] bg-white border border-[#f0f0f0] shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-secondary/5 flex items-center justify-center shrink-0">
              <MapPin className="w-6 h-6 text-secondary" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-bold text-[#1a1a1a]">Atendimento FACE/UFMG</h4>
              <p className="text-xs text-[#666666] leading-relaxed">
                Visite-nos na Sala 4122 para uma orientação presencial gratuita com nossos consultores.
              </p>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        {!showScheduling ? (
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="bg-primary rounded-[40px] p-10 md:p-16 text-white text-center space-y-8 relative overflow-hidden shadow-2xl shadow-primary/20"
          >
            <div className="absolute top-0 right-0 p-12 opacity-10">
              <Calendar className="w-64 h-64" />
            </div>
            <div className="space-y-4 relative z-10">
              <h3 className="text-3xl font-bold">Agende uma conversa.</h3>
              <p className="text-white/80 text-base max-w-md mx-auto">
                Nossos consultores estão prontos para te ajudar a estruturar suas finanças de forma estratégica.
              </p>
            </div>
            <Button 
              onClick={() => setShowScheduling(true)}
              className="bg-white text-primary hover:bg-white/90 font-bold px-10 h-14 rounded-2xl text-base shadow-xl relative z-10 group"
            >
              Agendar Consultoria Gratuita
              <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </motion.div>
        ) : (
          <Scheduling userData={userData} onBack={() => setShowScheduling(false)} />
        )}

        <div className="flex justify-center pt-8">
          <Button variant="ghost" onClick={onRestart} className="text-[#999999] hover:text-primary font-bold text-[10px] uppercase tracking-widest">
            <RefreshCcw className="w-4 h-4 mr-2" />
            Reiniciar Diagnóstico
          </Button>
        </div>
      </div>
    </div>
  );
}
