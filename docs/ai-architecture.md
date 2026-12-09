# UniProject AI — AI & RAG Architecture Specification

## 1. Architectural Philosophy
UniProject AI pairs **deterministic calculations** with **grounded LLM synthesis**. AI is treated as an assistant for summarization, risk detection, and deadline awareness—never as an unaccountable decision-maker.

- **Deterministic First**: Metrics like progress, health scores, task completion rates, and late milestones are computed directly with mathematical formulas from PostgreSQL data.
- **Strictly Grounded (No Hallucination)**: RAG (Retrieval-Augmented Generation) queries retrieve ONLY the documents and state records belonging to the authenticated user's specific project.
- **Graceful Degradation**: If `AI_API_KEY` (e.g., Google Gemini, OpenAI, or Ollama) is not configured, the platform functions normally, transparently notifying the user that AI features are disabled rather than generating fake or mocked responses.

---

## 2. RAG Pipeline Overview

```
┌────────────────────────────────┐
│   Document Uploaded by User    │
└───────────────┬────────────────┘
                ▼
┌────────────────────────────────┐
│   Text Extraction & Cleaning   │  (PDF, DOCX, TXT parser)
└───────────────┬────────────────┘
                ▼
┌────────────────────────────────┐
│   Chunking Strategy            │  (500-token chunks, 50-token overlap)
└───────────────┬────────────────┘
                ▼
┌────────────────────────────────┐
│   Embedding Generation         │  (Compatible embedding model)
└───────────────┬────────────────┘
                ▼
┌────────────────────────────────┐
│   PostgreSQL + pgvector Store  │  (Filtered by project_id)
└───────────────┬────────────────┘
                │
                │ User Asks Question:
                │ "What did my teacher ask us to change in the requirements?"
                ▼
┌────────────────────────────────┐
│   Vector Similarity Search     │  (Cosine distance <= threshold)
│   + Project DB Context         │  (Recent tasks, milestones, feedback)
└───────────────┬────────────────┘
                ▼
┌────────────────────────────────┐
│   System Prompt Synthesis      │
└───────────────┬────────────────┘
                ▼
┌────────────────────────────────┐
│   LLM Grounded Response        │  (Citations with chunk & document IDs)
└────────────────────────────────┘
```

---

## 3. Deterministic Health Score Calculation
Project Health is calculated via a composite index from $0$ to $100$:

$$\text{Health Score} = 0.35 \times H_{\text{tasks}} + 0.30 \times H_{\text{milestones}} + 0.20 \times H_{\text{reports}} + 0.15 \times H_{\text{activity}}$$

Where:
- $H_{\text{tasks}} = \max\left(0, 100 - (\% \text{ Overdue Tasks} \times 1.5)\right)$
- $H_{\text{milestones}} = \text{Ratio of on-schedule or completed milestones} \times 100$
- $H_{\text{reports}} = \text{Ratio of accepted weekly reports vs weeks elapsed} \times 100$
- $H_{\text{activity}} = \text{Recent updates and meeting attendance consistency} \times 100$

All variables and formulas are exposed transparently in the UI so students and supervisors understand how scores are derived.
