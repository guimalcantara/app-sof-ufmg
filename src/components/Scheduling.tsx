/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { UserData, Slot } from '../types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Calendar, MapPin, ChevronLeft, CheckCircle2, Clock, ArrowRight, MessageSquare } from 'lucide-react';
import { ENDERECO_SALA, LINK_MAPA } from '../constants';
import { format, addDays, isBefore, setHours, setMinutes, getDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';

interface SchedulingProps {
  userData: UserData;
  onBack: () => void;
}

import { cn } from '@/lib/utils';
import { dataService } from '../services/dataService';

export default function Scheduling({ userData, onBack }: SchedulingProps) {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [showWaitlistForm, setShowWaitlistForm] = useState(false);
  const [waitlistText, setWaitlistText] = useState('');

  useEffect(() => {
    const fetchSlots = async () => {
      const allSlots = await dataService.getAllSlots();
      
      const diaToNumber: Record<string, number> = {
        'Segunda-feira': 1,
        'Terça-feira': 2,
        'Quarta-feira': 3,
        'Quinta-feira': 4,
        'Sexta-feira': 5,
        'Sábado': 6,
        'Domingo': 0
      };

      const now = new Date();
      const sevenDaysFromNow = addDays(now, 7);

      const processed = allSlots.map(slot => {
        const dayOfWeek = diaToNumber[slot.dia];
        if (dayOfWeek === undefined) return null;

        let slotDate = new Date();
        
        // Find the next occurrence of this day of week
        let attempts = 0;
        while (getDay(slotDate) !== dayOfWeek && attempts < 8) {
          slotDate = addDays(slotDate, 1);
          attempts++;
        }
        
        // Set time
        const [h, m] = slot.inicio.split(':').map(Number);
        slotDate = setHours(setMinutes(slotDate, m || 0), h);
        
        // If it already passed today, move to next week
        if (isBefore(slotDate, now)) {
          slotDate = addDays(slotDate, 7);
        }
        
        const dateKey = format(slotDate, 'yyyy-MM-dd');
        const status = slot.bookings?.[dateKey] || slot.status;
        
        if (status !== 'aberto') return null;

        return { 
          ...slot, 
          calculatedDate: slotDate,
          label: `${slot.dia}, ${format(slotDate, 'dd/MM/yyyy')}, ${slot.inicio} - ${slot.fim}`
        };
      })
      .filter((s): s is any => s !== null && isBefore(s.calculatedDate, sevenDaysFromNow))
      .sort((a, b) => a.calculatedDate.getTime() - b.calculatedDate.getTime());

      setSlots(processed);
    };
    fetchSlots();
  }, []);

  const handleRegisterInterest = async (slotId: string) => {
    const success = await dataService.registerInterest(slotId, userData.email);
    if (success) {
      toast.success('Interesse registrado! Avisaremos se o horário abrir.');
    } else {
      toast.error('Erro ao registrar interesse.');
    }
  };

  const handleToggleSlot = (id: string) => {
    setSelectedSlots(prev => 
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  const handleSubmit = async () => {
    const isWaitlistOnly = slots.length === 0 || showWaitlistForm;

    if (!isWaitlistOnly && selectedSlots.length === 0) {
      toast.error('Selecione pelo menos um horário ou use a lista de espera.');
      return;
    }

    if (isWaitlistOnly && waitlistText.trim().length < 10) {
      toast.error('Por favor, indique pelo menos 3 opções de horários e datas no campo de texto.');
      return;
    }

    setIsSubmitting(true);
    try {
      const selections = isWaitlistOnly ? [] : selectedSlots.map(id => {
        const slot = slots.find(s => s.id === id);
        return {
          slotId: id,
          date: slot ? format(slot.calculatedDate, 'yyyy-MM-dd') : ''
        };
      });
      await dataService.submitAppointment(userData, selections, waitlistText);
      setIsDone(true);
      toast.success('Solicitação enviada com sucesso!');
    } catch (error) {
      toast.error('Erro ao enviar solicitação.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isDone) {
    const isWaitlist = selectedSlots.length === 0;
    return (
      <Card className="border-secondary/20 bg-secondary/5 shadow-xl animate-in zoom-in duration-300 rounded-[32px]">
        <CardContent className="p-12 text-center space-y-6">
          <div className="w-20 h-20 bg-secondary/10 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-12 h-12 text-secondary" />
          </div>
          <div className="space-y-2">
            <h3 className="text-2xl font-bold text-[#1a1a1a]">
              {isWaitlist ? 'Entrou na Fila de Espera!' : 'Solicitação Enviada!'}
            </h3>
            <p className="text-[#666666] text-sm">
              {isWaitlist 
                ? 'Assim que surgirem novos horários de consultoria, você será comunicado por e-mail.'
                : 'Recebemos sua disponibilidade. Um consultor entrará em contato por e-mail para confirmar o agendamento final.'}
            </p>
          </div>
          <div className="pt-4">
            <Button onClick={onBack} variant="outline" className="border-secondary/30 text-secondary hover:bg-secondary/10 rounded-2xl px-8">
              Voltar para o Resultado
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-[#f0f0f0] shadow-2xl shadow-primary/5 overflow-hidden animate-in slide-in-from-bottom-4 duration-500 rounded-[32px]">
      <div className="h-2 bg-secondary" />
      <CardHeader className="bg-white border-b border-[#f0f0f0] p-8">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <CardTitle className="text-2xl font-bold flex items-center gap-3">
              <Calendar className="w-6 h-6 text-secondary" />
              Agendamento Presencial
            </CardTitle>
            <CardDescription className="text-sm">
              Selecione os horários em que você pode comparecer na FACE/UFMG.
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={onBack} className="text-[#999999] hover:text-primary rounded-full">
            <ChevronLeft className="w-4 h-4 mr-1" />
            Voltar
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#999999]">Horários Disponíveis</h4>
            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 no-scrollbar">
              {slots.length > 0 && !showWaitlistForm ? (
                <>
                  {slots.map((slot) => (
                    <div 
                      key={slot.id}
                      className={cn(
                        "flex items-center space-x-4 p-5 rounded-[20px] border-2 transition-all group",
                        slot.status === 'aberto' ? "cursor-pointer" : "cursor-default opacity-80",
                        selectedSlots.includes(slot.id) 
                          ? "bg-secondary/5 border-secondary shadow-sm" 
                          : "bg-white border-[#f0f0f0] hover:border-secondary/30"
                      )}
                      onClick={() => slot.status === 'aberto' && handleToggleSlot(slot.id)}
                    >
                      {slot.status === 'aberto' ? (
                        <Checkbox 
                          id={slot.id} 
                          checked={selectedSlots.includes(slot.id)}
                          onCheckedChange={() => handleToggleSlot(slot.id)}
                          className="w-5 h-5 rounded-md data-[state=checked]:bg-secondary data-[state=checked]:border-secondary"
                        />
                      ) : (
                        <div className="w-5 h-5 rounded-md border-2 border-[#f0f0f0] bg-[#f8f9fa]" />
                      )}
                      <div className="flex-1 space-y-1">
                        <Label htmlFor={slot.id} className={cn(
                          "text-base font-bold block text-[#1a1a1a]",
                          slot.status === 'aberto' ? "cursor-pointer" : "cursor-default"
                        )}>
                          {slot.label}
                        </Label>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 text-[10px] text-[#999999] font-bold uppercase tracking-widest">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              60 min
                            </span>
                            <span className={cn(
                              "flex items-center gap-1",
                              slot.status === 'aberto' ? "text-secondary" : "text-amber-600"
                            )}>
                              {slot.status === 'aberto' ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3" />
                                  Disponível
                                </>
                              ) : (
                                <>
                                  <Clock className="w-3 h-3" />
                                  Ocupado
                                </>
                              )}
                            </span>
                          </div>
                          {slot.status !== 'aberto' && (
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRegisterInterest(slot.id);
                              }}
                              className="h-6 text-[9px] font-bold uppercase tracking-widest text-secondary hover:bg-secondary/10 px-2"
                            >
                              Me avise se liberar
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  <Button 
                    variant="ghost" 
                    onClick={() => setShowWaitlistForm(true)}
                    className="w-full py-6 border-2 border-dashed border-[#f0f0f0] text-[#999999] hover:text-secondary hover:border-secondary/30 rounded-[20px] text-xs font-bold uppercase tracking-widest"
                  >
                    Não encontrei um horário adequado
                  </Button>
                </>
              ) : (
                <div className="space-y-6 animate-in fade-in slide-in-from-top-2 duration-300">
                  <div className="text-center py-8 bg-[#f8f9fa] rounded-[24px] border border-[#f0f0f0] space-y-2">
                    <MessageSquare className="w-8 h-8 text-secondary mx-auto opacity-50" />
                    <p className="text-sm text-[#666666] font-bold px-6">
                      {slots.length === 0 ? 'Nenhum horário disponível no momento.' : 'Lista de Espera Personalizada'}
                    </p>
                    <p className="text-[10px] text-[#999999] px-8 leading-relaxed">
                      Indique abaixo pelo menos 3 opções de datas e horários em que você poderia ser atendido. Entraremos em contato assim que possível.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase tracking-widest text-[#999999] ml-1">Suas Preferências</Label>
                    <Textarea 
                      placeholder="Ex: 
1. Segunda-feira, 14/04 às 14h
2. Terça-feira, 15/04 às 10h
3. Quarta-feira, 16/04 às 16h"
                      value={waitlistText}
                      onChange={(e) => setWaitlistText(e.target.value)}
                      className="min-h-[150px] rounded-[20px] border-[#f0f0f0] focus:border-secondary/30 bg-white p-4 text-sm"
                    />
                  </div>
                  {slots.length > 0 && (
                    <Button 
                      variant="link" 
                      onClick={() => setShowWaitlistForm(false)}
                      className="text-[10px] font-bold uppercase tracking-widest text-[#999999] hover:text-secondary w-full"
                    >
                      Voltar para horários disponíveis
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-[#f8f9fa] p-8 rounded-[24px] border border-[#f0f0f0] space-y-6">
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#999999]">Localização Institucional</h4>
              <div className="flex gap-4">
                <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm flex-shrink-0 border border-[#f0f0f0]">
                  <MapPin className="w-6 h-6 text-primary" />
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-bold leading-tight text-[#1a1a1a]">
                    {ENDERECO_SALA}
                  </p>
                  <a 
                    href={LINK_MAPA} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-[10px] text-primary font-bold uppercase tracking-widest hover:underline inline-flex items-center gap-1"
                  >
                    Ver no Google Maps
                    <ArrowRight className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="p-5 bg-primary/5 rounded-[20px] border border-primary/10">
                <p className="text-xs text-primary leading-relaxed font-medium">
                  <strong>Atenção:</strong> A confirmação final do agendamento será enviada para <strong>{userData.email}</strong> após análise dos nossos consultores.
                </p>
              </div>
              <Button 
                onClick={handleSubmit} 
                disabled={isSubmitting}
                className="w-full bg-secondary hover:bg-secondary/90 h-14 text-base font-bold rounded-2xl shadow-xl shadow-secondary/10 transition-all"
              >
                {isSubmitting ? 'Processando...' : (slots.length > 0 && !showWaitlistForm) ? 'Confirmar Disponibilidade' : 'Entrar na Fila de Espera'}
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
