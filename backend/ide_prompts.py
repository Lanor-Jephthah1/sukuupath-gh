"""A/B/C experimental prompt engine, Gemini API client, and code-switching telemetry detector."""

import os
import re
from typing import Dict, List, Optional, Tuple

CONDITION_META: Dict[str, Dict[str, str]] = {
    "A": {
        "code": "A",
        "slug": "english_only",
        "label": "Condition A: English-Only Baseline",
        "short_label": "English-Only",
        "description": "Assistant accepts and responds strictly in standard English.",
    },
    "B": {
        "code": "B",
        "slug": "strict_twi",
        "label": "Condition B: Strict Twi",
        "short_label": "Strict Twi",
        "description": "Assistant translates all technical explanations purely into Twi, avoiding English loanwords.",
    },
    "C": {
        "code": "C",
        "slug": "fluid_code_switching",
        "label": "Condition C: Fluid Code-Switching",
        "short_label": "Fluid Code-Switching",
        "description": "Assistant mirrors the student, naturally blending English technical terms with conversational Twi.",
    },
}

# Common Asante/Akuapem Twi conversational tokens & discourse markers used in Ghanaian student speech
TWI_LEXICON = {
    "me", "wo", "yɛ", "ye", "ɔ", "wɔ", "ne", "na", "nso", "enti", "sɛ", "se", "deɛ", "dee",
    "mepɛ", "mepe", "pɛ", "pe", "nyɛ", "nye", "ɛyɛ", "eye", "ɛnyɛ", "enye", "ɛno", "eno",
    "wei", "yi", "no", "mu", "so", "ho", "ma", "kɔ", "ko", "ba", "bɛ", "be", "fa", "kyerɛ",
    "kyere", "te", "aseɛ", "asee", "ase", "nte", "hunu", "hu", "bɔ", "bo", "ka", "kyerɛkyerɛ",
    "adɛn", "aden", "sɛn", "sen", "deɛn", "deen", "hefa", "berɛ", "bere", "nkɔ", "nko",
    "adwuma", "haw", "brɛ", "bre", "boa", "mepa", "kyɛw", "kyew", "medaase", "yoo", "aane",
    "daabi", "ampa", "papa", "kɛkɛ", "keke", "bio", "ansa", "sɛnea", "senea", "nanso",
    "ɛwɔ", "ewo", "ɛsɛ", "ese", "wobɛtumi", "wobetumi", "metumi", "ntumi", "mentumi",
    "yɛbɛyɛ", "yebeye", "mɛyɛ", "meye", "aboa", "mfomsoɔ", "mfomsoo", "nsɛm", "nsem",
    "akyi", "anim", "tumi", "nya", "di", "kan", "twɛn", "twen", "hwɛ", "hwe", "sɔ",
    "chale", "charley", "herh", "eii", "aah", "paa", "ankasa", "koraa", "mpo", "dɛ",
}

TWI_DIACRITIC_RE = re.compile(r"[ɛɔƐƆ]")

TECH_TERMS = {
    "array", "list", "loop", "for", "while", "if", "else", "elif", "return", "function",
    "def", "index", "range", "len", "bug", "error", "traceback", "exception", "syntax",
    "compile", "runtime", "variable", "dict", "dictionary", "key", "value", "sort",
    "bubble", "swap", "assert", "test", "pass", "fail", "output", "input", "print",
    "none", "null", "int", "float", "string", "str", "boolean", "true", "false",
    "iteration", "increment", "boundary", "off-by-one", "mutate", "copy", "algorithm",
    "python", "code", "script", "debug", "logic", "condition", "parameter", "argument",
}

FRUSTRATION_MARKERS = {
    "bug", "error", "traceback", "fail", "failing", "wrong", "broken", "stuck", "confused",
    "why", "adɛn", "aden", "haw", "ntumi", "mentumi", "mfomsoɔ", "mfomsoo", "eii", "herh",
    "doesn't work", "not working", "crash", "crashing", "nkɔ", "nko", "ɛnyɛ", "enye",
}

SYNTAX_MARKERS = {
    "syntax", "range", "len", "index", "loop", "for", "def", "return", "indent", "colon",
    "bracket", "slice", "swap", "dict", "list", "array", "how to write", "sɛnea", "senea",
}

