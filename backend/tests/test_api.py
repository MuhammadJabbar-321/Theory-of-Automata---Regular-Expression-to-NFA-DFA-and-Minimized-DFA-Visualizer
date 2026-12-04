from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)
ASSIGNED = "dfg + d(f + ff + fff)*g + gd"


def test_health_and_project():
    assert client.get("/api/health").json() == {"status": "ok"}
    info = client.get("/api/project").json()
    assert info["expression"] == ASSIGNED and "project_number" not in info


def test_automata_for_the_fixed_expression():
    body = client.get("/api/automata").json()
    assert body["expression"] == ASSIGNED
    assert body["alphabet"] == ["d", "f", "g"]
    assert body["summary"]["dfa_states"] == 10 and body["summary"]["min_dfa_states"] == 4
    assert body["equivalence"]["equivalent"] is True and body["minimization"]["methods_agree"] is True
    assert body["nfa"]["table"]["columns"] == ["d", "f", "g"]
    assert len(body["nfa"]["accepting"]) == 3
    assert any(e["symbols"] == ["f"] and e["source"] == e["target"] for e in body["minimization"]["minimized"]["edges"])


def test_simulate_endpoint_consistent():
    res = client.post("/api/simulate", json={"strings": ["dfg", "dffg", "df", "gd", "ε", "dgg"]})
    results = res.json()["results"]
    assert [r["dfa"]["accepted"] for r in results] == [True, True, False, True, False, False]
    assert all(r["consistent"] for r in results)
    assert "no transition" in results[-1]["min_dfa"]["message"].lower()


def test_missing_field_is_clean_error():
    res = client.post("/api/simulate", json={"strings": "abc"})
    assert res.status_code == 422 and res.json()["error"]["type"] == "invalid_request"


def test_overlong_string_rejected():
    assert client.post("/api/simulate", json={"strings": ["d" * 500]}).status_code == 400


def test_report_pdf_has_no_project_number():
    res = client.post("/api/report", json={"strings": ["dfg", "df"]})
    assert res.status_code == 200 and res.content.startswith(b"%PDF")


def test_search_bar_accepts_the_project_expression_with_any_spacing():
    for text in [ASSIGNED, "dfg+d(f+ff+fff)*g+gd", "  dfg + d ( f + ff + fff ) * g + gd  "]:
        res = client.post("/api/check", json={"expression": text})
        assert res.status_code == 200 and res.json()["ok"] is True


def test_search_bar_rejects_other_valid_expressions():
    for text in ["(a+b)*abb", "hello", "dfg", "gd + dfg + d(f + ff + fff)*g"]:
        res = client.post("/api/check", json={"expression": text})
        err = res.json()["error"]
        assert res.status_code == 400 and err["type"] == "unsupported_expression"
        assert "works only on the expression given for the project" in err["message"]
        assert ASSIGNED in err["message"]


def test_search_bar_reports_syntax_errors_with_position():
    res = client.post("/api/check", json={"expression": "dfg + (f"})
    err = res.json()["error"]
    assert err["type"] == "syntax_error" and "closing parenthesis" in err["message"] and err["position"] == 7
    assert client.post("/api/check", json={"expression": ""}).json()["error"]["type"] == "syntax_error"
