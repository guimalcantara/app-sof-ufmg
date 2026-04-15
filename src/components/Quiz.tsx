/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { PERGUNTAS } from '../constants';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import { ChevronLeft } from 'lucide-react';
import Logo from './Logo';

interface QuizProps {
  onFinish: (respostas: Record<string, number>) => void;
  onBack: () => void;
}

export default function Quiz({ onFinish, onBack }: QuizProps) {
  const [respostas, setRespostas] = useState<Record<string, number>>({});
  const [currentStep, setCurrentStep] = useState(0);

  const progress = ((currentStep + 1) / PERGUNTAS.length) * 100;

  const handleSelect = (questionId: string, value: number) => {
    setRespostas((prev) => ({ ...prev, [questionId]: value }));
    
    setTimeout(() => {
      if (currentStep < PERGUNTAS.length - 1) {
        setCurrentStep(currentStep + 1);
      } else {
        onFinish({ ...respostas, [questionId]: value });
      }
    }, 400);
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    } else {
      onBack();
    }
  };

  const currentQuestion = PERGUNTAS[currentStep];

  return (
    <div className="min-h-screen flex flex-col bg-[#fcfcfc]">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-[#f0f0f0]">
        <div className="max-w-xl mx-auto px-6 h-20 flex items-center justify-between">
          <button 
            onClick={prevStep} 
            className="p-2 -ml-2 hover:bg-[#f8f9fa] rounded-full transition-colors text-[#999999] hover:text-[#1a1a1a]"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          
          <Logo size="sm" />
          
          <div className="w-10" /> {/* Spacer for centering logo */}
        </div>
        
        {/* Progress Bar */}
        <div className="w-full h-1 bg-[#f0f0f0] overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            className="h-full bg-secondary transition-all duration-500"
          />
        </div>
      </div>

      {/* Question Content */}
      <div className="flex-1 max-w-xl mx-auto w-full px-6 py-12 flex flex-col">
        <div className="mb-8 flex items-center justify-between">
          <span className="text-[10px] font-bold text-[#999999] uppercase tracking-widest">
            Etapa {currentStep + 1} de {PERGUNTAS.length}
          </span>
          <span className="text-[10px] font-bold text-secondary uppercase tracking-widest">
            {Math.round(progress)}% Concluído
          </span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="space-y-12 flex-1"
          >
            <div className="space-y-4">
              <span className="text-[11px] font-bold text-primary uppercase tracking-[0.25em] block">
                {currentQuestion.cat.split(' ').slice(1).join(' ')}
              </span>
              <h2 className="text-3xl font-bold leading-[1.2] text-[#1a1a1a] tracking-tight">
                {currentQuestion.texto}
              </h2>
              <p className="text-sm text-[#666666] leading-relaxed">
                Selecione a alternativa que melhor reflete sua situação atual.
              </p>
            </div>

            <div className="space-y-3 pb-24">
              {currentQuestion.tipo === 'simNao' ? (
                <div className="grid grid-cols-1 gap-3">
                  <OptionCard 
                    label="Sim" 
                    selected={respostas[currentQuestion.id] === 5} 
                    onClick={() => handleSelect(currentQuestion.id, 5)} 
                  />
                  <OptionCard 
                    label="Não" 
                    selected={respostas[currentQuestion.id] === 1} 
                    onClick={() => handleSelect(currentQuestion.id, 1)} 
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  {[1, 2, 3, 4, 5].map((v) => (
                    <OptionCard
                      key={v}
                      label={['Nunca', 'Raramente', 'Às vezes', 'Geralmente', 'Sempre'][v - 1]}
                      selected={respostas[currentQuestion.id] === v}
                      onClick={() => handleSelect(currentQuestion.id, v)}
                    />
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function OptionCard({ label, selected, onClick }: { label: string, selected: boolean, onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center justify-between px-6 py-5 rounded-2xl border transition-all duration-300 text-left group relative overflow-hidden",
        selected 
          ? "bg-white border-primary shadow-md shadow-primary/5" 
          : "bg-white border-[#f0f0f0] hover:border-primary/30 hover:bg-[#fafafa]"
      )}
    >
      {selected && (
        <motion.div 
          layoutId="active-bg"
          className="absolute left-0 top-0 w-1 h-full bg-primary"
        />
      )}
      
      <span className={cn(
        "text-base font-semibold transition-colors",
        selected ? "text-primary" : "text-[#1a1a1a]"
      )}>
        {label}
      </span>
      
      <div className={cn(
        "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-300",
        selected 
          ? "border-primary bg-primary" 
          : "border-[#f0f0f0] group-hover:border-primary/30"
      )}>
        {selected && (
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="w-2 h-2 rounded-full bg-white" 
          />
        )}
      </div>
    </button>
  );
}
