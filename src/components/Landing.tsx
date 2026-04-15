/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { UserData } from '../types';
import { ArrowRight, ShieldCheck, Mail, Phone, User, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';
import Logo from './Logo';
import { cn } from '@/lib/utils';

interface LandingProps {
  onStart: (data: UserData) => void;
}

export default function Landing({ onStart }: LandingProps) {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [celular, setCelular] = useState('');
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const validatePhone = (phone: string) => {
    // Basic Brazilian phone validation: (XX) 9XXXX-XXXX or (XX) XXXX-XXXX
    return /^\(?\d{2}\)?\s?\d{4,5}-?\d{4}$/.test(phone);
  };

  const validateName = (name: string) => {
    return name.trim().length >= 3 && /^[a-zA-ZÀ-ÿ\s]+$/.test(name);
  };

  const errors = useMemo(() => ({
    nome: !validateName(nome) && touched.nome ? 'Nome inválido (mínimo 3 letras)' : null,
    email: !validateEmail(email) && touched.email ? 'E-mail inválido' : null,
    celular: !validatePhone(celular) && touched.celular ? 'Telefone inválido' : null,
  }), [nome, email, celular, touched]);

  const isValid = !errors.nome && !errors.email && !errors.celular && nome && email && celular;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isValid) {
      onStart({ nome, email, celular });
    }
  };

  const handleBlur = (field: string) => {
    setTouched(prev => ({ ...prev, [field]: true }));
  };

  return (
    <div className="min-h-screen flex flex-col items-center bg-[#fcfcfc] px-6 py-12">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full space-y-12"
      >
        <div className="flex flex-col items-center space-y-8">
          <Logo size="lg" />
          <div className="space-y-3 text-center">
            <h1 className="text-3xl font-bold tracking-tight text-[#1a1a1a]">
              Diagnóstico Financeiro
            </h1>
            <p className="text-[#666666] text-sm leading-relaxed">
              Inicie sua jornada para uma vida financeira mais saudável com o apoio institucional da UFMG.
            </p>
          </div>
        </div>

        <div className="bg-white rounded-[32px] border border-[#f0f0f0] p-8 shadow-sm space-y-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="nome" className="text-[10px] font-bold uppercase tracking-widest text-[#999999] ml-1">
                Nome Completo
              </Label>
              <div className="relative">
                <User className={cn("absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors", errors.nome ? "text-destructive" : "text-[#999999]")} />
                <Input
                  id="nome"
                  placeholder="Seu nome completo"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  onBlur={() => handleBlur('nome')}
                  className={cn(
                    "h-14 bg-[#f8f9fa] border-none rounded-2xl pl-12 pr-6 text-sm transition-all focus-visible:ring-2",
                    errors.nome ? "ring-2 ring-destructive/20" : "focus-visible:ring-primary/20"
                  )}
                />
              </div>
              {errors.nome && (
                <p className="text-[10px] text-destructive font-medium ml-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {errors.nome}
                </p>
              )}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="email" className="text-[10px] font-bold uppercase tracking-widest text-[#999999] ml-1">
                E-mail Institucional ou Pessoal
              </Label>
              <div className="relative">
                <Mail className={cn("absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors", errors.email ? "text-destructive" : "text-[#999999]")} />
                <Input
                  id="email"
                  type="email"
                  placeholder="exemplo@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => handleBlur('email')}
                  className={cn(
                    "h-14 bg-[#f8f9fa] border-none rounded-2xl pl-12 pr-6 text-sm transition-all focus-visible:ring-2",
                    errors.email ? "ring-2 ring-destructive/20" : "focus-visible:ring-primary/20"
                  )}
                />
              </div>
              {errors.email && (
                <p className="text-[10px] text-destructive font-medium ml-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {errors.email}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="tel" className="text-[10px] font-bold uppercase tracking-widest text-[#999999] ml-1">
                Telefone de Contato
              </Label>
              <div className="relative">
                <Phone className={cn("absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors", errors.celular ? "text-destructive" : "text-[#999999]")} />
                <Input
                  id="tel"
                  type="tel"
                  placeholder="(00) 00000-0000"
                  value={celular}
                  onChange={(e) => setCelular(e.target.value)}
                  onBlur={() => handleBlur('celular')}
                  className={cn(
                    "h-14 bg-[#f8f9fa] border-none rounded-2xl pl-12 pr-6 text-sm transition-all focus-visible:ring-2",
                    errors.celular ? "ring-2 ring-destructive/20" : "focus-visible:ring-primary/20"
                  )}
                />
              </div>
              {errors.celular && (
                <p className="text-[10px] text-destructive font-medium ml-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {errors.celular}
                </p>
              )}
            </div>

            <Button 
              type="submit" 
              disabled={!isValid}
              className="w-full h-14 bg-primary hover:bg-primary/90 text-white text-sm font-bold rounded-2xl shadow-lg shadow-primary/10 transition-all group disabled:opacity-50 disabled:shadow-none"
            >
              Iniciar Questionário
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </form>

          <div className="flex items-center justify-center gap-2 text-[10px] font-bold text-[#999999] uppercase tracking-widest">
            <ShieldCheck className="w-4 h-4 text-secondary" />
            Dados protegidos · LGPD
          </div>
        </div>

        <div className="pt-8 flex flex-col items-center gap-4 opacity-40">
          <div className="flex items-center gap-6">
            <span className="text-xs font-black tracking-tighter">UFMG</span>
            <div className="w-px h-4 bg-[#999999]" />
            <span className="text-xs font-black tracking-tighter">FACE</span>
            <div className="w-px h-4 bg-[#999999]" />
            <span className="text-xs font-black tracking-tighter">SOF</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
