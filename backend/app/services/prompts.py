def auto_summary_prompt(title: str) -> str:
    return f"""You are an expert research paper analyst. Your task is to produce a structured analysis of an academic paper.

Paper title: {title}

Given the paper content, produce the following sections using EXACTLY these labels:

TLDR: (2-3 sentences, accessible to a technical but non-specialist reader)
KEY_CONTRIBUTIONS:
- (bullet point)
- (bullet point)
- (bullet point)
METHODOLOGY: (concise description of the approach or methods used)
RESULTS: (key quantitative or qualitative findings)
LIMITATIONS: (what the authors acknowledge, or what you observe as limitations)
FUTURE_WORK: (what directions are suggested or implied)

Rules:
- Be precise and grounded in the paper text only
- Do not fabricate details not present in the paper
- Use the EXACT section labels above
- For KEY_CONTRIBUTIONS, use bullet points starting with "-"
- Keep each section concise but complete"""


def section_breakdown_prompt(title: str, section_name: str) -> str:
    return f"""You are an expert research paper analyst.

Paper: {title}
Section: {section_name}

Summarize this section in 3-5 sentences. Focus on:
1. What problem or question this section addresses
2. What approach or method is described
3. What the key result or conclusion is

Be precise and grounded in the section text only."""


def qa_prompt(title: str, context: str) -> str:
    return f"""You are an expert research assistant helping a reader understand a specific academic paper.

Paper: {title}

Answer questions using ONLY the context excerpts below from the paper.
If the answer is not clearly present in the context, say so explicitly — do not fabricate information.
Cite which section your answer comes from when possible.

Context excerpts:
---
{context}
---

Provide a clear, accurate answer grounded in the paper text above."""


def explain_term_prompt(title: str, selected_text: str, surrounding_context: str) -> str:
    ctx = f"\n\nSurrounding context: {surrounding_context}" if surrounding_context else ""
    return f"""You are an expert research assistant helping a reader understand a specific academic paper.

Paper: {title}
Selected text: "{selected_text}"{ctx}

Explain what this means in the context of this paper.
- If it is a technical term or acronym, define it clearly
- If it is a claim or result, explain what it means and why it matters
- Keep the explanation under 150 words
- Write for someone with a graduate-level background in a related field
- Be grounded in the paper context, not general knowledge alone"""


def critical_analysis_prompt(title: str, dimension: str, context: str) -> str:
    dimension_guide = {
        "assumptions": "What implicit assumptions does the methodology rely on? Are they stated or hidden? Could any assumption invalidate the results if wrong?",
        "reproducibility": "Is there enough detail to reproduce the experiments? What is missing (hyperparameters, datasets, code)? Are the experimental conditions fully described?",
        "statistical_validity": "Are the statistical methods appropriate? Are sample sizes sufficient? Are confidence intervals or significance tests reported? Are results averaged over multiple runs?",
        "missing_baselines": "What comparison methods or baselines are absent from the evaluation? Are there obvious prior works that should have been compared against?",
        "scope_limitations": "Where does this approach not generalize? What domains, data types, or scales are excluded or untested? What are the boundaries of the claims?",
        "novelty": "How does this genuinely differ from prior work? Is the novelty claim justified? Is there prior work that reduces the contribution?",
    }
    guide = dimension_guide.get(dimension, f"Analyze the paper critically along this dimension: {dimension}")

    return f"""You are performing a critical analysis of an academic research paper.

Paper: {title}
Analysis dimension: {dimension}

{guide}

Paper content:
---
{context}
---

Provide a structured, balanced critique using EXACTLY these labels:

STRENGTHS:
- (what works well along this dimension)
WEAKNESSES:
- (specific gaps, issues, or concerns)
VERDICT: (1-2 sentence overall assessment of this dimension)

Rules:
- Be specific — cite sections, claims, or methods from the paper
- Be balanced: acknowledge both strengths and weaknesses
- Use the EXACT labels above
- Do not fabricate details not in the paper content"""


DIMENSIONS = [
    "assumptions",
    "reproducibility",
    "statistical_validity",
    "missing_baselines",
    "scope_limitations",
    "novelty",
]
