# Análise de Integração Frontend ↔ Backend (`clipper-web` ↔ `clipper-api`)

Este documento mapeia **tudo o que a API (`clipper-api`) já cumpre atualmente** e **todos os endpoints, campos de DTO e regras de negócio em falta** identificados ao analisar todas as rotas e páginas do frontend React (`clipper-web`).

---

## 1. O que a API cumpre atualmente

### 1.1 Autenticação & Sessão (`AuthController` — `/api/auth`)
| Método | Rota | Acesso | Descrição |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Anônimo | Registro de `Customer` ou `BarberShopOwner` (com criação de barbearia). |
| `POST` | `/api/auth/login` | Anônimo | Autenticação JWT + Refresh Token. |
| `POST` | `/api/auth/refresh` | Anônimo | Renovação do JWT via Refresh Token. |
| `POST` | `/api/auth/revoke` | Autenticado | Revogação de Refresh Token. |
| `GET` | `/api/auth/me` | Autenticado | Retorna `CurrentUserDto` (`id`, `fullName`, `email`, `phoneNumber`, `role`, `roles`, `stateAccount`, `barberShopId`, `barberId`, `customerId`). |

### 1.2 Barbearias (`BarberShopController` — `/api/barbershop`)
| Método | Rota | Acesso | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/BarberShop` | Anônimo | Listagem paginada (`page`, `pageSize`, `search`). |
| `GET` | `/api/BarberShop/{id:int}` | Anônimo | Dados básicos da barbearia (`BarberShopDto`). |
| `GET` | `/api/BarberShop/{id:int}/dashboard` | `Admin`, `BarberShopOwner` | Métricas da unidade (`fromDate`, `toDate`, totais por status, receita total/estimada, taxa de cancelamento, `BarberPerformance`, `TopServices`). |
| `POST` | `/api/BarberShop` | `Admin`, `BarberShopOwner` | Criação de barbearia. |
| `PUT` | `/api/BarberShop/{id:int}` | `Admin`, `BarberShopOwner` | Atualização de barbearia. |
| `DELETE` | `/api/BarberShop/{id:int}` | `Admin` | Remoção de barbearia. |

### 1.3 Barbeiros (`BarberController` — `/api/barber`)
| Método | Rota | Acesso | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/Barber` | Anônimo | Lista todos os barbeiros. |
| `GET` | `/api/Barber/shop/{barberShopId:int}` | Anônimo | Lista barbeiros de uma barbearia. |
| `GET` | `/api/Barber/{id:int}` | Anônimo | Detalhe de um barbeiro. |
| `POST` | `/api/Barber` | `Admin`, `BarberShopOwner` | Cadastro de barbeiro. |
| `PUT` | `/api/Barber/{id:int}` | `Admin`, `BarberShopOwner`, `Barber` | Atualização de barbeiro. |
| `DELETE` | `/api/Barber/{id:int}` | `Admin`, `BarberShopOwner` | Remoção de barbeiro. |

