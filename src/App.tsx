/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { PERGUNTAS, BANDS } from './constants';
import { UserData, QuizResult } from './types';
import Quiz from './components/Quiz';
import Results from './components/Results';
import Landing from './components/Landing';
import ConsultantDashboard from './components/ConsultantDashboard';
import { ChevronLeft, LayoutDashboard } from 'lucide-react';
import { Button } from '@/components/ui/button';

import { auth, loginWithGoogle } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { dataService } from './services/dataService';

export default function App() {
  const [view, setView] = useState<'landing' | 'quiz' | 'results' | 'consultant'>('landing');
  const [userData, setUserData] = useState<UserData | null>(null);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setIsAuthReady(true);
    });
    dataService.testConnection();
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      await loginWithGoogle();
      toast.success('Login realizado com sucesso!');
    } catch (error) {
      toast.error('Erro ao realizar login.');
    }
  };

  const startQuiz = (data: UserData) => {
    if (!auth.currentUser) {
      toast.error('Por favor, realize o login para iniciar o quiz.');
      handleLogin();
      return;
    }
    setUserData(data);
    setView('quiz');
  };

  const finishQuiz = async (finalRespostas: Record<string, number>) => {
    const total = Object.values(finalRespostas).reduce((acc, val) => acc + val, 0);
    const categories: Record<string, any> = {};

    PERGUNTAS.forEach((p) => {
      if (!categories[p.cat]) {
        categories[p.cat] = { soma: 0, totalPerguntas: 0 };
      }
      categories[p.cat].soma += finalRespostas[p.id] || 0;
      categories[p.cat].totalPerguntas += 1;
    });

    Object.keys(categories).forEach((cat) => {
      categories[cat].pct = Math.round((categories[cat].soma / (categories[cat].totalPerguntas * 5)) * 100);
    });

    const finalResult: QuizResult = {
      total,
      categories,
      respostas: finalRespostas,
      timestamp: Date.now(),
    };

    setResult(finalResult);
    setView('results');

    try {
      if (userData) {
        await dataService.saveQuizResult(userData, finalResult);
      }
    } catch (error) {
      console.error('Failed to save result:', error);
    }
  };

  return (
    <div className="min-h-screen bg-[#fcfcfc] text-[#1a1a1a] font-sans selection:bg-primary/10">
      <main>
        <AnimatePresence mode="wait">
          {view === 'landing' && (
            <motion.div
              key="landing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="fixed top-6 right-6 z-50">
                <Button variant="ghost" size="icon" onClick={() => setView('consultant')} className="text-[#666666] hover:bg-white/50 rounded-full backdrop-blur-sm">
                  <LayoutDashboard className="w-5 h-5" />
                </Button>
              </div>
              <Landing onStart={startQuiz} />
            </motion.div>
          )}

          {view === 'quiz' && (
            <motion.div
              key="quiz"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <Quiz onFinish={finishQuiz} onBack={() => setView('landing')} />
            </motion.div>
          )}

          {view === 'results' && result && (
            <motion.div
              key="results"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
            >
              <Results result={result} userData={userData!} onRestart={() => setView('landing')} />
            </motion.div>
          )}

          {view === 'consultant' && (
            <motion.div
              key="consultant"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <ConsultantDashboard onBack={() => setView('landing')} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Toaster position="top-center" />
    </div>
  );
}
