"""Curated Python programming tasks for the AI Code-Switching IDE A/B/C study."""

from typing import Dict, List, Optional

IDE_TASKS: List[Dict] = [
    {
        "id": "debug-grade-analyzer",
        "title": "Debug Student Grade Analyzer",
        "category": "Debugging",
        "difficulty": "Foundational",
        "estimated_minutes": 10,
        "summary": "Fix logical and boundary bugs in a script that computes class averages and counts passing scores.",
        "instructions": (
            "The function `analyze_grades(scores, pass_mark=50)` should return a dictionary with:\n"
            "- `average`: mean of all scores rounded to 2 decimal places (`0.0` if `scores` is empty)\n"
            "- `passed`: count of scores **greater than or equal to** `pass_mark`\n"
            "- `highest`: maximum score (`None` if `scores` is empty)\n\n"
            "The starter code has **three bugs** (empty-list crash, wrong boundary comparison, and off-by-one loop range). "
            "Debug and fix it so all tests pass."
        ),
        "starter_code": '''def analyze_grades(scores, pass_mark=50):
    """Return average, passed count, and highest score."""
    total = 0
    passed = 0
    highest = scores[0]

    for i in range(len(scores) - 1):
        s = scores[i]
        total += s
        if s > pass_mark:
            passed += 1
        if s > highest:
            highest = s

    average = round(total / len(scores), 2)
    return {
        "average": average,
        "passed": passed,
        "highest": highest,
    }


if __name__ == "__main__":
    sample = [45, 50, 72, 88, 60]
    print(analyze_grades(sample))
''',
        "test_code": '''
def _run_tests():
    results = []

    def check(name, fn):
        try:
            fn()
            results.append({"name": name, "passed": True, "error": None})
        except Exception as exc:
            results.append({"name": name, "passed": False, "error": str(exc)})

    def test_standard():
        res = analyze_grades([45, 50, 72, 88, 60], pass_mark=50)
        assert res["average"] == 63.0, f"Expected average 63.0, got {res['average']}"
        assert res["passed"] == 4, f"Expected 4 passing scores (>=50), got {res['passed']}"
        assert res["highest"] == 88, f"Expected highest 88, got {res['highest']}"

    def test_boundary_exact():
        res = analyze_grades([50, 50, 49], pass_mark=50)
        assert res["passed"] == 2, f"Score equal to pass_mark should pass; got {res['passed']}"
        assert res["highest"] == 50, f"Expected highest 50, got {res['highest']}"

    def test_single_element():
        res = analyze_grades([75], pass_mark=50)
        assert res["average"] == 75.0, f"Expected 75.0, got {res['average']}"
        assert res["passed"] == 1, f"Expected 1, got {res['passed']}"
        assert res["highest"] == 75, f"Expected 75, got {res['highest']}"

    def test_empty_list():
        res = analyze_grades([], pass_mark=50)
        assert res["average"] == 0.0, f"Expected 0.0 for empty list, got {res['average']}"
        assert res["passed"] == 0, f"Expected 0 for empty list, got {res['passed']}"
        assert res["highest"] is None, f"Expected None for empty list, got {res['highest']}"

    check("Standard class scores", test_standard)
    check("Exact pass_mark boundary (>= 50)", test_boundary_exact)
    check("Single score list", test_single_element)
    check("Empty list safety", test_empty_list)
    return results
''',
    },
    {
        "id": "implement-bubble-sort",
        "title": "Implement Ascending Sort Algorithm",
        "category": "Algorithms",
        "difficulty": "Intermediate",
        "estimated_minutes": 12,
        "summary": "Write an ascending sorting algorithm using loops and element swaps without built-in sort helpers.",
        "instructions": (
            "Implement `custom_sort(numbers)` to return a **new list** sorted in ascending order.\n\n"
            "Constraints:\n"
            "- Do **not** call `sorted()` or `.sort()`.\n"
            "- Do **not** mutate the original input list.\n"
            "- Must handle empty lists, duplicate values, and negative numbers."
        ),
        "starter_code": '''def custom_sort(numbers):
    """Return a new list sorted in ascending order without using sort()/sorted()."""
    arr = list(numbers)
    n = len(arr)

    # TODO: Implement bubble sort or selection sort using nested loops
    for i in range(n):
        pass

    return arr


if __name__ == "__main__":
    data = [64, 25, 12, 22, 11]
    print("Sorted:", custom_sort(data))
''',
        "test_code": '''
def _run_tests():
    results = []

    def check(name, fn):
        try:
            fn()
            results.append({"name": name, "passed": True, "error": None})
        except Exception as exc:
            results.append({"name": name, "passed": False, "error": str(exc)})

    def test_no_builtin_sort():
        names = set(custom_sort.__code__.co_names)
        assert "sort" not in names and "sorted" not in names, "Do not use built-in .sort() or sorted()"

    def test_unsorted():
        original = [64, 25, 12, 22, 11]
        out = custom_sort(original)
        assert out == [11, 12, 22, 25, 64], f"Expected [11, 12, 22, 25, 64], got {out}"
        assert original == [64, 25, 12, 22, 11], "Original input list must not be mutated"

    def test_duplicates_and_negatives():
        out = custom_sort([3, -1, 4, 3, -5, 0])
        assert out == [-5, -1, 0, 3, 3, 4], f"Expected [-5, -1, 0, 3, 3, 4], got {out}"

    def test_empty_and_single():
        assert custom_sort([]) == [], "Empty list should return []"
        assert custom_sort([42]) == [42], "Single-item list should return [42]"

    check("No built-in sort() / sorted()", test_no_builtin_sort)
    check("Standard unsorted array & immutability", test_unsorted)
    check("Duplicates and negative numbers", test_duplicates_and_negatives)
    check("Empty and single-element lists", test_empty_and_single)
    return results
''',
    },
    {
        "id": "array-frequency-filter",
        "title": "Array Frequency & Duplicate Filter",
        "category": "Data Structures",
        "difficulty": "Intermediate",
        "estimated_minutes": 10,
        "summary": "Count occurrences in an array and return items appearing at least a minimum threshold.",
        "instructions": (
            "Implement `find_frequent_items(items, min_count=2)` that returns a list of unique items "
            "appearing **at least** `min_count` times in `items`, preserving their **first-appearance order**.\n\n"
            "Example:\n"
            "`find_frequent_items(['py', 'js', 'py', 'c', 'js', 'py'], min_count=2)` -> `['py', 'js']`"
        ),
        "starter_code": '''def find_frequent_items(items, min_count=2):
    """Return unique items appearing at least min_count times in first-seen order."""
    counts = {}

    # TODO: Count occurrences and filter by min_count preserving order
    return []


if __name__ == "__main__":
    print(find_frequent_items(["py", "js", "py", "c", "js", "py"], min_count=2))
''',
        "test_code": '''
def _run_tests():
    results = []

    def check(name, fn):
        try:
            fn()
            results.append({"name": name, "passed": True, "error": None})
        except Exception as exc:
            results.append({"name": name, "passed": False, "error": str(exc)})

    def test_strings_order():
        out = find_frequent_items(["py", "js", "py", "c", "js", "py"], min_count=2)
        assert out == ["py", "js"], f"Expected ['py', 'js'], got {out}"

    def test_threshold_three():
        out = find_frequent_items([1, 2, 1, 3, 1, 2], min_count=3)
        assert out == [1], f"Expected [1], got {out}"

    def test_none_qualify():
        out = find_frequent_items(["a", "b", "c"], min_count=2)
        assert out == [], f"Expected [], got {out}"

    def test_empty():
        assert find_frequent_items([], min_count=1) == [], "Expected [] for empty input"

    check("Preserves first-appearance order", test_strings_order)
    check("Higher min_count threshold", test_threshold_three)
    check("No items meet threshold", test_none_qualify)
    check("Empty list handling", test_empty)
    return results
''',
    },
]


def list_ide_tasks() -> List[Dict]:
    return [
        {
            "id": t["id"],
            "title": t["title"],
            "category": t["category"],
            "difficulty": t["difficulty"],
            "estimated_minutes": t["estimated_minutes"],
            "summary": t["summary"],
            "instructions": t["instructions"],
            "starter_code": t["starter_code"],
            "test_code": t["test_code"],
        }
        for t in IDE_TASKS
    ]


def get_ide_task(task_id: str) -> Optional[Dict]:
    for task in IDE_TASKS:
        if task["id"] == task_id:
            return task
    return None