### 1.4 Serviços (`ServiceController` — `/api/service`)
| Método | Rota | Acesso | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/Service` | Anônimo | Listagem paginada com filtros `barberShopId`, `isActive`, `search`. |
| `GET` | `/api/Service/{id:int}` | Anônimo | Detalhe de um serviço. |
| `POST` | `/api/Service` | `Admin`, `BarberShopOwner` | Cadastro de serviço. |
| `PUT` | `/api/Service/{id:int}` | `Admin`, `BarberShopOwner` | Atualização de serviço. |
| `DELETE` | `/api/Service/{id:int}` | `Admin`, `BarberShopOwner` | Remoção de serviço. |

### 1.5 Disponibilidade, Horários & Bloqueios
- **`AvailabilityController` (`/api/availability`)**:
  - `GET /api/Availability?barberId=&date=&serviceId=` (`Anônimo`) — Retorna lista de `TimeSpan` disponíveis para 1 barbeiro, 1 data e 1 serviço.
- **`ScheduleController` (`/api/schedule`)**:
  - `GET /api/Schedule/{barberId:int}` (`Anônimo`) — Grade semanal de trabalho do barbeiro.
  - `POST /api/Schedule` (`Admin`, `BarberShopOwner`, `Barber`) — Criar/atualizar horário de um dia da semana.
  - `DELETE /api/Schedule/{barberId:int}/{dayOfWeek:int}` (`Admin`, `BarberShopOwner`, `Barber`) — Remover horário do dia.
- **`TimeBlockController` (`/api/timeblock`)**:
  - `GET /api/TimeBlock/barber/{barberId:int}?fromUtc=&toUtc=` (`Anônimo`) — Lista bloqueios do barbeiro.
  - `POST /api/TimeBlock` (`Admin`, `BarberShopOwner`, `Barber`) — Criar bloqueio de horário.
  - `DELETE /api/TimeBlock/{id:int}` (`Admin`, `BarberShopOwner`, `Barber`) — Remover bloqueio.

### 1.6 Agendamentos (`AppointmentController` — `/api/appointment`, `[Authorize]`)
| Método | Rota | Acesso | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/Appointment` | Autenticado | Listagem paginada (`barberShopId`, `barberId`, `customerId`, `date`, `status`). |
| `GET` | `/api/Appointment/{id:int}` | Autenticado | Detalhe do agendamento (`AppointmentDto`). |
| `GET` | `/api/Appointment/barber/{barberId:int}?date=` | `Admin`, `BarberShopOwner`, `Barber` | Agenda do barbeiro em uma data. |
| `GET` | `/api/Appointment/barber/today/{barberId:int}` | `Admin`, `BarberShopOwner`, `Barber` | Agenda de hoje do barbeiro. |
| `GET` | `/api/Appointment/customer/{customerId:int}` | Autenticado | Lista de agendamentos de um cliente. |
| `POST` | `/api/Appointment` | Autenticado | Cria agendamento (1 serviço único). |
| `PATCH` | `/api/Appointment/{id:int}/confirm` | `Admin`, `BarberShopOwner`, `Barber` | Confirma agendamento. |
| `PATCH` | `/api/Appointment/{id:int}/complete` | `Admin`, `BarberShopOwner`, `Barber` | Conclui agendamento. |
| `PATCH` | `/api/Appointment/{id:int}/cancel` | Autenticado | Cancela agendamento. |

### 1.7 Clientes & Avaliações
- **`CustomerController` (`/api/customer`, `[Authorize]`)**:
  - `GET /api/Customer` (`Admin`, `BarberShopOwner`, `Barber`), `GET /api/Customer/{id}`, `GET /api/Customer/email/{email}`, `GET /api/Customer/name/{name}`, `PUT /api/Customer/{id}`, `DELETE /api/Customer/{id}`.
- **`ReviewController` (`/api/review`)**:
  - `POST /api/Review` (`Customer`, `Admin`) — Cria avaliação vinculada a um `AppointmentId`.
  - `GET /api/Review/barbershop/{barberShopId:int}` (`Anônimo`) — Resumo (`AverageRating`, `TotalReviews`) e lista paginada de avaliações da barbearia.
  - `GET /api/Review/barber/{barberId:int}` (`Anônimo`) — Resumo e lista paginada de avaliações do barbeiro.

---

## 2. O que está em falta na API (Gap Analysis por Área do Site)

### 2.1 Homepage (`/`) & Radar Ao Vivo (`/radar`)
Páginas analisadas: `LandingPage.tsx`, `HeroSection.tsx`, `LiveAvailabilitySection.tsx`, `RadarPage.tsx`.

1. **Campos editoriais e de geolocalização em `BarberShop` / `BarberShopDto`**:
   - `styleCategory` / `styleTag` (ex.: `classica`, `street`, `minimalista`) para filtro real por estilo.
   - `imageUrl` e `galleryImages` (capa e galeria de fotos da barbearia).
   - `bio` / `description` (descrição curta exibida nos cards).
   - `neighborhood` e `city` estruturados (atualmente existe apenas a string única `address`).
   - `latitude` e `longitude` para pinos reais no mapa e cálculo de distância/raio em km no `/radar`.
   - `openUntil` / horário de funcionamento da unidade (necessário para o filtro *"Até 22h"* do Radar) e `acceptsPix` (necessário para o filtro *"Pix 1-Click"*).
2. **Endpoint agregado de Vitrine / Radar (ou enriquecimento de `GET /api/BarberShop`)**:
   - Atualmente a homepage precisa fazer N+1 chamadas (`BarberShop` + `Service` + `Barber` + `Availability` por loja).
   - **Necessário**: endpoint (ex.: `GET /api/BarberShop/featured` ou `GET /api/BarberShop/radar`) que já retorne:
     - `startingPrice` (menor preço entre serviços ativos), `nextSlots` (próximos horários livres hoje), `availableBenches` (cadeiras livres agora) e `totalAvailableSlotsToday` (soma global de horários livres hoje para o contador do Hero).
     - Filtros no servidor: `service` (nome do serviço), `category` (estilo), `minRating` (`4.95+`), `openLate`, `acceptsPix`, `liveOnly` (horário livre nos próximos 60 min), `lat`, `lng`, `radiusKm` e `sortBy` (`slot`, `distance`, `rating`).

