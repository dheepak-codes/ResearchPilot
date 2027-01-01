from fastapi.testclient import TestClient

from app import main, rag, services


def make_pdf(text):
    stream = f"BT /F1 12 Tf 20 100 Td ({text}) Tj ET"
    objs = ["<</Type/Catalog/Pages 2 0 R>>", "<</Type/Pages/Kids[3 0 R]/Count 1>>",
            "<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>",
            f"<</Length {len(stream)}>>stream\n{stream}\nendstream", "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>"]
    out, offsets = "%PDF-1.4\n", []
    for i, obj in enumerate(objs, 1):
        offsets.append(len(out))
        out += f"{i} 0 obj{obj}endobj\n"
    xref = len(out)
    out += "xref\n0 6\n0000000000 65535 f \n" + "".join(f"{o:010} 00000 n \n" for o in offsets)
    return (out + f"trailer<</Size 6/Root 1 0 R>>\nstartxref\n{xref}\n%%EOF").encode()


class FakeEmbedder:
    def embed_documents(self, texts):
        return [[1.0] * rag.DIM for _ in texts]

    def embed_query(self, text):
        return [1.0] * rag.DIM


def test_upload_ask_isolation_and_validation(monkeypatch):
    monkeypatch.setattr(rag, "embedder", FakeEmbedder)
    monkeypatch.setattr(services, "ask_llm", lambda s, p: rag.Answer(answer="Blue [1] [9]", used=[1]))
    client = TestClient(main.app)

    bad = client.post("/api/documents", files={"file": ("a.pdf", b"hello")})
    assert bad.status_code == 400
    big = client.post("/api/documents", files={"file": ("a.pdf", b"%PDF-" + b"x" * rag.MAX_BYTES)})
    assert big.status_code == 413

    doc = client.post("/api/documents", files={"file": ("a.pdf", make_pdf("The sky is blue"))}).json()
    body = {"question": "Sky colour?", "passages": doc["passages"], "vectors": doc["vectors"]}
    reply = client.post("/api/documents/ask", json=body).json()
    assert reply["answer"] == "Blue [1] "
    assert reply["references"][0]["page"] == 1 and "blue" in reply["references"][0]["text"]
    assert client.post("/api/documents/ask", json={**body, "vectors": "AAAA"}).status_code == 400


def test_report_follow_up(monkeypatch):
    monkeypatch.setattr(services, "ask_llm", lambda schema, prompt: schema(answer="From report [1]"))
    reply = TestClient(main.app).post("/api/research/followup",
                                      json={"report": "A report long enough to pass [1]", "question": "Why?"})
    assert reply.json() == {"answer": "From report [1]"}
