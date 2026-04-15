/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  Users, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  LogOut, 
  Filter, 
  Search, 
  ShieldCheck, 
  UserPlus,
  ChevronLeft as ChevronLeftIcon,
  ChevronLeft,
  ChevronRight as ChevronRightIcon,
  CalendarDays,
  PlusCircle,
  Menu,
  Inbox,
  List,
  MessageSquare
} from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  isSameMonth, 
  isSameDay, 
  addDays, 
  eachDayOfInterval,
  isToday,
  parseISO
} from 'date-fns';
import { ptBR } from 'date-fns/locale';

import { auth, loginWithGoogle } from '../lib/firebase';
import { dataService } from '../services/dataService';
import { PERGUNTAS } from '../constants';
import { UserRole, Slot, UserData, Appointment, AppointmentStatus, SlotStatus } from '../types';
import { cn } from '@/lib/utils';

const TimePicker = ({ value, onChange, label }: { value: string, onChange: (val: string) => void, label: string }) => {
  const [h, m] = (value || '08:00').split(':');
  
  const hours = Array.from({ length: 16 }, (_, i) => {
    const hh = (i + 7).toString().padStart(2, '0');
    return hh;
  });
  
  const minutes = ['00', '10', '20', '30', '40', '50'];

  return (
    <div className="space-y-1.5">
      <Label className="text-[10px] font-bold uppercase tracking-widest text-[#999999] ml-1">{label}</Label>
      <div className="flex items-center gap-1 bg-[#f8f9fa] p-1 rounded-xl border border-[#f0f0f0] focus-within:border-[#002d58]/20 transition-all">
        <Select value={h} onValueChange={(newH) => onChange(`${newH}:${m}`)}>
          <SelectTrigger className="bg-transparent border-none h-9 w-16 font-bold text-sm text-[#1a1a1a] focus:ring-0 shadow-none px-2">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {hours.map(hour => <SelectItem key={hour} value={hour}>{hour}</SelectItem>)}
          </SelectContent>
        </Select>
        <span className="font-bold text-[#cccccc] shrink-0">:</span>
        <Select value={m} onValueChange={(newM) => onChange(`${h}:${newM}`)}>
          <SelectTrigger className="bg-transparent border-none h-9 w-16 font-bold text-sm text-[#1a1a1a] focus:ring-0 shadow-none px-2">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {minutes.map(min => <SelectItem key={min} value={min}>{min}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};

const getConsultantName = (email: string, consultants: any[]) => {
  if (!consultants || !Array.isArray(consultants)) return email.split('@')[0];
  const c = consultants.find(con => con.email === email);
  return c ? c.nome : email.split('@')[0];
};

const SlotDetailCard = ({ slot, date, onCancelAppointment, consultants }: { slot: Slot, date: string, onCancelAppointment: (appId: string) => void, consultants: any[] }) => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [users, setUsers] = useState<Record<string, UserData>>({});
  const [loading, setLoading] = useState(false);
  const [showAppointments, setShowAppointments] = useState(false);

  const status = slot.bookings?.[date] || slot.status;

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      const allApps = await dataService.getAppointmentsBySlot(slot.id);
      // Filter appointments for this specific date
      const apps = allApps.filter(a => a.date === date);
      setAppointments(apps);
      
      const userIds = Array.from(new Set(apps.map(a => a.userId)));
      const userData: Record<string, UserData> = {};
      for (const uid of userIds) {
        const u = await dataService.getUserData(uid);
        if (u) userData[uid] = u;
      }
      setUsers(userData);
    } catch (error) {
      toast.error('Erro ao carregar agendamentos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (showAppointments) fetchAppointments();
  }, [showAppointments, date]);

  return (
    <div className="p-4 rounded-2xl border border-[#f0f0f0] bg-[#fcfcfc] space-y-4">
      <div className="flex justify-between items-start">
        <div className="space-y-1">
          <p className="text-[10px] font-bold text-[#999999] uppercase tracking-widest">{slot.inicio} - {slot.fim}</p>
          <div className="flex flex-wrap gap-1">
            {(slot.consultantEmails || []).map(email => (
              <Badge key={email} variant="outline" className="text-[9px] py-0 h-5">
                {getConsultantName(email, consultants)}
                {slot.confirmedBy?.includes(email) && <CheckCircle2 className="w-2 h-2 ml-1 text-blue-500" />}
              </Badge>
            ))}
          </div>
        </div>
        <Badge className={cn(
          "text-[8px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full",
          status === 'aberto' ? "bg-green-100 text-green-700" :
          status === 'confirmado' ? "bg-blue-100 text-blue-700" :
          "bg-amber-100 text-amber-700"
        )}>
          {status}
        </Badge>
      </div>

      <Button 
        variant="ghost" 
        size="sm" 
        onClick={() => setShowAppointments(!showAppointments)}
        className="w-full h-8 text-[10px] font-bold uppercase tracking-widest text-[#002d58] hover:bg-blue-50"
      >
        {showAppointments ? 'Ocultar Agendamentos' : 'Ver Agendamentos'}
      </Button>

      {showAppointments && (
        <div className="space-y-2 pt-2 border-t border-[#f0f0f0]">
          {loading ? (
            <p className="text-[10px] text-center py-2 text-[#999999]">Carregando...</p>
          ) : appointments.length > 0 ? (
            appointments.map(app => (
              <div key={app.id} className="flex items-center justify-between p-2 bg-white rounded-xl border border-[#f0f0f0]">
                <div className="space-y-0.5">
                  <p className="text-[11px] font-bold text-[#1a1a1a]">{users[app.userId]?.nome || 'Usuário'}</p>
                  <p className="text-[9px] text-[#999999]">{app.status}</p>
                </div>
                {app.status === 'confirmado' && (
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => onCancelAppointment(app.id)}
                    className="h-6 w-6 text-red-500 hover:bg-red-50"
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                )}
              </div>
            ))
          ) : (
            <p className="text-[10px] text-center py-2 text-[#999999]">Nenhum agendamento</p>
          )}
        </div>
      )}
    </div>
  );
};