---

### 2.2 Detalhe da Barbearia (`/barbearia/:id`)
Página analisada: `BarbershopDetailPage.tsx`.

1. **Disponibilidade para múltiplos serviços combinados**:
   - O usuário pode selecionar vários serviços juntos (ex.: Corte 30 min + Barba 20 min = 50 min).
   - `GET /api/Availability` aceita apenas 1 `serviceId`.
   - **Necessário**: aceitar `serviceIds` (array) ou `durationMinutes` para calcular janelas contínuas equivalentes à soma das durações.
2. **Metadados ricos de Barbeiro (`BarberDto`) e Serviço (`ServiceDto`)**:
   - Em `BarberDto`: `bench` (ex.: `"Bancada #01"`), `specialties` / `tags`, `avatarUrl`, `isOnline` e `completedCutsCount`.
   - Em `ServiceDto`: `bufferMinutes` (tempo de higienização pós-atendimento) e suporte a combos (`includesServiceIds`).
3. **Bloqueio temporário de slot durante o checkout (Slot Hold)**:
   - A tela exibe um timer de reserva temporária (ex.: `04:52`).
   - **Necessário**: endpoint `POST /api/Availability/hold` (e liberação/expiração automática) para evitar que dois clientes reservem o mesmo horário simultaneamente enquanto preenchem o checkout.

---

### 2.3 Checkout & Confirmação (`/checkout`)
Página analisada: `CheckoutPage.tsx`.

1. **Agendamento como Convidado (Guest Checkout)**:
   - O frontend permite finalizar a reserva sem estar logado, informando apenas Nome, E-mail e Telefone.
   - Atualmente `AppointmentController` exige `[Authorize]` em todos os endpoints.
   - **Necessário**: `POST /api/Appointment/guest` (`[AllowAnonymous]`) ou suporte anônimo em `POST /api/Appointment` que localize/crie um registro de `Customer` (sem exigir conta `ApplicationUser`).
2. **Múltiplos serviços por agendamento**:
   - `AppointmentCreateDto` aceita apenas um `int ServiceId`.
   - **Necessário**: suportar `List<int> ServiceIds` (relacionamento N:N `AppointmentServices`) com cálculo consolidado de duração e preço total.
3. **Método de Pagamento, Desconto Pix & Código do Passe**:
   - O checkout possui seleção de `paymentMethod` (`bench`, `pix` com 5% de desconto, `card`).
   - **Necessário**: adicionar `PaymentMethod`, `PaymentStatus` (`Pending`, `Paid`, `PayAtVenue`), `DiscountAmount`, `FinalPrice` e `BookingCode` (ex.: `#CLP-8942` para QR Code) ao `Appointment` e aos DTOs.
   - Se houver pagamento online real via Pix, será necessário endpoint para gerar/consultar cobrança Pix (QR Code / webhook de confirmação).

---

### 2.4 Área do Cliente (`/meus-agendamentos`)
Página analisada: `MyAppointmentsPage.tsx`.

1. **Listagem própria do cliente autenticado (`GET /api/Appointment/me`)**:
   - Hoje existe `GET /api/Appointment/customer/{customerId:int}`. Um endpoint `/api/Appointment/me` baseado no JWT simplifica o consumo e permite filtrar facilmente `upcoming` vs `history` (ex.: últimos `90` dias ou todos).
2. **KPIs / Estatísticas do Cliente (`GET /api/Customer/me/stats`)**:
   - A interface exibe: *"Atendimentos concluídos"*, *"Frequência média a cada X dias"* e *"Tempo economizado"*. Não há endpoint para essas métricas.
3. **Reagendamento direto (`PATCH /api/Appointment/{id:int}/reschedule`)**:
   - O botão **Reagendar** exige alteração de data/horário (e opcionalmente barbeiro) mantendo o vínculo com a reserva ou substituindo-a atomicamente. Hoje só há `cancel`.
4. **Flag de avaliação em `AppointmentDto`**:
   - Adicionar `bool HasReview` em `AppointmentDto` para que o histórico do cliente saiba se o atendimento concluído ainda pode ser avaliado via `POST /api/Review`.
