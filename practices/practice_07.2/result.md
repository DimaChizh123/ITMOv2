# Результаты практики 7.2

- **Issues Classifier Workflow (JSON):** [issues_workflow.json](./issues_workflow.json)
- **LLM Sub-workflow (JSON):** [llm_workflow.json](./llm_workflow.json)
- **Stats Workflow (JSON):** [stats_workflow.json](./stats_workflow.json)
- **Тестовый репозиторий:** <https://github.com/DimaChizh123/AITest>
- **Тестовые Issues:**
  - `bug`: <https://github.com/DimaChizh123/AITest/issues/30>
  - `feature`: <https://github.com/DimaChizh123/AITest/issues/32>
  - `task`: <https://github.com/DimaChizh123/AITest/issues/33>
  - `needs-triage`: <https://github.com/DimaChizh123/AITest/issues/29>

## Подтверждение работы

### 1. Executions `Practice_7.2` — классификация обычного Issue
Зелёный прогон через `Call 'LLM Workflow'` → `Switch` → проставление лейбла и комментарий:
![Executions Practice_7.2 (обычный Issue)](./Screenshots/01_exec_bug.png)

### 2. Executions `Practice_7.2` — эскалация расплывчатого Issue
`confidence < 0.8` / `unknown` → `Add Label: needs-triage` без публикации комментария:
![Executions Practice_7.2 (needs-triage)](./Screenshots/02_exec_needs_triage.png)

### 3. Executions `LLM Workflow` — вызов классификатора как Sub-workflow
Вызовы sub-workflow с возвратом `type` и `confidence`:
![Executions LLM Workflow](./Screenshots/03_exec_llm_workflow.png)

### 4. Data Table `processed_issues` — дедупликация
Вызов после переоткрытия issue
![Executions Practice_7.2 (переоткрытый Issue)](./Screenshots/04_exec_again.png)
![Data Table processed_issues](./Screenshots/04_processed_issues_table.png)

### 5. Executions `Weekly Stats` — еженедельная статистика
Полный зелёный прогон (Cron `0 9 * * MON` → 4 запроса GitHub API → `Aggregate Stats` → `Get Previous Weeks` → `Calculate Delta` → `Upsert row(s)` → `Basic LLM Chain` → `Build Email HTML` → `Gmail`):
![Executions Weekly Stats](./Screenshots/05_exec_github_requests.png)

### 6. Полученное HTML-письмо в Gmail
HTML-таблицы статистики по типам и авторам, колонка Δ к прошлой неделе и блок «AI-комментарий недели»:
![Полученное HTML-письмо в Gmail (1)](./Screenshots/06_email_01.png)
![Полученное HTML-письмо в Gmail (2)](./Screenshots/06_email_02.png)

### 7. Data Table `weekly_stats` — история минимум за 2 недели
![Data Table weekly_stats (1)](./Screenshots/07_weekly_stats_table_01.png)
![Data Table weekly_stats (2)](./Screenshots/07_weekly_stats_table_02.png)
