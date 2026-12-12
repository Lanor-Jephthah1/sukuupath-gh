"""Unit tests for the AI Code-Switching IDE task bank, prompt engine, switch detector, and telemetry."""

import json
import sys
import tempfile
import unittest
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import ide_tasks
import ide_prompts


def _exec_task(code: str, test_code: str):
    ns = {}
    exec(compile(code, "solution.py", "exec"), ns)
    exec(compile(test_code, "tests.py", "exec"), ns)
    return ns["_run_tests"]()


class TestIdeTasks(unittest.TestCase):
    def test_starter_code_fails_and_solutions_pass(self):
        solutions = {
            "debug-grade-analyzer": '''
def analyze_grades(scores, pass_mark=50):
    if not scores:
        return {"average": 0.0, "passed": 0, "highest": None}
    total = sum(scores)
    passed = sum(1 for s in scores if s >= pass_mark)
    highest = max(scores)
    return {"average": round(total / len(scores), 2), "passed": passed, "highest": highest}
''',
            "implement-bubble-sort": '''
def custom_sort(numbers):
    arr = list(numbers)
    n = len(arr)
    for i in range(n):
        for j in range(0, n - i - 1):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
    return arr
''',
            "array-frequency-filter": '''
def find_frequent_items(items, min_count=2):
    counts = {}
    for item in items:
        counts[item] = counts.get(item, 0) + 1
    seen = set()
    out = []
    for item in items:
        if counts[item] >= min_count and item not in seen:
            seen.add(item)
            out.append(item)
    return out
''',
        }

        tasks = ide_tasks.list_ide_tasks()
        self.assertEqual(len(tasks), 3)

        for task in tasks:
            # Starter code should NOT pass all tests
            starter_results = _exec_task(task["starter_code"], task["test_code"])
            self.assertFalse(
                all(r["passed"] for r in starter_results),
                f"Starter code unexpectedly passed all tests for {task['id']}",
            )

            # Reference solution MUST pass all tests
            sol_results = _exec_task(solutions[task["id"]], task["test_code"])
            self.assertTrue(
                all(r["passed"] for r in sol_results),
                f"Reference solution failed for {task['id']}: {sol_results}",
            )


class TestCodeSwitchDetector(unittest.TestCase):
    def test_english_only(self):
        res = ide_prompts.analyze_code_switch("Why is my for loop skipping the last element in the array?")
        self.assertEqual(res["language_mode"], "english")
        self.assertFalse(res["switch_event"])
        self.assertIn("loop", res["tech_terms"])
        self.assertIn("array", res["tech_terms"])

    def test_code_switched_debugging(self):
        res = ide_prompts.analyze_code_switch(
            "Chale, adɛn nti na me for loop no gya last element wɔ array no mu? The bug is frustrating.",
            previous_mode="english",
            has_console_error=True,
        )
        self.assertEqual(res["language_mode"], "code_switched")
        self.assertTrue(res["switch_event"])
        self.assertEqual(res["switch_direction"], "en_to_twi")
        self.assertEqual(res["switch_trigger"], "debugging_frustration")
        self.assertTrue(len(res["twi_tokens"]) >= 2)
        self.assertIn("loop", res["tech_terms"])

    def test_pure_twi(self):
        res = ide_prompts.analyze_code_switch("Mepa wo kyɛw boa me, mente aseɛ koraa", previous_mode="english")
        self.assertEqual(res["language_mode"], "twi")
        self.assertTrue(res["switch_event"])
        self.assertEqual(res["switch_direction"], "en_to_twi")

    def test_condition_prompts_differ(self):
        task = ide_tasks.get_ide_task("debug-grade-analyzer")
        p_a = ide_prompts.build_condition_system_instruction("A", task)
        p_b = ide_prompts.build_condition_system_instruction("B", task)
        p_c = ide_prompts.build_condition_system_instruction("C", task)
        self.assertIn("ENGLISH-ONLY", p_a)
        self.assertIn("STRICT TWI", p_b)
        self.assertIn("CODE-SWITCHING", p_c)


if __name__ == "__main__":
    unittest.main()