const CalendarView = ({ slots = [], consultants = [], onCancelAppointment }: { slots: Slot[], consultants: any[], onCancelAppointment: (appId: string) => void }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [filterConsultant, setFilterConsultant] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });

  const dayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  // Map Portuguese day names to date-fns day numbers or similar
  const diaToMap: Record<string, number> = {
    'Segunda-feira': 1,
    'Terça-feira': 2,
    'Quarta-feira': 3,
    'Quinta-feira': 4,
    'Sexta-feira': 5,
    'Sábado': 6,
    'Domingo': 0
  };

  const filteredSlots = (slots || []).filter(s => {
    if (!s) return false;
    const matchesConsultant = filterConsultant === 'all' || (s.consultantEmails && s.consultantEmails.includes(filterConsultant));
    const matchesStatus = filterStatus === 'all' || s.status === filterStatus;
    return matchesConsultant && matchesStatus;
  });

  const getSlotsForDate = (date: Date) => {
    const dayName = format(date, 'EEEE', { locale: ptBR });
    const normalizedDayName = dayName.charAt(0).toUpperCase() + dayName.slice(1);
    
    return filteredSlots.filter(s => s.dia === normalizedDayName);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-8 rounded-[32px] border border-[#f0f0f0] shadow-sm">
        <div className="flex items-center gap-5">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center">
            <Filter className="w-6 h-6 text-[#002d58]" />
          </div>
          <div className="space-y-1">
            <h3 className="text-xl font-bold text-[#1a1a1a]">Filtros do Calendário</h3>
            <p className="text-xs text-[#999999] font-medium uppercase tracking-widest">Visualize a ocupação da equipe</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-4">
          <Select value={filterConsultant} onValueChange={setFilterConsultant}>
            <SelectTrigger className="w-[220px] bg-[#f8f9fa] border-none rounded-xl h-12 text-xs font-bold uppercase tracking-wider">
              <SelectValue placeholder="Consultor" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Consultores</SelectItem>
              {(consultants || []).filter(c => c && c.email).map(c => (
                <SelectItem key={c.id} value={c.email}>{c.nome}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[180px] bg-[#f8f9fa] border-none rounded-xl h-12 text-xs font-bold uppercase tracking-wider">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Status</SelectItem>
              <SelectItem value="aberto">Livre (Aberto)</SelectItem>
              <SelectItem value="reservado">Reservado (Pendente)</SelectItem>
              <SelectItem value="confirmado">Confirmado (Aprovado)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="bg-white rounded-[40px] border border-[#f0f0f0] shadow-sm overflow-hidden">
        {/* Calendar Header */}
        <div className="p-8 flex items-center justify-between border-b border-[#f0f0f0]">
          <h2 className="text-2xl font-bold text-[#1a1a1a] capitalize">
            {format(currentMonth, 'MMMM yyyy', { locale: ptBR })}
          </h2>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" onClick={prevMonth} className="rounded-xl border-[#f0f0f0] hover:bg-[#f8f9fa]">
              <ChevronLeftIcon className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={nextMonth} className="rounded-xl border-[#f0f0f0] hover:bg-[#f8f9fa]">
              <ChevronRightIcon className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 border-b border-[#f0f0f0]">
          {dayNames.map(day => (
            <div key={day} className="py-4 text-center text-[10px] font-bold text-[#999999] uppercase tracking-[0.2em] border-r border-[#f0f0f0] last:border-r-0">
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {calendarDays.map((day, idx) => {
            const daySlots = getSlotsForDate(day);
            const isCurrentMonth = isSameMonth(day, monthStart);
            const isSelected = isSameDay(day, selectedDate);
            const today = isToday(day);

            return (
              <div 
                key={day.toString()} 
                onClick={() => setSelectedDate(day)}
                className={cn(
                  "min-h-[160px] p-4 border-r border-b border-[#f0f0f0] transition-all cursor-pointer group relative hover:bg-blue-50/10",
                  !isCurrentMonth && "bg-[#fafafa] opacity-40",
                  isSelected && "bg-blue-50/30",
                  (idx + 1) % 7 === 0 && "border-r-0"
                )}
              >
                <div className="flex justify-between items-start mb-3">
                  <span className={cn(
                    "text-sm font-bold w-8 h-8 flex items-center justify-center rounded-lg transition-colors",
                    today ? "bg-[#002d58] text-white shadow-md shadow-blue-900/20" : isSelected ? "text-[#002d58] bg-blue-100/50" : "text-[#999999]"
                  )}>
                    {format(day, 'd')}
                  </span>
                  {daySlots.length > 0 && (
                    <Badge variant="secondary" className="bg-blue-100 text-[#002d58] border-none text-[10px] font-bold px-2 py-0.5">
                      {daySlots.length}
                    </Badge>
                  )}
                </div>

                <div className="space-y-1.5 overflow-hidden">
                  {daySlots.slice(0, 4).filter(s => s && s.id).map(slot => {
                    const dateKey = format(day, 'yyyy-MM-dd');
                    const status = slot.bookings?.[dateKey] || slot.status;
                    return (
                      <div 
                        key={slot.id} 
                        className={cn(
                          "text-[10px] font-bold px-2.5 py-1.5 rounded-lg truncate border shadow-sm transition-transform hover:scale-[1.02]",
                          status === 'aberto' ? "bg-green-50 text-green-700 border-green-100" :
                          status === 'confirmado' ? "bg-blue-50 text-blue-700 border-blue-100" :
                          "bg-amber-50 text-amber-700 border-amber-100"
                        )}
                      >
                        {slot.inicio} {(slot.consultantEmails || []).filter(Boolean).map(e => getConsultantName(e, consultants)).join(', ')}
                      </div>
                    );
                  })}
                  {daySlots.length > 4 && (
                    <div className="text-[9px] font-bold text-[#999999] text-center pt-1 bg-[#f8f9fa] rounded-md py-1">
                      + {daySlots.length - 4} mais
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Day Details */}
      <AnimatePresence mode="wait">
        <motion.div 
          key={selectedDate.toString()}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-[40px] border border-[#f0f0f0] shadow-sm space-y-6"
        >
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h3 className="text-xl font-bold text-[#1a1a1a]">
                Horários para {format(selectedDate, "dd 'de' MMMM", { locale: ptBR })}
              </h3>
              <p className="text-xs text-[#999999] font-medium uppercase tracking-widest">
                {format(selectedDate, 'EEEE', { locale: ptBR })}
              </p>
            </div>
            <Badge variant="outline" className="rounded-full px-4 py-1 text-[10px] font-bold uppercase tracking-widest border-[#f0f0f0] text-[#999999]">
              {getSlotsForDate(selectedDate).length} Horários
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {getSlotsForDate(selectedDate).filter(s => s && s.id).map(slot => (
              <SlotDetailCard 
                key={slot.id} 
                slot={slot} 
                date={format(selectedDate, 'yyyy-MM-dd')}
                onCancelAppointment={onCancelAppointment} 
                consultants={consultants}
              />
            ))}
            {getSlotsForDate(selectedDate).length === 0 && (
              <div className="col-span-full py-12 text-center space-y-3">
                <CalendarIcon className="w-10 h-10 text-[#cccccc] mx-auto" />
                <p className="text-xs font-bold text-[#999999] uppercase tracking-[0.2em]">Nenhum horário para este dia</p>
              </div>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default function ConsultantDashboard({ onBack }: { onBack?: () => void }) {
  const [activeTab, setActiveTab] = useState('requests');
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [mySlots, setMySlots] = useState<Slot[]>([]);
  const [allSlots, setAllSlots] = useState<Slot[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [waitlistRequests, setWaitlistRequests] = useState<any[]>([]);
  const [consultants, setConsultants] = useState<any[]>([]);

  const [expandedReq, setExpandedReq] = useState<string | null>(null);
  const [filterConsultant, setFilterConsultant] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  const [newConsultantEmail, setNewConsultantEmail] = useState('');
  const [newConsultantNome, setNewConsultantNome] = useState('');
  const [newConsultantRole, setNewConsultantRole] = useState<UserRole>('consultant');

  const [editingConsultant, setEditingConsultant] = useState<any | null>(null);
  const [adminManageEmail, setAdminManageEmail] = useState<string | null>(null);
  const [adminSlots, setAdminSlots] = useState<Slot[]>([]);

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [appointmentToCancel, setAppointmentToCancel] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [selectedWaitlistReq, setSelectedWaitlistReq] = useState<any | null>(null);
  const [selectedOfferSlotId, setSelectedOfferSlotId] = useState<string>('');

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (user) {
        const role = await dataService.getUserRole(user.email || '');
        if (role === 'user') {
          toast.error('Acesso restrito a membros da SOF.');
          await auth.signOut();
          setIsLoggedIn(false);
          return;
        }
        setUserRole(role);
        setIsLoggedIn(true);
        loadDashboardData(user.email || '', role);
      } else {
        setIsLoggedIn(false);
        setUserRole(null);
      }
    });
    return () => unsubscribe();
  }, []);

  const loadDashboardData = async (email: string, role: UserRole) => {
    try {
      const [reqs, cons, slots, myExistingSlots] = await Promise.all([
        dataService.getConsultantRequests(email),
        dataService.getConsultants(),
        role === 'admin' || role === 'sof_consultant' ? dataService.getAllSlots() : Promise.resolve([]),
        dataService.getConsultantSlots(email)
      ]);

      setRequests(reqs.filter(r => r.status !== 'fila_de_espera'));
      setWaitlistRequests(reqs.filter(r => r.status === 'fila_de_espera'));
      setConsultants(cons);
      setAllSlots(slots);
      setMySlots(myExistingSlots);
    } catch (error) {
      toast.error('Erro ao carregar dados do painel.');
    }
  };

  const handleLogin = async () => {
    try {
      await loginWithGoogle();
    } catch (error) {
      toast.error('Erro ao realizar login.');
    }
  };

  const addSlot = () => {
    const newSlot: Slot = {
      id: Math.random().toString(36).substr(2, 9),
      dia: 'Segunda-feira',
      inicio: '08:00',
      fim: '09:00',
      status: 'aberto',
      consultantEmails: [adminManageEmail || auth.currentUser?.email || ''],
      label: '',
      timestamp: Date.now()
    };
    if (adminManageEmail) {
      setAdminSlots([...adminSlots, newSlot]);
    } else {
      setMySlots([...mySlots, newSlot]);
    }
  };

  const removeSlot = (id: string) => {
    if (adminManageEmail) {
      setAdminSlots(adminSlots.filter(s => s.id !== id));
    } else {
      setMySlots(mySlots.filter(s => s.id !== id));
    }
  };

  const updateLocalSlot = (id: string, field: keyof Slot, value: string) => {
    if (adminManageEmail) {
      setAdminSlots(adminSlots.map(s => s.id === id ? { ...s, [field]: value } : s));
    } else {
      setMySlots(mySlots.map(s => s.id === id ? { ...s, [field]: value } : s));
    }
  };

  const handleConfirmRequest = async (req: any) => {
    try {
      toast.loading('Confirmando agendamento...', { id: 'confirm' });
      const success = await dataService.confirmAppointment(req.id, req.slotId, auth.currentUser?.email || '');
      
      if (success) {
        toast.success('Agendamento confirmado e evento criado na agenda!', { id: 'confirm' });
        setRequests(requests.filter(r => r.id !== req.id));
        if (userRole === 'admin' || userRole === 'sof_consultant') {
          const updatedSlots = await dataService.getAllSlots();
          setAllSlots(updatedSlots);
        }
      } else {
        toast.error('Erro ao confirmar agendamento.', { id: 'confirm' });
      }
    } catch (error) {
      toast.error('Erro ao confirmar agendamento.', { id: 'confirm' });
    }
  };

  const handleRefuseRequest = async (req: any) => {
    try {
      toast.loading('Recusando agendamento...', { id: 'refuse' });
      const success = await dataService.refuseAppointment(req.id);
      
      if (success) {
        toast.success('Agendamento recusado.', { id: 'refuse' });
        setRequests(requests.filter(r => r.id !== req.id));
      } else {
        toast.error('Erro ao recusar agendamento.', { id: 'refuse' });
      }
    } catch (error) {
      toast.error('Erro ao recusar agendamento.', { id: 'refuse' });
    }
  };

  const handleCancelAppointment = async () => {
    if (!appointmentToCancel || !cancelReason.trim()) {
      toast.error('Por favor, informe o motivo do cancelamento.');
      return;
    }

    try {
      toast.loading('Cancelando agendamento...', { id: 'cancel' });
      const success = await dataService.cancelAppointment(appointmentToCancel, cancelReason);
      
      if (success) {
        toast.success('Agendamento cancelado com sucesso.', { id: 'cancel' });
        setCancelModalOpen(false);
        setAppointmentToCancel(null);
        setCancelReason('');
        // Refresh data
        loadDashboardData(auth.currentUser?.email || '', userRole!);
      } else {
        toast.error('Erro ao cancelar agendamento.', { id: 'cancel' });
      }
    } catch (error) {
      toast.error('Erro ao cancelar agendamento.', { id: 'cancel' });
    }
  };

  const handleSaveAvailability = async () => {
    const targetEmail = adminManageEmail || auth.currentUser?.email;
    if (!targetEmail) {
      toast.error('Usuário não identificado.');
      return;
    }

    const slotsToSave = adminManageEmail ? adminSlots : mySlots;

    // 1. Basic Time Validation
    const invalidSlot = slotsToSave.find(s => {
      const [h1, m1] = s.inicio.split(':').map(Number);
      const [h2, m2] = s.fim.split(':').map(Number);
      return (h1 > h2) || (h1 === h2 && m1 >= m2);
    });

    if (invalidSlot) {
      toast.error(`Horário inválido: o fim deve ser após o início (${invalidSlot.dia})`);
      return;
    }

    // 2. Overlap Detection
    const hasOverlap = slotsToSave.some((slotA, idxA) => {
      return slotsToSave.some((slotB, idxB) => {
        if (idxA === idxB) return false;
        if (slotA.dia !== slotB.dia) return false;

        const aStart = slotA.inicio.split(':').map(Number).reduce((h, m) => h * 60 + m);
        const aEnd = slotA.fim.split(':').map(Number).reduce((h, m) => h * 60 + m);
        const bStart = slotB.inicio.split(':').map(Number).reduce((h, m) => h * 60 + m);
        const bEnd = slotB.fim.split(':').map(Number).reduce((h, m) => h * 60 + m);

        return (aStart < bEnd && aEnd > bStart);
      });
    });

    if (hasOverlap) {
      toast.error('Existem horários sobrepostos no mesmo dia. Por favor, corrija-os.');
      return;
    }

    try {
      toast.loading('Salvando horários...', { id: 'save-slots' });
      const success = await dataService.saveSlots(slotsToSave, targetEmail);
      if (success) {
        toast.success('Disponibilidade salva com sucesso!', { id: 'save-slots' });
        if (userRole === 'admin' || userRole === 'sof_consultant') {
          const updatedSlots = await dataService.getAllSlots();
          setAllSlots(updatedSlots);
        }
      } else {
        toast.error('Erro ao salvar horários.', { id: 'save-slots' });
      }
    } catch (error: any) {
      toast.error(`Erro ao salvar: ${error.message}`, { id: 'save-slots' });
    }
  };

  const [newManualSlot, setNewManualSlot] = useState({
    dia: 'Segunda-feira',
    inicio: '09:00',
    fim: '10:00',
    consultantEmail: '',
    status: 'aberto' as SlotStatus
  });

  const handleCreateManualSlot = async () => {
    if (!newManualSlot.consultantEmail) {
      toast.error('Selecione um consultor.');
      return;
    }
    
    // Validation
    const [h1, m1] = newManualSlot.inicio.split(':').map(Number);
    const [h2, m2] = newManualSlot.fim.split(':').map(Number);
    if ((h1 > h2) || (h1 === h2 && m1 >= m2)) {
      toast.error('Horário de fim deve ser após o início.');
      return;
    }

    try {
      toast.loading('Criando horário...', { id: 'manual-slot' });
      const success = await dataService.saveSlots([{
        ...newManualSlot,
        id: '',
        label: '',
        timestamp: Date.now(),
        consultantEmails: [newManualSlot.consultantEmail]
      } as any], newManualSlot.consultantEmail);
      
      if (success) {
        toast.success('Horário criado com sucesso!', { id: 'manual-slot' });
        const updatedSlots = await dataService.getAllSlots();
        setAllSlots(updatedSlots);
      }
    } catch (error: any) {
      toast.error(error.message, { id: 'manual-slot' });
    }
  };

  const checkEscalation = async () => {
    if (userRole !== 'admin') return;
    const pending = requests.filter(r => r.status === 'pendente');
    const now = Date.now();
    const oneDay = 24 * 60 * 60 * 1000;
    
    const overdue = pending.filter(r => (now - r.createdAt) > oneDay);
    if (overdue.length > 0) {
      // In a real app, this would be a server-side trigger. 
      // Here we just notify the admin in the UI.
      toast.warning(`${overdue.length} solicitações estão sem resposta há mais de 24h!`, {
        duration: 10000,
        action: {
          label: 'Ver Solicitações',
          onClick: () => setActiveTab('requests')
        }
      });
    }
  };

  const handleOfferSlot = async () => {
    if (!selectedWaitlistReq || !selectedOfferSlotId) return;
    
    try {
      toast.loading('Enviando oferta...', { id: 'offer-slot' });
      const success = await dataService.offerSlot(selectedWaitlistReq.id, selectedOfferSlotId);
      if (success) {
        toast.success('Oferta enviada com sucesso!', { id: 'offer-slot' });
        setOfferModalOpen(false);
        setSelectedWaitlistReq(null);
        setSelectedOfferSlotId('');
        loadDashboardData(auth.currentUser?.email || '', userRole!);
      } else {
        toast.error('Erro ao enviar oferta.', { id: 'offer-slot' });
      }
    } catch (error) {
      toast.error('Erro ao processar oferta.', { id: 'offer-slot' });
    }
  };

  useEffect(() => {
    if (isLoggedIn && userRole === 'admin') {
      checkEscalation();
    }
  }, [isLoggedIn, userRole, requests]);

  if (!isLoggedIn) {
    return (
      <div className="min-h-[calc(100vh-120px)] flex items-center justify-center px-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white rounded-[32px] border border-[#f0f0f0] p-10 shadow-2xl shadow-blue-900/5 space-y-8 text-center"
        >
          <div className="w-20 h-20 bg-[#f8f9fa] rounded-3xl flex items-center justify-center mx-auto shadow-sm">
            <Users className="w-10 h-10 text-[#002d58]" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-[#1a1a1a]">Painel do Consultor</h2>
            <p className="text-sm text-[#666666] leading-relaxed">
              Acesse com seu e-mail institucional para gerenciar atendimentos e horários.
            </p>
          </div>
          <Button onClick={handleLogin} className="w-full h-14 bg-[#002d58] hover:bg-[#001d38] text-white font-bold rounded-2xl shadow-lg shadow-blue-900/10 transition-all">
            Entrar com Google
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#fcfcfc] overflow-hidden">
      {/* Sidebar */}
      <motion.aside 
        animate={{ width: isSidebarExpanded ? 280 : 80 }}
        className="shrink-0 bg-white border-r border-[#f0f0f0] z-40 flex flex-col transition-all duration-300 shadow-sm"
      >
        <div className="h-24 flex items-center px-6 border-b border-[#f0f0f0] justify-between shrink-0">
          {isSidebarExpanded && (
            <motion.span 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="font-bold text-lg text-[#002d58] whitespace-nowrap"
            >
              Painel SOF
            </motion.span>
          )}
          <Button variant="ghost" size="icon" onClick={() => setIsSidebarExpanded(!isSidebarExpanded)} className="text-[#666666] hover:bg-[#f8f9fa] rounded-xl shrink-0">
            <Menu className="w-5 h-5" />
          </Button>
        </div>
        
        <div className="flex-1 py-6 px-4 space-y-2 overflow-y-auto">
          <button
            onClick={() => setActiveTab('requests')}
            className={cn(
              "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all font-bold text-xs uppercase tracking-widest",
              activeTab === 'requests' ? "bg-[#002d58] text-white shadow-md shadow-blue-900/10" : "text-[#666666] hover:bg-[#f8f9fa]"
            )}
          >
            <Inbox className="w-5 h-5 shrink-0" />
            {isSidebarExpanded && (
              <span className="flex-1 text-left whitespace-nowrap">Solicitações</span>
            )}
            {isSidebarExpanded && requests.length > 0 && (
              <span className={cn(
                "text-[9px] w-5 h-5 flex items-center justify-center rounded-full shrink-0",
                activeTab === 'requests' ? "bg-white text-[#002d58]" : "bg-[#002d58] text-white"
              )}>
                {requests.length}
              </span>
            )}
          </button>

          {userRole === 'admin' && (
            <button
              onClick={() => setActiveTab('calendar')}
              className={cn(
                "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all font-bold text-xs uppercase tracking-widest",
                activeTab === 'calendar' ? "bg-[#002d58] text-white shadow-md shadow-blue-900/10" : "text-[#666666] hover:bg-[#f8f9fa]"
              )}
            >
              <CalendarIcon className="w-5 h-5 shrink-0" />
              {isSidebarExpanded && <span className="whitespace-nowrap">Calendário</span>}
            </button>
          )}

          {userRole === 'admin' && (
            <button
              onClick={() => setActiveTab('agenda')}
              className={cn(
                "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all font-bold text-xs uppercase tracking-widest",
                activeTab === 'agenda' ? "bg-[#002d58] text-white shadow-md shadow-blue-900/10" : "text-[#666666] hover:bg-[#f8f9fa]"
              )}
            >
              <List className="w-5 h-5 shrink-0" />
              {isSidebarExpanded && <span className="whitespace-nowrap">Agenda Global</span>}
            </button>
          )}

          <button
            onClick={() => setActiveTab('availability')}
            className={cn(
              "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all font-bold text-xs uppercase tracking-widest",
              activeTab === 'availability' ? "bg-[#002d58] text-white shadow-md shadow-blue-900/10" : "text-[#666666] hover:bg-[#f8f9fa]"
            )}
          >
            <Clock className="w-5 h-5 shrink-0" />
            {isSidebarExpanded && <span className="whitespace-nowrap">{userRole === 'admin' ? 'Gestão de Horários' : 'Disponibilidade'}</span>}
          </button>

          {userRole === 'admin' && (
            <button
              onClick={() => setActiveTab('waitlist')}
              className={cn(
                "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all font-bold text-xs uppercase tracking-widest",
                activeTab === 'waitlist' ? "bg-[#002d58] text-white shadow-md shadow-blue-900/10" : "text-[#666666] hover:bg-[#f8f9fa]"
              )}
            >
              <Inbox className="w-5 h-5 shrink-0" />
              {isSidebarExpanded && <span className="whitespace-nowrap">Fila de Espera</span>}
            </button>
          )}

          {userRole === 'admin' && (
            <button
              onClick={() => setActiveTab('consultants')}
              className={cn(
                "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all font-bold text-xs uppercase tracking-widest",
                activeTab === 'consultants' ? "bg-[#002d58] text-white shadow-md shadow-blue-900/10" : "text-[#666666] hover:bg-[#f8f9fa]"
              )}
            >
              <Users className="w-5 h-5 shrink-0" />
              {isSidebarExpanded && <span className="whitespace-nowrap">Consultores</span>}
            </button>
          )}
        </div>

        <div className="p-4 border-t border-[#f0f0f0] space-y-2 shrink-0">
          {onBack && (
            <Button 
              variant="ghost" 
              onClick={onBack}
              className="w-full justify-start text-[#666666] hover:bg-[#f8f9fa] rounded-xl font-bold text-xs uppercase tracking-widest gap-4 px-4 h-12"
            >
              <ChevronLeft className="w-5 h-5 shrink-0" />
              {isSidebarExpanded && <span>Voltar</span>}
            </Button>
          )}
          <Button 
            variant="ghost" 
            onClick={async () => {
              await auth.signOut();
              setIsLoggedIn(false);
            }}
            className="w-full justify-start text-[#999999] hover:text-red-600 hover:bg-red-50 rounded-xl font-bold text-xs uppercase tracking-widest gap-4 px-4 h-12"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            {isSidebarExpanded && <span>Sair</span>}
          </Button>
        </div>
      </motion.aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-[1400px] mx-auto px-6 py-12 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#f0f0f0] pb-12">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <h2 className="text-3xl font-bold tracking-tight text-[#1a1a1a]">
                  {activeTab === 'requests' && 'Solicitações'}
                  {activeTab === 'calendar' && 'Calendário'}
                  {activeTab === 'agenda' && 'Agenda Global'}
                  {activeTab === 'availability' && (userRole === 'admin' ? 'Gestão de Horários' : 'Minha Disponibilidade')}
                  {activeTab === 'consultants' && 'Consultores'}
                  {activeTab === 'waitlist' && 'Fila de Espera'}
                </h2>
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
                  Ativo
                </Badge>
              </div>
              <p className="text-[#666666] font-medium">{auth.currentUser?.email}</p>
            </div>
          </div>

          {activeTab === 'requests' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4">
            {requests.map((req) => (
              <motion.div 
                key={req.id} 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex flex-col p-6 rounded-3xl border border-[#f0f0f0] bg-white hover:shadow-xl hover:shadow-blue-900/5 transition-all gap-6"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-[#f8f9fa] flex items-center justify-center shrink-0">
                      <Users className="w-6 h-6 text-[#002d58]" />
                    </div>
                    <div className="space-y-1">
                      <p className="font-bold text-[#1a1a1a]">{req.user}</p>
                      <p className="text-xs font-medium text-[#999999]">{req.email} • {req.celular}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-8">
                      <div className="flex flex-col items-end gap-1">
                        <div className={cn(
                          "flex items-center gap-2",
                          req.slotId === 'waitlist' ? "text-amber-600" : "text-[#666666]"
                        )}>
                          {req.slotId === 'waitlist' ? <Inbox className="w-4 h-4" /> : <CalendarIcon className="w-4 h-4" />}
                          <span className="text-sm font-bold">
                            {req.slot}
                            {req.date && req.slotId !== 'waitlist' && (
                              <span className="ml-2 text-xs text-[#999999]">
                                ({format(new Date(req.date + 'T12:00:00'), 'dd/MM/yyyy')})
                              </span>
                            )}
                          </span>
                        </div>
                        {req.slotId === 'waitlist' && req.waitlistPreferences && (
                          <Badge variant="outline" className="text-[9px] border-amber-200 text-amber-700 bg-amber-50">
                            Possui Preferências
                          </Badge>
                        )}
                        {req.quizResult && (
                          <Badge variant="secondary" className="bg-blue-50 text-blue-700 border-blue-100 text-[10px] font-bold">
                            Score: {req.quizResult.total}/95
                          </Badge>
                        )}
                      </div>
                    <div className="flex gap-2">
                      {req.slotId === 'waitlist' ? (
                        <Button 
                          onClick={() => {
                            setSelectedWaitlistReq(req);
                            setOfferModalOpen(true);
                          }}
                          size="sm" 
                          className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl px-6 h-10 font-bold text-xs"
                        >
                          Oferecer Horário
                        </Button>
                      ) : (
                        <Button 
                          onClick={() => handleConfirmRequest(req)}
                          size="sm" 
                          className="bg-[#002d58] hover:bg-[#001d38] rounded-xl px-6 h-10 font-bold text-xs"
                        >
                          Confirmar
                        </Button>
                      )}
                      <Button 
                        onClick={() => handleRefuseRequest(req)}
                        variant="ghost"
                        size="sm" 
                        className="text-red-600 hover:bg-red-50 rounded-xl px-4 h-10 font-bold text-xs"
                      >
                        Recusar
                      </Button>
                      <Button 
                        onClick={() => setExpandedReq(expandedReq === req.id ? null : req.id)}
                        variant="outline" 
                        size="sm" 
                        className="rounded-xl px-4 h-10 font-bold text-xs border-[#f0f0f0]"
                      >
                        {expandedReq === req.id ? 'Ocultar' : 'Ver Detalhes'}
                      </Button>
                    </div>
                  </div>
                </div>

                {expandedReq === req.id && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="pt-6 border-t border-[#f0f0f0] space-y-6"
                  >
                    {req.slotId === 'waitlist' && req.waitlistPreferences && (
                      <div className="p-5 bg-amber-50 border border-amber-100 rounded-2xl space-y-2">
                        <h4 className="text-[10px] font-bold text-amber-800 uppercase tracking-widest flex items-center gap-2">
                          <MessageSquare className="w-3 h-3" />
                          Preferências de Horário (Fila de Espera)
                        </h4>
                        <p className="text-sm text-amber-900 whitespace-pre-wrap font-medium leading-relaxed">
                          {req.waitlistPreferences}
                        </p>
                      </div>
                    )}

                    {req.quizResult && (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {Object.entries(req.quizResult.categories || {}).map(([cat, score]: any) => (
                            <div key={cat} className="p-4 bg-[#f8f9fa] rounded-2xl">
                              <p className="text-[10px] font-bold text-[#999999] uppercase tracking-wider mb-1">{cat}</p>
                              <p className="text-lg font-bold text-[#002d58]">{typeof score === 'object' ? score.soma : score} pts</p>
                            </div>
                          ))}
                        </div>
                        
                        <div className="space-y-3">
                          <h4 className="text-xs font-bold text-[#1a1a1a] uppercase tracking-widest">Respostas Detalhadas</h4>
                          <div className="grid grid-cols-1 gap-2">
                            {Object.entries(req.quizResult.respostas || {}).map(([qId, value]: any) => {
                              const pergunta = PERGUNTAS.find(p => p.id === qId);
                              return (
                                <div key={qId} className="flex justify-between items-center p-3 bg-white border border-[#f0f0f0] rounded-xl text-xs">
                                  <span className="text-[#666666] font-medium">{pergunta?.texto}</span>
                                  <span className="font-bold text-[#002d58] shrink-0 ml-4">{value} pts</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    )}
                  </motion.div>
                )}
              </motion.div>
            ))}
            {requests.length === 0 && (
              <div className="text-center py-20 bg-[#f8f9fa] rounded-[40px] border border-dashed border-[#e5e5e5]">
                <Clock className="w-12 h-12 text-[#cccccc] mx-auto mb-4" />
                <p className="text-[#999999] font-bold text-xs uppercase tracking-widest">Nenhuma solicitação pendente</p>
              </div>
            )}
          </div>
            </div>
          )}

          {activeTab === 'calendar' && userRole === 'admin' && (
            <div className="space-y-8">
              <CalendarView 
                slots={allSlots} 
                consultants={consultants} 
                onCancelAppointment={(id) => {
                  setAppointmentToCancel(id);
                  setCancelModalOpen(true);
                }}
              />
            </div>
          )}

          {activeTab === 'agenda' && userRole === 'admin' && (
            <div className="space-y-10">
              {/* Manual Slot Creation Form */}
              <div className="bg-white p-10 rounded-[40px] border border-[#f0f0f0] space-y-8 shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center">
                    <PlusCircle className="w-7 h-7 text-[#002d58]" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-2xl font-bold text-[#1a1a1a]">Agendamento Manual</h3>
                    <p className="text-xs text-[#999999] font-medium uppercase tracking-widest">Crie um novo slot diretamente na agenda</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase tracking-widest text-[#999999]">Consultor</Label>
                    <Select value={newManualSlot.consultantEmail} onValueChange={(v) => setNewManualSlot({...newManualSlot, consultantEmail: v})}>
                      <SelectTrigger className="bg-[#f8f9fa] border-none h-12 rounded-xl px-4 font-bold text-sm">
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent>
                        {(consultants || []).map(c => (
                          <SelectItem key={c.id} value={c.email}>{c.nome}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase tracking-widest text-[#999999]">Dia</Label>
                    <Select value={newManualSlot.dia} onValueChange={(v) => setNewManualSlot({...newManualSlot, dia: v})}>
                      <SelectTrigger className="bg-[#f8f9fa] border-none h-12 rounded-xl px-4 font-bold text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Segunda-feira">Segunda-feira</SelectItem>
                        <SelectItem value="Terça-feira">Terça-feira</SelectItem>
                        <SelectItem value="Quarta-feira">Quarta-feira</SelectItem>
                        <SelectItem value="Quinta-feira">Quinta-feira</SelectItem>
                        <SelectItem value="Sexta-feira">Sexta-feira</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase tracking-widest text-[#999999]">Início</Label>
                    <Input 
                      type="time" 
                      value={newManualSlot.inicio} 
                      onChange={(e) => setNewManualSlot({...newManualSlot, inicio: e.target.value})}
                      className="bg-[#f8f9fa] border-none h-12 rounded-xl px-4 font-bold text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase tracking-widest text-[#999999]">Fim</Label>
                    <Input 
                      type="time" 
                      value={newManualSlot.fim} 
                      onChange={(e) => setNewManualSlot({...newManualSlot, fim: e.target.value})}
                      className="bg-[#f8f9fa] border-none h-12 rounded-xl px-4 font-bold text-sm"
                    />
                  </div>
                  <Button 
                    onClick={handleCreateManualSlot}
                    className="bg-[#002d58] hover:bg-[#001d38] rounded-xl h-12 font-bold text-xs uppercase tracking-widest"
                  >
                    Criar Slot
                  </Button>
                </div>
              </div>

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-8 rounded-[32px] border border-[#f0f0f0] shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center">
                    <Filter className="w-6 h-6 text-[#002d58]" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-xl font-bold text-[#1a1a1a]">Agenda Global</h3>
                    <p className="text-xs text-[#999999] font-medium uppercase tracking-widest">Lista detalhada de todos os horários</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Select value={filterConsultant} onValueChange={setFilterConsultant}>
                    <SelectTrigger className="w-[200px] bg-[#f8f9fa] border-none rounded-xl h-12 text-xs font-bold uppercase tracking-wider">
                      <SelectValue placeholder="Consultor" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os Consultores</SelectItem>
                      {(consultants || []).map(c => (
                        <SelectItem key={c.id} value={c.email}>{c.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={filterStatus} onValueChange={setFilterStatus}>
                    <SelectTrigger className="w-[160px] bg-[#f8f9fa] border-none rounded-xl h-12 text-xs font-bold uppercase tracking-wider">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os Status</SelectItem>
                      <SelectItem value="aberto">Livre (Aberto)</SelectItem>
                      <SelectItem value="reservado">Reservado (Pendente)</SelectItem>
                      <SelectItem value="confirmado">Confirmado (Aprovado)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {allSlots
                  .filter(s => s && (filterConsultant === 'all' || (s.consultantEmails && s.consultantEmails.includes(filterConsultant))))
                  .filter(s => s && (filterStatus === 'all' || s.status === filterStatus))
                  .sort((a, b) => a.inicio.localeCompare(b.inicio))
                  .map((slot) => (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      key={slot.id} 
                      className="p-5 rounded-[24px] border border-[#f0f0f0] bg-white hover:border-[#002d58]/20 hover:shadow-lg transition-all space-y-4"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                            <Clock className="w-4 h-4 text-[#002d58]" />
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[10px] font-bold text-[#999999] uppercase tracking-widest">{slot.dia}</span>
                            <span className="font-bold text-[#1a1a1a] text-sm">{slot.inicio} - {slot.fim}</span>
                          </div>
                        </div>
                        <Badge className={cn(
                          "text-[8px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full",
                          slot.status === 'aberto' ? "bg-green-100 text-green-700" :
                          slot.status === 'confirmado' ? "bg-blue-100 text-blue-700" :
                          "bg-amber-100 text-amber-700"
                        )}>
                          {slot.status}
                        </Badge>
                      </div>
                      
                      <div className="flex flex-wrap gap-1.5">
                        {(slot.consultantEmails || []).map(email => (
                          <div key={email} className="flex items-center gap-1.5 bg-[#f8f9fa] px-2 py-1 rounded-md border border-[#f0f0f0]">
                            <Users className="w-3 h-3 text-[#999999]" />
                            <span className="text-[9px] font-bold text-[#666666]">{getConsultantName(email, consultants)}</span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  ))}
              </div>
            </div>
          )}

          {activeTab === 'availability' && (
            <div className="space-y-8">
              <div className="bg-white p-10 rounded-[40px] border border-[#f0f0f0] space-y-10 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-5">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center">
                  <Clock className="w-7 h-7 text-[#002d58]" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-2xl font-bold text-[#1a1a1a]">
                    {adminManageEmail ? `Gerenciando: ${adminManageEmail}` : 'Gestão de Disponibilidade'}
                  </h3>
                  <p className="text-xs text-[#999999] font-medium uppercase tracking-widest">
                    {adminManageEmail ? 'Como administrador, você está editando os horários deste consultor' : 'Defina os horários em que você estará disponível para atendimentos'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {adminManageEmail && (
                  <Button 
                    variant="ghost" 
                    onClick={() => {
                      setAdminManageEmail(null);
                      setAdminSlots([]);
                    }}
                    className="text-red-600 hover:bg-red-50 rounded-xl font-bold text-[10px] uppercase tracking-widest h-12 px-6"
                  >
                    Sair do Modo Edição
                  </Button>
                )}
                <Button 
                  onClick={addSlot} 
                  className="bg-[#002d58] hover:bg-[#001d38] text-white rounded-2xl px-8 h-12 font-bold text-[10px] uppercase tracking-widest shadow-lg shadow-blue-900/10 transition-all flex items-center gap-2"
                >
                  <PlusCircle className="w-4 h-4" />
                  Novo Horário
                </Button>
              </div>
            </div>

            <div className="space-y-4">
              {((adminManageEmail ? adminSlots : mySlots) || []).map((slot) => (
              <motion.div 
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={slot.id} 
                className="flex flex-col lg:flex-row gap-4 p-6 rounded-[24px] border border-[#f0f0f0] items-start lg:items-end bg-white shadow-sm hover:shadow-md transition-all"
              >
                <div className="flex-1 space-y-2 w-full min-w-[200px]">
                  <div className="flex items-center justify-between px-1">
                    <Label className="text-[10px] font-bold uppercase tracking-widest text-[#999999]">Dia da Semana</Label>
                    {slot.status && slot.status !== 'aberto' && (
                      <Badge className={cn(
                        "text-[8px] font-bold uppercase tracking-widest px-2 py-0 rounded-full",
                        slot.status === 'confirmado' ? "bg-blue-100 text-blue-700" : "bg-amber-100 text-amber-700"
                      )}>
                        {slot.status}
                      </Badge>
                    )}
                  </div>
                  <div className="relative">
                    <CalendarIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#999999] z-10" />
                    <Select value={slot.dia} onValueChange={(val) => updateLocalSlot(slot.id, 'dia', val)}>
                      <SelectTrigger className="bg-[#f8f9fa] border-none h-11 rounded-xl pl-11 pr-4 font-bold text-sm text-[#1a1a1a] shadow-none w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Segunda-feira">Segunda-feira</SelectItem>
                        <SelectItem value="Terça-feira">Terça-feira</SelectItem>
                        <SelectItem value="Quarta-feira">Quarta-feira</SelectItem>
                        <SelectItem value="Quinta-feira">Quinta-feira</SelectItem>
                        <SelectItem value="Sexta-feira">Sexta-feira</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="flex gap-4 w-full lg:w-auto">
                  <div className="flex-1 lg:flex-none">
                    <TimePicker 
                      label="Início" 
                      value={slot.inicio} 
                      onChange={(val) => updateLocalSlot(slot.id, 'inicio', val)} 
                    />
                  </div>

                  <div className="flex-1 lg:flex-none">
                    <TimePicker 
                      label="Fim" 
                      value={slot.fim} 
                      onChange={(val) => updateLocalSlot(slot.id, 'fim', val)} 
                    />
                  </div>
                </div>

                <div className="lg:pb-1 self-end lg:self-auto flex items-center gap-2">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => removeSlot(slot.id)} 
                    className="text-[#cccccc] hover:text-red-600 hover:bg-red-50 h-11 w-11 rounded-xl transition-colors group"
                    title="Remover Horário"
                  >
                    <XCircle className="w-5 h-5 group-hover:scale-110 transition-transform" />
                  </Button>
                </div>
              </motion.div>
            ))}
            </div>
            
            {(adminManageEmail ? adminSlots : mySlots).length > 0 && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="pt-6">
                <Button 
                  className="w-full h-16 bg-[#002d58] hover:bg-[#001d38] text-white font-bold rounded-[24px] shadow-xl shadow-blue-900/20 transition-all text-sm uppercase tracking-widest" 
                  onClick={handleSaveAvailability}
                >
                  {adminManageEmail ? `Salvar Horários de ${adminManageEmail}` : 'Salvar e Publicar Disponibilidade'}
                </Button>
              </motion.div>
            )}

            {(adminManageEmail ? adminSlots : mySlots).length === 0 && (
              <div className="text-center py-32 bg-[#f8f9fa] rounded-[48px] border-2 border-dashed border-[#e5e5e5] space-y-6">
                <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center mx-auto shadow-sm">
                  <CalendarIcon className="w-10 h-10 text-[#cccccc]" />
                </div>
                <div className="space-y-2">
                  <p className="text-[#1a1a1a] font-bold">Nenhum horário definido</p>
                  <p className="text-xs text-[#999999] font-medium">Comece adicionando seus períodos de atendimento.</p>
                </div>
                <Button variant="outline" onClick={addSlot} className="border-[#002d58] text-[#002d58] hover:bg-blue-50 rounded-xl font-bold text-[10px] uppercase tracking-widest px-8 h-12">
                  Adicionar Primeiro Horário
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'consultants' && userRole === 'admin' && (
        <div className="space-y-10">
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 items-start">
            <div className="xl:col-span-1 bg-white p-10 rounded-[40px] border border-[#f0f0f0] space-y-8 shadow-sm h-full">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center">
                  <UserPlus className="w-7 h-7 text-[#002d58]" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-2xl font-bold text-[#1a1a1a]">Novo Consultor</h3>
                  <p className="text-xs text-[#999999] font-medium uppercase tracking-widest">Adicione um novo membro à equipe</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase tracking-widest text-[#999999] ml-1">Nome Completo</Label>
                  <div className="relative">
                    <Users className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#999999]" />
                    <Input 
                      value={newConsultantNome} 
                      onChange={(e) => setNewConsultantNome(e.target.value)}
                      placeholder="Ex: Guilherme Moreira" 
                      className="bg-[#f8f9fa] border-none h-14 rounded-2xl pl-12 font-bold text-sm focus-visible:ring-2 focus-visible:ring-[#002d58]/10" 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase tracking-widest text-[#999999] ml-1">E-mail Google</Label>
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#999999]" />
                    <Input 
                      value={newConsultantEmail} 
                      onChange={(e) => setNewConsultantEmail(e.target.value)}
                      placeholder="exemplo@gmail.com" 
                      className="bg-[#f8f9fa] border-none h-14 rounded-2xl pl-12 font-bold text-sm focus-visible:ring-2 focus-visible:ring-[#002d58]/10" 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase tracking-widest text-[#999999] ml-1">Função</Label>
                  <Select value={newConsultantRole} onValueChange={(v: UserRole) => setNewConsultantRole(v)}>
                    <SelectTrigger className="bg-[#f8f9fa] border-none h-14 rounded-2xl px-6 font-bold text-sm focus:ring-2 focus:ring-[#002d58]/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="consultant">Consultor</SelectItem>
                      <SelectItem value="sof_consultant">SOF Consultor (Supervisor)</SelectItem>
                      <SelectItem value="admin">Administrador</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button 
                  onClick={async () => {
                    if (!newConsultantNome || !newConsultantEmail) {
                      toast.error('Preencha todos os campos.');
                      return;
                    }
                    toast.loading('Cadastrando...', { id: 'add-cons' });
                    const c = await dataService.addConsultant(newConsultantNome, newConsultantEmail, newConsultantRole);
                    if (c) {
                      setConsultants([...consultants, c]);
                      setNewConsultantNome('');
                      setNewConsultantEmail('');
                      toast.success('Consultor cadastrado com sucesso!', { id: 'add-cons' });
                    } else {
                      toast.error('Erro ao cadastrar consultor.', { id: 'add-cons' });
                    }
                  }}
                  className="w-full bg-[#002d58] hover:bg-[#001d38] rounded-2xl h-14 font-bold text-xs uppercase tracking-widest shadow-xl shadow-blue-900/10 transition-all"
                >
                  Cadastrar Consultor
                </Button>
              </div>
            </div>

            <div className="xl:col-span-2 space-y-6">
              <div className="flex items-center justify-between mb-2 px-2">
                <h3 className="text-xl font-bold text-[#1a1a1a]">Membros da Equipe</h3>
                <Badge variant="outline" className="rounded-full px-4 py-1 text-[10px] font-bold uppercase tracking-widest border-[#f0f0f0] text-[#999999]">
                  {(consultants || []).length} Consultores
                </Badge>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {(consultants || []).map((c) => (
                  <motion.div 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    key={c.id} 
                    className="flex flex-col p-6 rounded-[32px] border border-[#f0f0f0] bg-white group hover:border-[#002d58]/20 hover:shadow-xl hover:shadow-blue-900/5 transition-all gap-6"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-[#f8f9fa] flex items-center justify-center group-hover:bg-blue-50 transition-colors shrink-0">
                          <Users className="w-7 h-7 text-[#002d58]" />
                        </div>
                        <div className="space-y-0.5">
                          <p className="font-bold text-[#1a1a1a] text-lg leading-tight">{c.nome}</p>
                          <p className="text-[10px] font-bold text-[#999999] uppercase tracking-widest">{c.role || 'consultant'}</p>
                        </div>
                      </div>
                      <Badge className={cn(
                        "px-4 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest border-none",
                        c.status === 'ATIVO' ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-400'
                      )}>
                        {c.status}
                      </Badge>
                    </div>
                    
                    <div className="space-y-4">
                      <p className="text-xs font-medium text-[#666666] bg-[#f8f9fa] p-3 rounded-xl border border-[#f0f0f0] truncate">
                        {c.email}
                      </p>
                      
                      {userRole === 'admin' && (
                        <div className="flex items-center gap-2 pt-2">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={async () => {
                              setAdminManageEmail(c.email);
                              const slots = await dataService.getConsultantSlots(c.email);
                              setAdminSlots(slots);
                              // Switch to availability tab
                              setActiveTab('availability');
                            }}
                            className="flex-1 border-[#002d58] text-[#002d58] hover:bg-blue-50 rounded-xl font-bold text-[10px] uppercase tracking-widest h-11"
                          >
                            Gerenciar Horários
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={async () => {
                              if (confirm(`Deseja realmente desativar ${c.nome}?`)) {
                                await dataService.deleteConsultant(c.id);
                                setConsultants((consultants || []).map(con => con.id === c.id ? { ...con, status: 'INATIVO' } : con));
                                toast.success('Consultor desativado.');
                              }
                            }}
                            className="text-[#cccccc] hover:text-red-600 h-11 w-11 rounded-xl hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-5 h-5" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'waitlist' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4">
            {waitlistRequests.length === 0 ? (
              <div className="py-20 text-center space-y-4 bg-white rounded-[40px] border border-[#f0f0f0]">
                <Inbox className="w-12 h-12 text-[#cccccc] mx-auto" />
                <p className="text-sm font-bold text-[#999999] uppercase tracking-[0.2em]">Fila de espera vazia</p>
              </div>
            ) : (
              waitlistRequests.map((req) => (
                <motion.div 
                  key={req.id} 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col md:flex-row md:items-center justify-between p-6 rounded-3xl border border-[#f0f0f0] bg-white hover:shadow-xl hover:shadow-blue-900/5 transition-all gap-6"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-[#f8f9fa] flex items-center justify-center shrink-0">
                      <Users className="w-6 h-6 text-[#002d58]" />
                    </div>
                    <div className="space-y-1">
                      <p className="font-bold text-[#1a1a1a]">{req.user}</p>
                      <p className="text-xs font-medium text-[#999999]">{req.email} • {req.celular}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <Button 
                      onClick={() => {
                        setSelectedWaitlistReq(req);
                        setOfferModalOpen(true);
                      }}
                      size="sm" 
                      className="bg-[#002d58] hover:bg-[#001d38] rounded-xl px-6 h-10 font-bold text-xs"
                    >
                      Oferecer Horário
                    </Button>
                    <Button 
                      onClick={() => setExpandedReq(expandedReq === req.id ? null : req.id)}
                      variant="outline" 
                      size="sm" 
                      className="rounded-xl px-4 h-10 font-bold text-xs border-[#f0f0f0]"
                    >
                      {expandedReq === req.id ? 'Ocultar' : 'Ver Detalhes'}
                    </Button>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>
      )}
      </div>
      </main>

      {/* Cancel Modal */}
      <AnimatePresence>
        {cancelModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-[32px] p-8 max-w-md w-full shadow-2xl space-y-6"
            >
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-[#1a1a1a]">Cancelar Agendamento</h3>
                <p className="text-sm text-[#666666]">
                  Tem certeza que deseja cancelar este agendamento? Um e-mail será enviado ao atendido informando o cancelamento e sugerindo novos horários.
                </p>
              </div>

              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase tracking-widest text-[#999999]">Motivo do Cancelamento</Label>
                <textarea 
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full min-h-[100px] p-4 rounded-2xl border border-[#f0f0f0] bg-[#f8f9fa] text-sm focus:outline-none focus:border-[#002d58]/20 transition-all resize-none"
                  placeholder="Explique o motivo para o atendido..."
                />
              </div>

              <div className="flex gap-3 pt-2">
                <Button 
                  variant="ghost" 
                  onClick={() => {
                    setCancelModalOpen(false);
                    setAppointmentToCancel(null);
                    setCancelReason('');
                  }}
                  className="flex-1 h-12 rounded-xl font-bold text-xs uppercase tracking-widest"
                >
                  Voltar
                </Button>
                <Button 
                  onClick={handleCancelAppointment}
                  className="flex-1 h-12 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs uppercase tracking-widest shadow-lg shadow-red-900/10"
                >
                  Confirmar Cancelamento
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Offer Modal */}
      <AnimatePresence>
        {offerModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-[32px] p-8 max-w-md w-full shadow-2xl space-y-6"
            >
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-[#1a1a1a]">Oferecer Horário</h3>
                <p className="text-sm text-[#666666]">
                  Selecione um horário disponível para oferecer a <strong>{selectedWaitlistReq?.user}</strong>.
                </p>
              </div>

              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase tracking-widest text-[#999999]">Horários Disponíveis</Label>
                <Select value={selectedOfferSlotId} onValueChange={setSelectedOfferSlotId}>
                  <SelectTrigger className="w-full bg-[#f8f9fa] border-none rounded-xl h-12 text-xs font-bold uppercase tracking-wider">
                    <SelectValue placeholder="Selecione um horário..." />
                  </SelectTrigger>
                  <SelectContent>
                    {(allSlots || [])
                      .filter(s => s && s.status === 'aberto')
                      .sort((a, b) => a.inicio.localeCompare(b.inicio))
                      .map(s => (
                        <SelectItem key={s.id} value={s.id}>{s.dia}, {s.inicio} - {s.fim}</SelectItem>
                      ))
                    }
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-3 pt-2">
                <Button 
                  variant="ghost" 
                  onClick={() => {
                    setOfferModalOpen(false);
                    setSelectedWaitlistReq(null);
                    setSelectedOfferSlotId('');
                  }}
                  className="flex-1 h-12 rounded-xl font-bold text-xs uppercase tracking-widest"
                >
                  Cancelar
                </Button>
                <Button 
                  onClick={handleOfferSlot}
                  disabled={!selectedOfferSlotId}
                  className="flex-1 h-12 bg-[#002d58] hover:bg-[#001d38] text-white rounded-xl font-bold text-xs uppercase tracking-widest shadow-lg shadow-blue-900/10"
                >
                  Enviar Oferta
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