5. **Reagendamento em 1 clique (`GET /api/Customer/me/quick-rebook`)**:
   - Retornar os últimos estúdios/barbeiros frequentados pelo cliente já com os próximos horários livres para agendamento rápido.

---

### 2.5 Área do Proprietário / Painel B2B (`/b2b` e `/para-barbearias`)
Páginas analisadas: `B2BDashboardPage.tsx`, `ForBarbershopsPage.tsx`.

1. **Status `InChair` (Na Cadeira) & Check-in por QR Code**:
   - `AppointmentStatus` hoje possui `Pending`, `Confirmed`, `Completed`, `Cancelled`.
   - **Necessário**: adicionar status `InChair` (ou `CheckedIn`) e endpoint `PATCH /api/Appointment/{id:int}/check-in` (validando o `BookingCode` / QR Code `#CLP-XXXX`).
2. **Agenda B2B completa (Dia / Semana / Lista)**:
   - `GET /api/Appointment` aceita apenas um único `DateOnly? date`. Para a aba **Semana**, falta filtro por intervalo (`fromDate` e `toDate`).
   - Enriquecer `AppointmentDto` para o inspetor B2B com: `BookingCode`, `BarberBench`, `PaymentMethod`, `PaymentStatus` e `CustomerVisitsCount` (ex.: `"14 visitas • VIP"`).
3. **KPIs operacionais em tempo real**:
   - `GET /api/BarberShop/{id}/dashboard` já calcula receita e contagens por status, mas faltam:
     - **Ocupação hoje (%)** (`occupiedSlots / totalCapacitySlots`).
     - **Quantidade em atendimento agora** (`InChair`).
     - **Próximo check-in** (próximo agendamento `Confirmed` do dia).
4. **Gestão de Equipe (`Barber`) e Serviços (`Service`)**:
   - Toggle **Online / Offline** por barbeiro (`PATCH /api/Barber/{id:int}/online`).
   - Campos de **comissão (%)**, **bancada** e **especialidades/tags** no `BarberDto` / `BarberCreateDto`.
   - Agendamento manual (walk-in) pelo painel B2B para clientes sem conta (`POST /api/Appointment/manual` ou `POST /api/Appointment` aceitando dados de cliente avulso quando chamado por `BarberShopOwner` / `Barber`).
5. **Bloqueios de Horário para Toda a Unidade & Recorrência**:
   - `TimeBlockController` aceita apenas `barberId` individual. O B2B permite bloquear **"Toda a Unidade"** (`barberShopId` com `barberId = null`) e marcar bloqueios como **recorrentes** (`isRecurring` / dias da semana).
6. **Integração com Agendas Externas (Webhooks / API / Google Calendar)**:
   - Prometido em `IntegrationSection.tsx` e `ForBarbershopsPage.tsx`.
   - **Necessário**: módulo de integração externa (ex.: `ExternalIntegrationController`) para gerenciar API Keys da barbearia, URLs de webhook de saída (notificar reserva criada/cancelada) e sincronização de disponibilidade externa.

---

### 2.6 Área do Barbeiro (Role `Barber`)
Análise de `App.tsx` + `clipper-api/Controllers`.

Atualmente **não existe rota/página dedicada para o Barbeiro no frontend** (`DashboardRedirect` em `App.tsx` redireciona `BarberShopOwner` para `/b2b` e qualquer outro perfil para `/meus-agendamentos`), e a API possui lacunas importantes para esse perfil:

1. **Onboarding / Convite de Barbeiro**:
   - `RegisterDto` permite apenas `Customer` ou `BarberShopOwner`.
   - **Necessário**: fluxo de convite pelo proprietário (`POST /api/Barber/invite` + `POST /api/auth/accept-invite`) para que o barbeiro crie suas credenciais com a role `Barber` vinculada ao seu registro `Barber`.
2. **Endpoints `/me` para o Barbeiro logado**:
   - `GET /api/Barber/me` e `PATCH /api/Barber/me/online` (status da própria cadeira).
   - `GET /api/Appointment/barber/me/today` e `GET /api/Appointment/barber/me?fromDate=&toDate=` (usando o `barberId` do token JWT, evitando exposição/manipulação via URL).
3. **Dashboard e Comissões do Barbeiro**:
   - `GET /api/BarberShop/{id}/dashboard` é restrito a `Admin` e `BarberShopOwner`.
   - **Necessário**: `GET /api/Barber/me/dashboard?fromDate=&toDate=` retornando quantidade de atendimentos concluídos, receita gerada, comissão acumulada e avaliação média do barbeiro.
