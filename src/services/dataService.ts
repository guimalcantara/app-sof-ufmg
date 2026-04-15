/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  addDoc,
  deleteDoc,
  serverTimestamp,
  limit,
  getDocFromServer,
  runTransaction,
  arrayUnion
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserData, QuizResult, Slot, Appointment, UserRole, AppointmentStatus } from '../types';
import { BANDS, PERGUNTAS } from '../constants';

export const dataService = {
  async testConnection() {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error("Please check your Firebase configuration.");
      }
    }
  },

  async saveUser(userData: UserData) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}`;
    try {
      await setDoc(doc(db, 'users', auth.currentUser.uid), {
        uid: auth.currentUser.uid,
        nome: userData.nome,
        email: userData.email,
        celular: userData.celular,
        role: 'user' // Default role
      }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async saveQuizResult(userData: UserData, result: QuizResult) {
    if (!auth.currentUser) return;
    
    // First ensure user is saved
    await this.saveUser(userData);

    const path = 'quiz_results';
    try {
      await addDoc(collection(db, path), {
        userId: auth.currentUser.uid,
        userName: userData.nome,
        userEmail: userData.email,
        total: result.total,
        categories: result.categories,
        respostas: result.respostas, // Store raw answers for detailed analysis
        timestamp: Date.now()
      });

      // Email sending moved to scheduling confirmation or disabled as per user request
      // await this.sendQuizResultEmail(userData, result);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async sendQuizResultEmail(userData: UserData, result: QuizResult) {
    const scriptUrl = import.meta.env.VITE_APPS_SCRIPT_URL;
    console.log('Apps Script URL status:', scriptUrl ? 'Loaded' : 'Not Found');
    if (!scriptUrl) {
      console.warn('VITE_APPS_SCRIPT_URL not set. Email not sent.');
      return;
    }

    // Prepare detailed analysis for the email
    const band = BANDS.find(b => result.total >= b.min && result.total <= b.max) || BANDS[0];
    
    try {
      await fetch(scriptUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'sendEmail',
          email: userData.email,
          nome: userData.nome,
          total: result.total,
          band: band,
          categories: result.categories,
          // Send raw answers for detailed items in the email if needed
          respostas: result.respostas 
        })
      });
      console.log('Detailed email request sent to Apps Script');
    } catch (error) {
      console.error('Error sending email via Apps Script:', error);
    }
  },

  async notifyWaitlistEntry(userData: UserData) {
    const scriptUrl = import.meta.env.VITE_APPS_SCRIPT_URL;
    if (!scriptUrl) return;

    try {
      await fetch(scriptUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'notifyWaitlist',
          email: userData.email,
          nome: userData.nome,
          sofEmail: 'sof.financas.ufmg@gmail.com'
        })
      });
    } catch (error) {
      console.error('Error notifying waitlist:', error);
    }
  },

  async notifyConsultantAccess(consultant: { nome: string, email: string }) {
    const scriptUrl = import.meta.env.VITE_APPS_SCRIPT_URL;
    if (!scriptUrl) return;

    try {
      await fetch(scriptUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'notifyConsultant',
          email: consultant.email,
          nome: consultant.nome
        })
      });
    } catch (error) {
      console.error('Error notifying consultant:', error);
    }
  },

  async getUserData(uid: string): Promise<UserData | null> {
    const path = `users/${uid}`;
    try {
      const snap = await getDoc(doc(db, 'users', uid));
      return snap.exists() ? snap.data() as UserData : null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
      return null;
    }
  },

  async isConsultant(email: string): Promise<boolean> {
    if (['sof.financas.ufmg@gmail.com', 'guimalcantara@gmail.com', 'aureliano.bressan@gmail.com'].includes(email)) return true;
    const path = 'consultants';
    try {
      const q = query(collection(db, path), where('email', '==', email), where('status', '==', 'ATIVO'));
      const snapshot = await getDocs(q);
      return !snapshot.empty;
    } catch (error) {
      console.error('Error checking consultant status:', error);
      return false;
    }
  },

  async getUserRole(email: string): Promise<UserRole> {
    const lowerEmail = email.toLowerCase();
    if (['sof.financas.ufmg@gmail.com', 'guimalcantara@gmail.com', 'aureliano.bressan@gmail.com'].includes(lowerEmail)) return 'admin';
    // Check if it's a SOF Consultant (special email or role in DB)
    const consultantPath = 'consultants';
    const q = query(collection(db, consultantPath), where('email', '==', lowerEmail));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const data = snap.docs[0].data();
      return data.role || 'consultant';
    }
    return 'user';
  },

  async initializeConsultants() {
    // Only admin (SOF) should call this, but we can make it idempotent
    const consultants = [
      { id: '1', nome: 'Guilherme Moreira e Alcântara', email: 'guimalcantara@gmail.com', status: 'ATIVO' }
    ];

    for (const c of consultants) {
      const docRef = doc(db, 'consultants', c.id);
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists()) {
        await setDoc(docRef, c);
        await this.notifyConsultantAccess(c);
      }
    }
  },

  async notifyWaitlist() {
    const scriptUrl = import.meta.env.VITE_APPS_SCRIPT_URL;
    if (!scriptUrl) return;

    try {
      // Get waitlist users
      const q = query(collection(db, 'appointments'), where('status', '==', 'fila_de_espera'));
      const snap = await getDocs(q);
      const emails = snap.docs.map(doc => doc.data().email).filter(Boolean);

      if (emails.length === 0) return;

      await fetch(scriptUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'notifyWaitlist',
          emails: emails
        })
      });
    } catch (error) {
      console.error('Error notifying waitlist:', error);
    }
  },

  async registerInterest(slotId: string, userEmail: string) {
    const path = `slots/${slotId}/interests`;
    try {
      await setDoc(doc(db, path, userEmail), {
        email: userEmail,
        timestamp: Date.now()
      });
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
      return false;
    }
  },

  async notifyInterests(slotId: string, slotLabel: string) {
    const scriptUrl = import.meta.env.VITE_APPS_SCRIPT_URL;
    if (!scriptUrl) return;

    try {
      const q = collection(db, `slots/${slotId}/interests`);
      const snap = await getDocs(q);
      const emails = snap.docs.map(doc => doc.id);

      if (emails.length === 0) return;

      await fetch(scriptUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'notifyInterest',
          emails: emails,
          slotLabel: slotLabel
        })
      });
      
      // Clear interests after notifying
      for (const d of snap.docs) {
        await deleteDoc(d.ref);
      }
    } catch (error) {
      console.error('Error notifying interests:', error);
    }
  },
  async scheduleCalendarEvent(userData: UserData, slot: Slot) {
    const scriptUrl = import.meta.env.VITE_APPS_SCRIPT_URL;
    if (!scriptUrl) {
      console.warn('VITE_APPS_SCRIPT_URL not set. Event not created.');
      return;
    }

    try {
      await fetch(scriptUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'createEvent',
          email: userData.email,
          nome: userData.nome,
          consultantEmails: slot.consultantEmails,
          slotLabel: slot.label,
          timestamp: slot.timestamp
        })
      });
      console.log('Calendar event request sent to Apps Script');
    } catch (error) {
      console.error('Error creating calendar event via Apps Script:', error);
    }
  },

  async getAvailableSlots(): Promise<Slot[]> {
    const path = 'slots';
    try {
      const q = query(collection(db, path), where('status', '==', 'aberto'), orderBy('timestamp', 'asc'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Slot));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async getAppointmentsBySlot(slotId: string): Promise<Appointment[]> {
    const path = 'appointments';
    try {
      const q = query(collection(db, path), where('slotId', '==', slotId));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Appointment));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async updateAppointmentStatus(appointmentId: string, status: AppointmentStatus, log?: string) {
    const path = `appointments/${appointmentId}`;
    try {
      const appointmentRef = doc(db, 'appointments', appointmentId);
      const snap = await getDoc(appointmentRef);
      const currentLogs = snap.data()?.logs || [];
      
      await setDoc(appointmentRef, { 
        status,
        logs: log ? [...currentLogs, `${new Date().toISOString()}: ${log}`] : currentLogs
      }, { merge: true });
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
      return false;
    }
  },

  async submitAppointment(userData: UserData, slotSelections: { slotId: string, date: string }[], waitlistPreferences?: string) {
    if (!auth.currentUser) return;
    
    const path = 'appointments';
    try {
      if (slotSelections.length === 0) {
        // Waitlist entry
        const appointmentId = Math.random().toString(36).substr(2, 9);
        await setDoc(doc(db, path, appointmentId), {
          id: appointmentId,
          userId: auth.currentUser.uid,
          slotId: 'waitlist',
          status: 'pendente',
          timestamp: Date.now(),
          user: userData.nome,
          email: userData.email,
          waitlistPreferences: waitlistPreferences || ''
        });
        await this.notifyWaitlistEntry(userData);
      } else {
        for (const selection of slotSelections) {
          const { slotId, date } = selection;
          const appointmentId = Math.random().toString(36).substr(2, 9);
          await setDoc(doc(db, path, appointmentId), {
            id: appointmentId,
            userId: auth.currentUser.uid,
            slotId: slotId,
            date: date,
            status: 'pendente',
            timestamp: Date.now(),
            user: userData.nome,
            email: userData.email
          });

          // 1. Reserve the slot for this specific date
          const slotRef = doc(db, 'slots', slotId);
          await setDoc(slotRef, { 
            bookings: {
              [date]: 'reservado'
            }
          }, { merge: true });

          // 2. Notify consultants
          const slotSnap = await getDoc(slotRef);
          if (slotSnap.exists()) {
            const slotData = slotSnap.data() as Slot;
            if (slotData.consultantEmails && slotData.consultantEmails.length > 0) {
              for (const email of slotData.consultantEmails) {
                // Try to find consultant by email (ID)
                const consultantSnap = await getDoc(doc(db, 'consultants', email));
                let consultantName = 'Consultor';
                
                if (consultantSnap.exists()) {
                  consultantName = consultantSnap.data().nome;
                } else {
                  // Fallback: search by email field if ID is not email
                  const q = query(collection(db, 'consultants'), where('email', '==', email));
                  const qSnap = await getDocs(q);
                  if (!qSnap.empty) {
                    consultantName = qSnap.docs[0].data().nome;
                  }
                }
                
                await this.requestDecision(
                  email,
                  consultantName,
                  userData.nome,
                  slotData.label,
                  appointmentId
                );
              }
            } else {
              // No consultants assigned to this slot! Notify admin.
              console.warn(`No consultants assigned to slot ${slotId}. Notifying admin.`);
              await this.notifyAdminOfUnassignedSlot(userData, slotData.label);
            }
          }
        }
      }
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async notifyAdminOfUnassignedSlot(userData: UserData, slotLabel: string) {
    const scriptUrl = import.meta.env.VITE_APPS_SCRIPT_URL;
    if (!scriptUrl) return;
    try {
      await fetch(scriptUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'escalateToAdmin',
          adminEmail: 'sof.financas.ufmg@gmail.com',
          consultantName: 'NENHUM ATRIBUÍDO',
          nome: userData.nome,
          slotLabel: slotLabel
        })
      });
    } catch (e) { console.error(e); }
  },

  async getConsultantRequests(email: string) {
    const path = 'appointments';
    const lowerEmail = email.toLowerCase();
    try {
      const q = query(collection(db, path), where('status', '==', 'pendente'));
      const snapshot = await getDocs(q);
      
      const allRequests = await Promise.all(snapshot.docs.map(async (appointmentDoc) => {
        const data = appointmentDoc.data();
        
        // Fetch latest quiz result for this user
        const quizQ = query(
          collection(db, 'quiz_results'), 
          where('userId', '==', data.userId),
          orderBy('timestamp', 'desc'),
          limit(1)
        );
        const quizSnapshot = await getDocs(quizQ);
        const quizResult = quizSnapshot.empty ? null : quizSnapshot.docs[0].data();

        let slotLabel = 'Fila de Espera';
        let slotConsultantEmails: string[] = [];

        if (data.slotId !== 'waitlist') {
          const slotDoc = await getDoc(doc(db, 'slots', data.slotId));
          const slotData = slotDoc.data();
          slotLabel = slotData?.label || 'Horário Indefinido';
          slotConsultantEmails = (slotData?.consultantEmails || []).map((e: string) => e.toLowerCase());
        }
        
        return {
          id: appointmentDoc.id,
          userId: data.userId,
          slotId: data.slotId,
          user: data.user || 'Usuário Desconhecido',
          email: data.email || '',
          celular: data.celular || '',
          slot: slotLabel,
          status: data.status,
          quizResult: quizResult,
          createdAt: data.timestamp,
          slotConsultantEmails,
          waitlistPreferences: data.waitlistPreferences || '',
          date: data.date
        };
      }));

      const userRole = await this.getUserRole(lowerEmail);
      if (userRole === 'admin') {
        return allRequests;
      }

      // Consultants see their own slots OR waitlist items
      return allRequests.filter(req => 
        req.slotId === 'waitlist' || (req.slotConsultantEmails && req.slotConsultantEmails.includes(lowerEmail))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async getConsultants() {
    const path = 'consultants';
    try {
      const snapshot = await getDocs(collection(db, path));
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async updateConsultant(id: string, updates: any) {
    const path = `consultants/${id}`;
    try {
      await setDoc(doc(db, 'consultants', id), updates, { merge: true });
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async deleteConsultant(id: string) {
    const path = `consultants/${id}`;
    // We usually just deactivate instead of delete for record keeping
    try {
      await setDoc(doc(db, 'consultants', id), { status: 'INATIVO' }, { merge: true });
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async addConsultant(nome: string, email: string, role: UserRole = 'consultant') {
    const path = 'consultants';
    try {
      // Uniqueness check
      const docRef = doc(db, path, email);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        throw new Error('Já existe um consultor cadastrado com este e-mail.');
      }

      const consultant = { id: email, nome, email, status: 'ATIVO', role };
      await setDoc(docRef, consultant);
      await this.notifyConsultantAccess(consultant);
      return consultant;
    } catch (error) {
      if (error instanceof Error && error.message.includes('Já existe')) {
        throw error;
      }
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async getAllSlots(): Promise<Slot[]> {
    const path = 'slots';
    try {
      const snapshot = await getDocs(collection(db, path));
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Slot));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async updateSlot(slotId: string, updates: Partial<Slot>) {
    const path = `slots/${slotId}`;
    try {
      await setDoc(doc(db, 'slots', slotId), updates, { merge: true });
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async deleteSlot(slotId: string) {
    const path = `slots/${slotId}`;
    try {
      // In a real app we might use deleteDoc, but let's just mark as indisponivel
      await setDoc(doc(db, 'slots', slotId), { status: 'indisponivel' }, { merge: true });
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async getConsultantSlots(email: string): Promise<Slot[]> {
    const path = 'slots';
    const lowerEmail = email.toLowerCase();
    try {
      const q = query(collection(db, path), where('consultantEmails', 'array-contains', lowerEmail));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Slot));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async refuseAppointment(appointmentId: string) {
    const path = `appointments/${appointmentId}`;
    try {
      const appointmentRef = doc(db, 'appointments', appointmentId);
      const snap = await getDoc(appointmentRef);
      if (!snap.exists()) return false;
      
      const data = snap.data();
      const slotId = data.slotId;

      await setDoc(appointmentRef, { 
        status: 'recusado',
        logs: arrayUnion(`Recusado pelo consultor em ${new Date().toLocaleString()}`)
      }, { merge: true });

      if (slotId && slotId !== 'waitlist') {
        const date = data.date;
        if (date) {
          await setDoc(doc(db, 'slots', slotId), { 
            bookings: {
              [date]: 'aberto'
            }
          }, { merge: true });
        } else {
          await setDoc(doc(db, 'slots', slotId), { status: 'aberto' }, { merge: true });
        }
      }
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
      return false;
    }
  },

  async confirmAppointment(appointmentId: string, slotId: string, consultantEmail: string) {
    try {
      const lowerEmail = consultantEmail.toLowerCase();
      const userRole = await this.getUserRole(lowerEmail);
      const isAdmin = userRole === 'admin';

      const slotRef = doc(db, 'slots', slotId);
      const appointmentRef = doc(db, 'appointments', appointmentId);

      await runTransaction(db, async (transaction) => {
        const slotSnap = await transaction.get(slotRef);
        if (!slotSnap.exists()) throw new Error('Horário não encontrado.');
        const slotData = slotSnap.data() as Slot;

        // 1. Check if consultant is eligible (Admins bypass)
        const consultantEmails = (slotData.consultantEmails || []).map(e => e.toLowerCase());
        if (!isAdmin && !consultantEmails.includes(lowerEmail)) {
          throw new Error('Você não está vinculado a este horário.');
        }

        // 2. Check if already confirmed by this consultant
        const confirmedBy = (slotData.confirmedBy || []).map(e => e.toLowerCase());
        if (confirmedBy.includes(lowerEmail)) {
          throw new Error('Você já confirmou este atendimento.');
        }

        // 3. Check max 2 consultants
        if (confirmedBy.length >= 2) {
          throw new Error('Este horário já possui o número máximo de consultores confirmados.');
        }

        const newConfirmedBy = [...confirmedBy, consultantEmail];

        // 4. Update slot booking for the specific date
        const date = appointmentData.date;
        if (date) {
          transaction.update(slotRef, { 
            [`bookings.${date}`]: 'confirmado',
            confirmedBy: newConfirmedBy
          });
        } else {
          // Fallback if date is missing
          transaction.update(slotRef, { 
            status: 'confirmado',
            confirmedBy: newConfirmedBy
          });
        }

        // 5. Update appointment status
        transaction.update(appointmentRef, { 
          status: 'aprovado',
          consultantEmails: newConfirmedBy
        });
      });

        // 6. Trigger calendar event and log to Sheets
        const appointmentSnap = await getDoc(appointmentRef);
        const appointmentData = appointmentSnap.data();
        if (!appointmentData) throw new Error('Dados do agendamento não encontrados.');

        const userSnap = await getDoc(doc(db, 'users', appointmentData.userId));
        const userData = userSnap.data() as UserData;
        const slotSnap = await getDoc(slotRef);
        const slotData = slotSnap.data() as Slot;

        if (userData && slotData) {
          await this.scheduleCalendarEvent(userData, slotData);
          await this.logToSheets('confirmacao', {
            appointmentId,
            userEmail: userData.email,
            userName: userData.nome,
            slotLabel: slotData.label,
            consultants: (slotData.confirmedBy || []).join(', ')
          });
        }

      // 7. Auto-cancel other reservations for the same client
      const otherAppsQ = query(
        collection(db, 'appointments'), 
        where('userId', '==', appointmentData?.userId),
        where('status', '==', 'pendente')
      );
      const otherAppsSnap = await getDocs(otherAppsQ);
      for (const otherAppDoc of otherAppsSnap.docs) {
        if (otherAppDoc.id !== appointmentId) {
          const otherAppData = otherAppDoc.data();
          await setDoc(otherAppDoc.ref, { 
            status: 'cancelado', 
            logs: arrayUnion(`Cancelado automaticamente devido a confirmação do horário ${slotData.label}`) 
          }, { merge: true });
          
          if (otherAppData.slotId !== 'waitlist') {
            const otherSlotRef = doc(db, 'slots', otherAppData.slotId);
            const otherSlotSnap = await getDoc(otherSlotRef);
            if (otherSlotSnap.exists()) {
              const osData = otherSlotSnap.data() as Slot;
              if ((osData.confirmedBy || []).length === 0) {
                await setDoc(otherSlotRef, { status: 'aberto' }, { merge: true });
                await this.notifyInterests(otherAppData.slotId, osData.label);
              }
            }
          }
        }
      }

      return true;
    } catch (error) {
      console.error('Error in confirmAppointment:', error);
      return false;
    }
  },

  async offerSlot(appointmentId: string, slotId: string) {
    const scriptUrl = import.meta.env.VITE_APPS_SCRIPT_URL;
    if (!scriptUrl) return false;

    try {
      const appointmentSnap = await getDoc(doc(db, 'appointments', appointmentId));
      const slotSnap = await getDoc(doc(db, 'slots', slotId));
      
      if (!appointmentSnap.exists() || !slotSnap.exists()) return false;
      
      const appointmentData = appointmentSnap.data();
      const slotData = slotSnap.data() as Slot;

      // Update appointment with the offered slot (but keep status as offered/pending)
      await setDoc(doc(db, 'appointments', appointmentId), {
        offeredSlotId: slotId,
        status: 'oferta_enviada',
        logs: arrayUnion(`Oferta do horário ${slotData.label} enviada em ${new Date().toLocaleString()}`)
      }, { merge: true });

      // Send email via Apps Script
      await fetch(scriptUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'offerSlot',
          email: appointmentData.email,
          nome: appointmentData.user,
          slotLabel: slotData.label,
          slotId: slotId,
          appointmentId: appointmentId
        })
      });

      return true;
    } catch (error) {
      console.error('Error offering slot:', error);
      return false;
    }
  },

  async respondToOffer(appointmentId: string, accept: boolean) {
    try {
      const appointmentRef = doc(db, 'appointments', appointmentId);
      const appointmentSnap = await getDoc(appointmentRef);
      if (!appointmentSnap.exists()) return false;
      const appointmentData = appointmentSnap.data();

      if (accept) {
        // Proceed to confirmation flow
        // For now, mark as 'pendente' with the new slotId
        await setDoc(appointmentRef, {
          slotId: appointmentData.offeredSlotId,
          status: 'pendente',
          offeredSlotId: null,
          logs: arrayUnion(`Oferta aceita pelo usuário em ${new Date().toLocaleString()}`)
        }, { merge: true });
        
        // Mark slot as reserved
        await setDoc(doc(db, 'slots', appointmentData.offeredSlotId), {
          status: 'reservado'
        }, { merge: true });

      } else {
        // Back to waitlist
        await setDoc(appointmentRef, {
          status: 'fila_de_espera',
          offeredSlotId: null,
          logs: arrayUnion(`Oferta recusada pelo usuário em ${new Date().toLocaleString()}`)
        }, { merge: true });
      }
      return true;
    } catch (error) {
      console.error('Error responding to offer:', error);
      return false;
    }
  },

  async notifyConflict(userEmail: string, userName: string, slotLabel: string) {
    const scriptUrl = import.meta.env.VITE_APPS_SCRIPT_URL;
    if (!scriptUrl) return;
    try {
      await fetch(scriptUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'notifyConflict',
          email: userEmail,
          nome: userName,
          slotLabel: slotLabel
        })
      });
    } catch (e) { console.error(e); }
  },

  async requestDecision(consultantEmail: string, consultantName: string, userName: string, slotLabel: string, appointmentId: string) {
    const scriptUrl = import.meta.env.VITE_APPS_SCRIPT_URL;
    if (!scriptUrl) return;
    try {
      await fetch(scriptUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'requestDecision',
          consultantEmail,
          consultantName,
          nome: userName,
          slotLabel,
          appointmentId,
          dashboardUrl: window.location.origin
        })
      });
    } catch (e) { console.error(e); }
  },

  async logToSheets(type: string, data: any) {
    const scriptUrl = import.meta.env.VITE_APPS_SCRIPT_URL;
    if (!scriptUrl) return;

    try {
      await fetch(scriptUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'logToSheet',
          type,
          data
        })
      });
    } catch (error) {
      console.error('Error logging to Sheets:', error);
    }
  },

  async cancelAppointment(appointmentId: string, reason: string) {
    const path = `appointments/${appointmentId}`;
    try {
      const appointmentRef = doc(db, 'appointments', appointmentId);
      const snap = await getDoc(appointmentRef);
      if (!snap.exists()) return false;
      
      const data = snap.data();
      const currentLogs = data.logs || [];
      const userId = data.userId;
      const slotId = data.slotId;

      // 1. Update status and add log
      await setDoc(appointmentRef, { 
        status: 'cancelado',
        logs: [...currentLogs, `${new Date().toISOString()}: Cancelado pelo consultor. Motivo: ${reason}`]
      }, { merge: true });

      // 2. Free up the slot if it was confirmed
      if (slotId && slotId !== 'waitlist') {
        const slotRef = doc(db, 'slots', slotId);
        const slotSnap = await getDoc(slotRef);
        if (slotSnap.exists()) {
          const slotData = slotSnap.data() as Slot;
          await setDoc(slotRef, { status: 'aberto' }, { merge: true });
          await this.notifyInterests(slotId, slotData.label);
        }
      }

      // 3. Send email to client
      const userSnap = await getDoc(doc(db, 'users', userId));
      const userData = userSnap.data() as UserData;
      
      if (userData) {
        const availableSlots = await this.getAvailableSlots();
        const scriptUrl = import.meta.env.VITE_APPS_SCRIPT_URL;
        if (scriptUrl) {
          await fetch(scriptUrl, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'cancelNotification',
              email: userData.email,
              nome: userData.nome,
              reason: reason,
              availableSlots: availableSlots.slice(0, 5).map(s => s.label)
            })
          });
        }
      }
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
      return false;
    }
  },

  async saveSlots(slots: Slot[], consultantEmail?: string) {
    const email = (consultantEmail || auth.currentUser?.email || '').toLowerCase();
    if (!email) return;
    
    const path = 'slots';
    try {
      // 1. Remove this consultant from all existing slots
      const q = query(collection(db, path), where('consultantEmails', 'array-contains', email));
      const snapshot = await getDocs(q);
      
      for (const slotDoc of snapshot.docs) {
        const data = slotDoc.data() as Slot;
        const updatedEmails = (data.consultantEmails || []).map(e => e.toLowerCase()).filter(e => e !== email);
        if (updatedEmails.length === 0) {
          await deleteDoc(slotDoc.ref);
        } else {
          await setDoc(slotDoc.ref, { consultantEmails: updatedEmails }, { merge: true });
        }
      }
      
      // 2. Process and save new slots
      for (const rule of slots) {
        const [startH, startM] = rule.inicio.split(':').map(Number);
        const [endH, endM] = rule.fim.split(':').map(Number);
        
        let currentMins = startH * 60 + startM;
        const endTotalMins = endH * 60 + endM;
        
        while (currentMins + 60 <= endTotalMins) {
          const slotStartH = Math.floor(currentMins / 60).toString().padStart(2, '0');
          const slotStartM = (currentMins % 60).toString().padStart(2, '0');
          
          const nextMins = currentMins + 60;
          const slotEndH = Math.floor(nextMins / 60).toString().padStart(2, '0');
          const slotEndM = (nextMins % 60).toString().padStart(2, '0');
          
          const slotInicio = `${slotStartH}:${slotStartM}`;
          const slotFim = `${slotEndH}:${slotEndM}`;
          
          // Check if a slot already exists for this day and time
          const qExist = query(
            collection(db, path), 
            where('dia', '==', rule.dia),
            where('inicio', '==', slotInicio),
            where('fim', '==', slotFim)
          );
          const existSnap = await getDocs(qExist);
          
          if (!existSnap.empty) {
            const existingDoc = existSnap.docs[0];
            const existingData = existingDoc.data() as Slot;
            const currentEmails = (existingData.consultantEmails || []).map(e => e.toLowerCase());
            if (!currentEmails.includes(email)) {
              await setDoc(existingDoc.ref, { 
                consultantEmails: [...currentEmails, email] 
              }, { merge: true });
            }
          } else {
            const slotId = Math.random().toString(36).substr(2, 9);
            await setDoc(doc(db, path, slotId), {
              ...rule,
              id: slotId,
              inicio: slotInicio,
              fim: slotFim,
              consultantEmails: [email],
              status: 'aberto',
              label: `${rule.dia}, ${slotInicio} - ${slotFim}`,
              timestamp: rule.timestamp || Date.now()
            });
          }
          
          currentMins += 60;
        }
      }
      
      // Notify waitlist that new slots might be available
      await this.notifyWaitlist();
      
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
};