VERIFICATION_MARKERS = {
    "check", "correct", "right", "pass", "test", "verify", "ɛyɛ", "eye", "hwɛ", "hwe", "ampa",
}


def build_condition_system_instruction(condition: str, task: Optional[Dict] = None) -> str:
    """Return strict pedagogical & linguistic system instructions for Condition A, B, or C."""
    cond = (condition or "C").upper()
    task_context = ""
    if task:
        task_context = (
            f"\nCurrent Programming Task: {task['title']} ({task['category']})\n"
            f"Task Requirements:\n{task['instructions']}\n"
        )

    pedagogy_base = (
        "You are SukuuPath Code Lab Assistant, an engineering tutor helping a university student solve a Python task. "
        "Guide the student clearly with concise, accurate debugging hints and explanations rather than dumping the full solution immediately, "
        "unless they explicitly ask for a worked example. Keep responses focused, well-structured, and practical."
        f"{task_context}\n"
    )

    if cond == "A":
        return (
            pedagogy_base
            + "STRICT EXPERIMENTAL CONSTRAINT — CONDITION A (ENGLISH-ONLY BASELINE):\n"
            "- Communicate EXCLUSIVELY in clear, standard academic English.\n"
            "- Do NOT use Twi or any other Ghanaian language words.\n"
            "- If the student writes in Twi or mixes Twi with English, politely remind them in English that this session is English-only and ask them to rephrase in English, while still offering brief English guidance if their code/error is visible."
        )

    if cond == "B":
        return (
            pedagogy_base
            + "STRICT EXPERIMENTAL CONSTRAINT — CONDITION B (STRICT TWI):\n"
            "- Respond ENTIRELY in natural, respectful Asante Twi.\n"
            "- Translate EVERY technical and programming explanation into pure Twi equivalents or descriptive Twi phrases (e.g., use Twi descriptions instead of English loanwords like 'array', 'loop', 'bug', 'variable', 'index', 'sort').\n"
            "- Do NOT write English prose sentences. Only valid Python syntax tokens inside fenced ```python``` code blocks may remain in Python syntax.\n"
            "- Even if the student writes in English, respond strictly in Twi."
        )

    # Condition C: Fluid Code-Switching
    return (
        pedagogy_base
        + "EXPERIMENTAL CONDITION — CONDITION C (FLUID ENGLISH–TWI CODE-SWITCHING):\n"
        "- Embrace natural Ghanaian university-style English–Twi code-switching (the natural sweet spot between English CS syntax and conversational Twi reasoning).\n"
        "- Mirror the student's language blend: keep standard English software engineering terms (`array`, `list`, `loop`, `index`, `bug`, `return`, `function`, `range`, `off-by-one`, `swap`) intact while explaining the logic, cause of errors, and next steps naturally in conversational Twi mixed with English.\n"
        "- Never force awkward artificial Twi translations for standard CS terms, and never scold the student for mixing languages.\n"
        "- Example tone: \"Hwɛ wo `for` loop no mu — `range(len(scores) - 1)` no bɛgya last element no wɔ akyi. Enti sɛ woyɛ `range(len(scores))` a, ɛbɛfa list no nyinaa.\""
    )


