# Sistema de Gestão de Contratos

##  Resumo do Projeto e Problema Prático
Este projeto é uma aplicação Full-Stack (API RESTful .NET + Frontend SPA) desenvolvida para gerenciar o ciclo de vida de contratos corporativos.

**Problema Prático Resolvido:**
A falta de visibilidade sobre vencimentos iminentes de contratos gera prejuízos e perdas de prazos de renovação. O sistema resolve isso implementando um **Dashboard Analítico** que destaca automaticamente, em tempo real, quantos contratos estão ativos e, crucialmente, quantos vencem nos próximos 30 dias, permitindo ação proativa do gestor.

##  Funcionalidades
1.  **Cadastro de Contratos:** Inclusão de novos registros com validação.
2.  **Listagem Interativa:** Visualização tabular com indicadores visuais de status (cores baseadas no vencimento).
3.  **Edição e Atualização (PUT):** Permite corrigir dados de contratos existentes.
4.  **Remoção (DELETE):** Exclusão de contratos obsoletos.
5.  **Painel de Análise (Dashboard):** Métricas em tempo real sobre o status da carteira de contratos.
6.  **Cálculo Automático de Status:** O sistema calcula se o contrato está ativo ou vencido, considerando renovações automáticas.

##  Tecnologias Utilizadas
-   **Backend:** C# .NET 7.0 (Minimal API)
-   **Banco de Dados:** SQLite (Entity Framework Core)
-   **Frontend:** HTML5, CSS3 (Bootstrap 5), JavaScript (ES6)

##  Endpoints da API

| Método | Endpoint               | Descrição                          |
| :----- | :--------------------- | :--------------------------------- |
| GET    | `/api/contratos`       | Retorna todos os contratos         |
| GET    | `/api/contratos/{id}`  | Retorna um contrato específico     |
| POST   | `/api/contratos`       | Cria um novo contrato              |
| PUT    | `/api/contratos/{id}`  | Atualiza um contrato existente     |
| DELETE | `/api/contratos/{id}`  | Remove um contrato                 |

##  Como Rodar
1.  Certifique-se de ter o SDK .NET 7.0 ou superior instalado.
2.  Na pasta raiz, execute: `dotnet run`
3.  Acesse: `http://localhost:5259/index.html`

- Douglas da Silva Mattos Junior
- Brayan Cordeiro Rolim