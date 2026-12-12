from datetime import datetime, timezone
import collections
import hashlib
import schemas

from firebase_db import get_firebase_db

def get_db_ref():
    return get_firebase_db()

def get_password_hash(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return get_password_hash(plain_password) == hashed_password

# ==========================================
# USERS
# ==========================================
def get_user_by_email(db, email: str):
    fdb = get_db_ref().reference('users').get() or {}
    for uid, udata in fdb.items():
        if udata.get('email') == email:
            udata['id'] = uid
            return udata
    return None

def create_user(db, user: schemas.UserCreate):
    ref = get_db_ref().reference('users').push()
    hashed_password = get_password_hash(user.password)
    user_data = {
        "email": user.email,
        "hashed_password": hashed_password,
        "first_name": user.first_name,
        "middle_name": user.middle_name,
        "last_name": user.last_name,
        "role": "student",
        "school": user.school,
        "level": user.level,
        "terms_accepted": user.terms,
        "is_active": True
    }
    ref.set(user_data)
    user_data["id"] = ref.key
    return user_data

def update_user_profile(user_id: str, profile_data: dict):
    ref = get_db_ref().reference(f'users/{user_id}')
    if ref.get() is None:
        return None
    ref.update(profile_data)
    updated = ref.get()
    if updated: updated['id'] = user_id
    return updated

def update_user_password(user_id: str, new_password: str):
    ref = get_db_ref().reference(f'users/{user_id}')
    if ref.get() is None:
        return False
    hashed_password = get_password_hash(new_password)
    ref.update({"hashed_password": hashed_password})
    return True

# ==========================================
# STUDY ITEMS
# ==========================================
def create_study_item(db, item: schemas.StudyItemCreate):
    ref = get_db_ref().reference('study_items').push()
    data = {
        "user_id": item.user_id,
        "item_type": item.item_type,
        "title": item.title,
        "content": item.content,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    ref.set(data)
    data["id"] = ref.key
    return data

def get_study_items(db, user_id: str):
    fdb = get_db_ref().reference('study_items').get() or {}
    results = []
    for iid, data in fdb.items():
        if str(data.get('user_id')) == str(user_id):
            data['id'] = iid
            results.append(data)
    
    # Sort descending by creation date
    results.sort(key=lambda x: x.get('created_at', ''), reverse=True)
    
    # Group by type for the frontend format
    grouped = collections.defaultdict(list)
    for r in results:
        grouped[r["item_type"]].append(r)
    return dict(grouped)

def delete_study_item(db, item_id: str):
    ref = get_db_ref().reference(f'study_items/{item_id}')
    ref.delete()
    return True

# ==========================================
# FEEDBACK
# ==========================================
def create_feedback(db, fb: schemas.FeedbackCreate):
    ref = get_db_ref().reference('feedback').push()
    data = {
        "output_type": fb.output_type,
        "feedback_type": fb.feedback_type,
        "language": fb.language,
        "confidence": fb.confidence,
        "content_preview": fb.content_preview,
        "user_id": fb.user_id,
        "is_resolved": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    ref.set(data)
    data["id"] = ref.key
    return data

def get_feedback_list(db, limit: int = 200):
    fdb = get_db_ref().reference('feedback').get() or {}
    results = []
    for fid, data in fdb.items():
        data['id'] = fid
        results.append(data)
    results.sort(key=lambda x: x.get('created_at', ''), reverse=True)
    return results[:limit]

def resolve_feedback(db, feedback_id: str):
    ref = get_db_ref().reference(f'feedback/{feedback_id}')
    item = ref.get()
    if item:
        ref.update({"is_resolved": True})
        item["is_resolved"] = True
        item["id"] = feedback_id
        return item
    return None

def get_feedback_stats(db) -> schemas.FeedbackStats:
    fdb = get_db_ref().reference('feedback').get() or {}
    total = len(fdb)
    resolved = sum(1 for data in fdb.values() if data.get('is_resolved'))
    grouped = collections.defaultdict(int)
    for data in fdb.values():
        grouped[data.get("feedback_type", "Unknown")] += 1
    
    return schemas.FeedbackStats(
        total=total,
        resolved=resolved,
        unresolved=total - resolved,
        by_type=dict(grouped)
    )

# ==========================================
# MATERIALS
# ==========================================
def create_material(db, mat: schemas.MaterialCreate):
    ref = get_db_ref().reference('materials').push()
    data = {
        "title": mat.title,
        "original_filename": mat.original_filename,
        "file_type": mat.file_type,
        "file_size": mat.file_size,
        "file_path": mat.file_path,
        "uploader_id": mat.uploader_id,
        "view_count": 0,
        "quiz_count": 0,
        "save_count": 0,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    ref.set(data)
    data["id"] = ref.key
    return data

def get_materials(db, uploader_id: str = None):
    fdb = get_db_ref().reference('materials').get() or {}
    results = []
    for mid, data in fdb.items():
        if uploader_id and str(data.get('uploader_id')) != str(uploader_id):
            continue
        data['id'] = mid
        results.append(data)
    results.sort(key=lambda x: x.get('created_at', ''), reverse=True)
    return results

def delete_material(db, material_id: str):
    ref = get_db_ref().reference(f'materials/{material_id}')
    ref.delete()
    return True

def increment_view_count(db, material_id: str):
    ref = get_db_ref().reference(f'materials/{material_id}')
    item = ref.get()
    if item:
        new_count = item.get("view_count", 0) + 1
        ref.update({"view_count": new_count})
        item["view_count"] = new_count
        item["id"] = material_id
        return item
    return None


# ==========================================
# CODE-SWITCHING IDE TELEMETRY & RESEARCH
# ==========================================
import json
import os
import random
import uuid
from pathlib import Path
from ide_prompts import CONDITION_META

_LOCAL_TELEMETRY_PATH = (
    Path("/tmp/local_ide_telemetry.json")
    if os.getenv("VERCEL")
    else Path(__file__).resolve().parent / "local_ide_telemetry.json"
)


def _read_local_ide_store() -> dict:
    if not _LOCAL_TELEMETRY_PATH.exists():
        return {"ide_sessions": {}, "ide_events": {}, "ide_runs": {}, "ide_surveys": {}}
    try:
        return json.loads(_LOCAL_TELEMETRY_PATH.read_text(encoding="utf-8"))
    except Exception:
        return {"ide_sessions": {}, "ide_events": {}, "ide_runs": {}, "ide_surveys": {}}


def _write_local_ide_store(store: dict) -> None:
    _LOCAL_TELEMETRY_PATH.write_text(json.dumps(store, indent=2), encoding="utf-8")


def _ide_get_collection(name: str) -> dict:
    try:
        return get_db_ref().reference(name).get() or {}
    except Exception:
        return _read_local_ide_store().get(name, {})


def _ide_set_item(collection: str, item_id: str, data: dict) -> None:
    try:
        get_db_ref().reference(f"{collection}/{item_id}").set(data)
    except Exception:
        store = _read_local_ide_store()
        store.setdefault(collection, {})[item_id] = data
        _write_local_ide_store(store)


def _ide_update_item(collection: str, item_id: str, patch: dict) -> dict:
    try:
        ref = get_db_ref().reference(f"{collection}/{item_id}")
        current = ref.get() or {}
        current.update(patch)
        ref.update(patch)
        return current
    except Exception:
        store = _read_local_ide_store()
        col = store.setdefault(collection, {})
        current = col.get(item_id, {})
        current.update(patch)
        col[item_id] = current
        _write_local_ide_store(store)
        return current


def _ide_get_item(collection: str, item_id: str) -> dict:
    try:
        return get_db_ref().reference(f"{collection}/{item_id}").get() or {}
    except Exception:
        return _read_local_ide_store().get(collection, {}).get(item_id, {})


def pick_balanced_ide_condition() -> str:
    sessions = _ide_get_collection("ide_sessions")
    counts = {"A": 0, "B": 0, "C": 0}
    for sdata in sessions.values():
        cond = (sdata.get("condition") or "").upper()
        if cond in counts:
            counts[cond] += 1
    min_count = min(counts.values())
    candidates = [k for k, v in counts.items() if v == min_count]
    return random.choice(candidates)


def create_ide_session(req: schemas.IdeSessionCreate) -> dict:
    raw_cond = (req.condition or "auto").strip().upper()
    cond = raw_cond if raw_cond in ("A", "B", "C") else pick_balanced_ide_condition()
    meta = CONDITION_META[cond]
    session_id = f"ses_{uuid.uuid4().hex[:12]}"
    participant = (req.participant_code or "").strip() or f"P-{uuid.uuid4().hex[:6].upper()}"
    now_iso = datetime.now(timezone.utc).isoformat()

    data = {
        "id": session_id,
        "user_id": req.user_id,
        "participant_code": participant,
        "task_id": req.task_id,
        "condition": cond,
        "condition_label": meta["label"],
        "condition_short_label": meta["short_label"],
        "blind_mode": req.blind_mode,
        "started_at": now_iso,
        "completed_at": None,
        "time_to_completion_sec": None,
        "turn_count": 0,
        "run_count": 0,
        "code_switch_count": 0,
        "last_language_mode": None,
        "last_interaction_id": None,
        "passed": False,
    }
    _ide_set_item("ide_sessions", session_id, data)
    return data


def get_ide_session(session_id: str) -> dict:
    return _ide_get_item("ide_sessions", session_id)


def log_ide_chat_event(
    session_id: str,
    task_id: str,
    condition: str,
    user_message: str,
    assistant_reply: str,
    analysis: dict,
    provider: str,
    interaction_id: str = None,
) -> dict:
    session = _ide_get_item("ide_sessions", session_id) or {}
    turn_index = int(session.get("turn_count", 0)) + 1
    switch_count = int(session.get("code_switch_count", 0)) + (1 if analysis.get("switch_event") else 0)
    now_iso = datetime.now(timezone.utc).isoformat()
    event_id = f"evt_{uuid.uuid4().hex[:12]}"

    event_data = {
        "id": event_id,
        "session_id": session_id,
        "participant_code": session.get("participant_code", "UNKNOWN"),
        "task_id": task_id,
        "condition": condition,
        "turn_index": turn_index,
        "timestamp": now_iso,
        "language_mode": analysis.get("language_mode", "english"),
        "switch_event": bool(analysis.get("switch_event", False)),
        "switch_direction": analysis.get("switch_direction", "none"),
        "switch_trigger": analysis.get("switch_trigger", "general"),
        "twi_tokens": analysis.get("twi_tokens", []),
        "tech_terms": analysis.get("tech_terms", []),
        "message_preview": (user_message or "")[:240],
        "reply_preview": (assistant_reply or "")[:240],
        "provider": provider,
    }
    _ide_set_item("ide_events", event_id, event_data)

    patch = {
        "turn_count": turn_index,
        "code_switch_count": switch_count,
        "last_language_mode": analysis.get("language_mode"),
    }
    if interaction_id:
        patch["last_interaction_id"] = interaction_id
    if session:
        _ide_update_item("ide_sessions", session_id, patch)

    return event_data


def log_ide_run_event(req: schemas.IdeRunLogRequest) -> dict:
    session = _ide_get_item("ide_sessions", req.session_id) or {}
    now_dt = datetime.now(timezone.utc)
    now_iso = now_dt.isoformat()
    run_id = f"run_{uuid.uuid4().hex[:12]}"

    time_to_completion = session.get("time_to_completion_sec")
    completed_at = session.get("completed_at")

    if req.passed and not session.get("passed"):
        completed_at = now_iso
        started_str = session.get("started_at")
        if started_str:
            try:
                started_dt = datetime.fromisoformat(started_str.replace("Z", "+00:00"))
                time_to_completion = round(max(0.0, (now_dt - started_dt).total_seconds()), 2)
            except Exception:
                time_to_completion = None

    run_data = {
        "id": run_id,
        "session_id": req.session_id,
        "task_id": req.task_id,
        "passed": req.passed,
        "passed_tests": req.passed_tests,
        "total_tests": req.total_tests,
        "stderr": (req.stderr or "")[:500] if req.stderr else None,
        "duration_ms": req.duration_ms,
        "timestamp": now_iso,
        "time_to_completion_sec": time_to_completion,
    }
    _ide_set_item("ide_runs", run_id, run_data)

    if session:
        patch = {
            "run_count": int(session.get("run_count", 0)) + 1,
        }
        if req.passed and not session.get("passed"):
            patch["passed"] = True
            patch["completed_at"] = completed_at
            patch["time_to_completion_sec"] = time_to_completion
        _ide_update_item("ide_sessions", req.session_id, patch)

    return run_data


def save_ide_survey(req: schemas.IdeSurveyRequest) -> dict:
    now_iso = datetime.now(timezone.utc).isoformat()
    survey_id = f"srv_{uuid.uuid4().hex[:12]}"
    data = {
        "id": survey_id,
        "session_id": req.session_id,
        "task_id": req.task_id,
        "condition": req.condition.upper(),
        "cognitive_load": max(1, min(5, req.cognitive_load)),
        "frustration_level": max(1, min(5, req.frustration_level)),
        "explanation_clarity": max(1, min(5, req.explanation_clarity)),
        "naturalness_score": max(1, min(5, req.naturalness_score)),
        "notes": (req.notes or "").strip()[:1000],
        "created_at": now_iso,
    }
    _ide_set_item("ide_surveys", survey_id, data)
    return data


def get_ide_telemetry_summary() -> dict:
    sessions = list(_ide_get_collection("ide_sessions").values())
    events = list(_ide_get_collection("ide_events").values())
    surveys = list(_ide_get_collection("ide_surveys").values())

    by_condition = {}
    for cond_code in ("A", "B", "C"):
        c_sessions = [s for s in sessions if (s.get("condition") or "").upper() == cond_code]
        c_completed = [s for s in c_sessions if s.get("passed")]
        c_times = [s["time_to_completion_sec"] for s in c_completed if isinstance(s.get("time_to_completion_sec"), (int, float))]
        c_turns = [int(s.get("turn_count", 0)) for s in c_sessions]
        c_switches = [int(s.get("code_switch_count", 0)) for s in c_sessions]
        c_surveys = [sv for sv in surveys if (sv.get("condition") or "").upper() == cond_code]

        by_condition[cond_code] = {
            "condition": cond_code,
            "label": CONDITION_META[cond_code]["label"],
            "short_label": CONDITION_META[cond_code]["short_label"],
            "sessions": len(c_sessions),
            "completed_sessions": len(c_completed),
            "completion_rate": round((len(c_completed) / len(c_sessions)) * 100, 1) if c_sessions else 0.0,
            "avg_time_to_completion_sec": round(sum(c_times) / len(c_times), 1) if c_times else None,
            "avg_turns": round(sum(c_turns) / len(c_turns), 2) if c_turns else 0.0,
            "total_code_switches": sum(c_switches),
            "avg_cognitive_load": round(sum(sv["cognitive_load"] for sv in c_surveys) / len(c_surveys), 2) if c_surveys else None,
            "avg_frustration": round(sum(sv["frustration_level"] for sv in c_surveys) / len(c_surveys), 2) if c_surveys else None,
            "avg_clarity": round(sum(sv["explanation_clarity"] for sv in c_surveys) / len(c_surveys), 2) if c_surveys else None,
            "avg_naturalness": round(sum(sv["naturalness_score"] for sv in c_surveys) / len(c_surveys), 2) if c_surveys else None,
            "survey_count": len(c_surveys),
        }

    trigger_counts = collections.Counter()
    direction_counts = collections.Counter()
    switch_events = []
    for ev in events:
        if ev.get("switch_event"):
            trigger_counts[ev.get("switch_trigger", "general")] += 1
            direction_counts[ev.get("switch_direction", "intra_sentential")] += 1
            switch_events.append(ev)

    switch_events.sort(key=lambda x: x.get("timestamp", ""), reverse=True)
    sessions.sort(key=lambda x: x.get("started_at", ""), reverse=True)
    surveys.sort(key=lambda x: x.get("created_at", ""), reverse=True)

    return {
        "totals": {
            "sessions": len(sessions),
            "completed_sessions": sum(1 for s in sessions if s.get("passed")),
            "total_turns": len(events),
            "total_switch_events": len(switch_events),
            "total_surveys": len(surveys),
        },
        "by_condition": by_condition,
        "switch_triggers": dict(trigger_counts),
        "switch_directions": dict(direction_counts),
        "recent_switch_events": switch_events[:40],
        "recent_sessions": sessions[:30],
        "recent_surveys": surveys[:20],
    }


def export_ide_telemetry_rows() -> list:
    sessions = _ide_get_collection("ide_sessions")
    events = list(_ide_get_collection("ide_events").values())
    surveys_by_session = {
        sv.get("session_id"): sv for sv in _ide_get_collection("ide_surveys").values()
    }

    rows = []
    for ev in sorted(events, key=lambda x: x.get("timestamp", "")):
        sid = ev.get("session_id", "")
        ses = sessions.get(sid, {})
        sv = surveys_by_session.get(sid, {})
        rows.append({
            "timestamp": ev.get("timestamp", ""),
            "session_id": sid,
            "participant_code": ses.get("participant_code", ev.get("participant_code", "")),
            "task_id": ev.get("task_id", ""),
            "condition": ev.get("condition", ""),
            "turn_index": ev.get("turn_index", 0),
            "language_mode": ev.get("language_mode", ""),
            "switch_event": ev.get("switch_event", False),
            "switch_direction": ev.get("switch_direction", ""),
            "switch_trigger": ev.get("switch_trigger", ""),
            "twi_tokens": "|".join(ev.get("twi_tokens", [])),
            "tech_terms": "|".join(ev.get("tech_terms", [])),
            "session_passed": ses.get("passed", False),
            "time_to_completion_sec": ses.get("time_to_completion_sec", ""),
            "cognitive_load": sv.get("cognitive_load", ""),
            "frustration_level": sv.get("frustration_level", ""),
            "explanation_clarity": sv.get("explanation_clarity", ""),
            "naturalness_score": sv.get("naturalness_score", ""),
            "message_preview": ev.get("message_preview", ""),
        })
    return rows