def analyze_code_switch(
    message: str,
    previous_mode: Optional[str] = None,
    has_console_error: bool = False,
) -> Dict:
    """Detect language mode, timestamped code-switching events, direction, and inferred trigger."""
    text = (message or "").strip()
    lower = text.lower()
    tokens = re.findall(r"[a-zA-ZɛɔƐƆ']+", lower)

    twi_hits = sorted({tok for tok in tokens if tok in TWI_LEXICON})
    has_twi_diacritic = bool(TWI_DIACRITIC_RE.search(text))
    tech_hits = sorted({tok for tok in tokens if tok in TECH_TERMS})

    # Estimate non-Twi English tokens (excluding single-letter vars)
    english_like = [tok for tok in tokens if len(tok) > 1 and tok not in TWI_LEXICON]

    twi_score = len(twi_hits) + (2 if has_twi_diacritic else 0)
    eng_score = len(english_like)

    if twi_score == 0:
        language_mode = "english"
    elif eng_score == 0 or (twi_score >= 3 and len(tech_hits) == 0 and eng_score <= 1):
        language_mode = "twi"
    else:
        language_mode = "code_switched"

    # Determine switch event & direction
    switch_event = False
    switch_direction = "none"

    if language_mode == "code_switched":
        switch_event = True
        if previous_mode == "english":
            switch_direction = "en_to_twi"
        elif previous_mode == "twi":
            switch_direction = "twi_to_en"
        else:
            switch_direction = "intra_sentential"
    elif previous_mode and previous_mode != language_mode:
        switch_event = True
        if previous_mode == "english" and language_mode == "twi":
            switch_direction = "en_to_twi"
        elif previous_mode == "twi" and language_mode == "english":
            switch_direction = "twi_to_en"
        else:
            switch_direction = f"{previous_mode}_to_{language_mode}"

    # Infer trigger / reason for switching
    if has_console_error or any(m in lower for m in FRUSTRATION_MARKERS):
        switch_trigger = "debugging_frustration"
    elif any(m in lower for m in VERIFICATION_MARKERS):
        switch_trigger = "verification"
    elif any(m in lower for m in SYNTAX_MARKERS):
        switch_trigger = "syntax_structure"
    elif "?" in text or "explain" in lower or "kyerɛ" in lower or "ase" in lower:
        switch_trigger = "concept_explanation"
    else:
        switch_trigger = "general"

    return {
        "language_mode": language_mode,
        "switch_event": switch_event,
        "switch_direction": switch_direction,
        "switch_trigger": switch_trigger,
        "twi_tokens": twi_hits[:12],
        "tech_terms": tech_hits[:12],
    }


def _build_turn_prompt(
    messages: List[Dict],
    code_snapshot: Optional[str],
    console_output: Optional[str],
) -> str:
    """Format multi-turn chat history plus live editor & console context for Gemini Interactions."""
    parts: List[str] = []

    if code_snapshot:
        parts.append(f"[Student's Current Python Code]\n```python\n{code_snapshot.strip()}\n```")

    if console_output:
        parts.append(f"[Latest Console / Test Output]\n```text\n{console_output.strip()[:1500]}\n```")

    if len(messages) > 1:
        history_lines = []
        for msg in messages[:-1][-8:]:
            role = "Student" if msg.get("role") == "user" else "Assistant"
            history_lines.append(f"{role}: {msg.get('content', '')}")
        parts.append("[Recent Conversation History]\n" + "\n".join(history_lines))

    latest_user = messages[-1].get("content", "") if messages else ""
    parts.append(f"[Student's Latest Message]\n{latest_user}")
    return "\n\n".join(parts)


async def generate_ide_reply_with_gemini(
    condition: str,
    task: Optional[Dict],
    messages: List[Dict],
    code_snapshot: Optional[str] = None,
    console_output: Optional[str] = None,
    previous_interaction_id: Optional[str] = None,
) -> Tuple[str, Optional[str], str]:
    """
    Generate an IDE assistant response using the official Google Gemini Interactions API (`google-genai`).
    Returns (reply_text, interaction_id, provider_name).
    """
    gemini_api_key = os.getenv("GEMINI_API_KEY", "").strip()
    gemini_model = os.getenv("GEMINI_IDE_MODEL", "gemini-4-hydrogen").strip() or "gemini-4-hydrogen"
    system_instruction = build_condition_system_instruction(condition, task)

    if not gemini_api_key:
        raise RuntimeError("GEMINI_API_KEY is not configured in the backend environment.")

    from google import genai

    client = genai.Client(api_key=gemini_api_key)

    # When continuing a server-side interaction, send only the newest code/console context + latest message
    if previous_interaction_id:
        latest_only = messages[-1:] if messages else []
        prompt_input = _build_turn_prompt(latest_only, code_snapshot, console_output)
        interaction = client.interactions.create(
            model=gemini_model,
            system_instruction=system_instruction,
            input=prompt_input,
            previous_interaction_id=previous_interaction_id,
            generation_config={"max_output_tokens": 900},
        )
    else:
        prompt_input = _build_turn_prompt(messages, code_snapshot, console_output)
        interaction = client.interactions.create(
            model=gemini_model,
            system_instruction=system_instruction,
            input=prompt_input,
            generation_config={"max_output_tokens": 900},
        )

    reply_text = (interaction.output_text or "").strip()
    if not reply_text:
        reply_text = "I received your message, but could not generate a response. Please try again."

    return reply_text, getattr(interaction, "id", None), f"gemini:{gemini_model}"
