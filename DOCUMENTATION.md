# Documentação do Fluxo de Negócio e Comunicação - SOF UFMG

Esta documentação detalha a lógica operacional, os estados de atendimento e a governança de comunicação do sistema de agendamento da SOF UFMG.

## 1. Mapa de Estados do Caso (Appointment Status)

O ciclo de vida de um atendimento (Caso) é regido pelos seguintes estados:

| Estado | Descrição |
| :--- | :--- |
| **Recebido / Em Triagem** | O atendido enviou o quiz e as disponibilidades. O caso está aguardando análise inicial ou atribuição. |
| **Aguardando Decisão** | O e-mail de solicitação foi enviado ao consultor. O caso aguarda aceite ou recusa. |
| **Recusado** | O consultor ou administrador recusou o atendimento para aquele horário. |
| **Aprovado (Pendente Validação)** | O consultor aceitou, mas o sistema está validando a disponibilidade final do slot. |
| **Conflito de Horário** | O consultor aprovou, mas o slot foi ocupado por outro atendimento no intervalo entre a solicitação e a aprovação. |
| **Confirmado / Agendado** | Aprovação validada, evento criado no Google Calendar e e-mails de confirmação enviados. |
| **Fila de Espera** | Não havia horários disponíveis ou as opções do atendido expiraram/foram ocupadas. |
| **Oferta Enviada** | Um horário específico foi oferecido manualmente a um atendido na fila de espera. |
| **Realizado** | O atendimento ocorreu conforme agendado. |
| **Pós-Atendimento Pendente** | Atendimento realizado, aguardando preenchimento da pesquisa de satisfação. |
| **Finalizado / Encerrado** | Ciclo completo, incluindo feedback do atendido. |

---

## 2. Matriz de Comunicação (E-mails)

### A. E-mails Gerenciais
| Tipo | Gatilho | Destinatário | Conteúdo |
| :--- | :--- | :--- | :--- |
| **Relatório Operacional** | Cron: Segunda e Sexta às 08:00 | Equipe SOF (Admin) | Consolidação de casos pendentes, fila de espera e riscos de atraso. |
| **Escalonamento 24h** | Cron: Diário (se houver atraso) | Admin SOF | Alerta de que um consultor não respondeu a uma solicitação em >24h. |

### B. E-mails Transacionais Decisórios
| Tipo | Gatilho | Destinatário | Conteúdo |
| :--- | :--- | :--- | :--- |
| **Solicitação de Decisão** | Atribuição de caso ao consultor | Consultor | Dados do atendido, horários sugeridos e links para Aceitar/Recusar. |
| **Convocação Fila** | Surgimento de novos slots | Atendidos na Fila | Aviso de novas vagas e link para escolha de horário. |
| **Oferta Direta** | Ação manual do Admin | Atendido na Fila | Proposta de horário específico com link para Aceite/Recusa. |

### C. E-mails de Confirmação e Correção
| Tipo | Gatilho | Destinatário | Conteúdo |
| :--- | :--- | :--- | :--- |
| **Confirmação de Reunião** | Criação do evento no Calendar | Atendido, Consultor e SOF | Confirmação final, link da agenda, local e orientações. |
| **Aviso de Conflito** | Falha na validação final | Atendido | Informa que o horário não está mais livre e solicita nova escolha. |

### D. E-mails Preparatórios e de Acompanhamento
| Tipo | Gatilho | Destinatário | Conteúdo |
| :--- | :--- | :--- | :--- |
| **Pré-Atendimento** | 24h antes da reunião | Consultor | Questionário completo do atendido e guia de preparação. |
| **Pós-Atendimento** | 1h após a reunião | Atendido | Agradecimento e link para pesquisa de satisfação. |

---

## 3. Governança e Regras de Ouro

1.  **Unicidade do Consultor:** O e-mail é o identificador único. Não é permitido duplicar perfis.
2.  **Regra de Ouro da Confirmação:** Nenhuma confirmação institucional existe antes da criação do evento no Google Calendar. O evento é a "Fonte da Verdade".
3.  **Validação Transacional:** O sistema verifica a disponibilidade do slot *no milissegundo* da confirmação, mesmo que o consultor já tenha clicado em "Aceitar".
4.  **Escalonamento Automático:** Se o consultor não deliberar em 24h, a responsabilidade sobe para o Administrador.
5.  **Auditabilidade:** Todas as mudanças de estado (logs) são registradas na base de dados e espelhadas na Planilha de Log via Apps Script.

---

## 4. Ordem Lógica do Fluxo

1.  **Entrada:** Quiz respondido -> Caso criado como `pendente`.
2.  **Triagem:** Admin revisa ou sistema atribui -> E-mail de **Decisão** enviado ao Consultor.
3.  **Deliberação:**
    *   Consultor Recusa -> Caso volta para triagem ou é encerrado.
    *   Consultor Aceita -> Sistema valida slot.
4.  **Consolidação:**
    *   Slot Livre -> Cria Evento Calendar -> Envia **Confirmação Final**.
    *   Slot Ocupado -> Envia **E-mail de Conflito** -> Atendido escolhe novo horário.
5.  **Execução:** E-mail **Pré-Atendimento** (24h antes) -> Reunião ocorre.
6.  **Encerramento:** E-mail **Pós-Atendimento** (Satisfação) -> Caso `Finalizado`.

---

## 5. Implementação Técnica (Google Apps Script)

O arquivo `Código.gs` deve conter os triggers para:
*   `processPeriodicReports()`: Segundas e Sextas.
*   `checkConsultantSLA()`: Verificação de 24h.
*   `sendFollowUpEmails()`: Pós-atendimento.
