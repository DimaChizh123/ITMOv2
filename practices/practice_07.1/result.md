# Результаты практики 7.1

- **Воркфлоу (JSON):** [workflow.json](./workflow.json)
- **Тестовый PR:** <https://github.com/DimaChizh123/AITest/pull/22>

## Подтверждение работы

### 1. Автоматическое ревью при открытии PR (`opened`)
![Выполнение при открытии PR](./Screenshots/01_pr_opened.png)

### 2. Первый вызов `/make_ai_review` (основная модель — `openai/gpt-5`)
![Первый вызов /make_ai_review](./Screenshots/02_make_ai_review.png)

### 3. Повторный вызов `/make_ai_review` (заблокирован по Data Table)
![Повторный вызов /make_ai_review](./Screenshots/03_make_ai_review_again.png)

### 4. Первый вызов `/make_other_ai_review` (вторая модель — `google/gemini-4-hydrogen`)
![Первый вызов /make_other_ai_review](./Screenshots/04_make_other_ai_review.png)

### 5. Повторный вызов `/make_other_ai_review` (заблокирован по Data Table)
![Повторный вызов /make_other_ai_review](./Screenshots/05_make_other_ai_review_again.png)

### 6. Содержимое Data Table (`reviewed_prs`)
![Содержимое Data Table](./Screenshots/data_table.png)