"""A small local assistant. Use --test for an offline simulation."""
import sys
import json
from urllib.request import Request, urlopen


def chat(messages):
    """One text-only request to a locally installed Ollama model."""
    body = {"model": "qwen2.5:0.5b", "messages": messages, "stream": False,
            "options": {"temperature": 0, "num_predict": 160}}
    request = Request("http://127.0.0.1:11434/api/chat",
                      data=json.dumps(body).encode(),
                      headers={"Content-Type": "application/json"})
    with urlopen(request, timeout=90) as response:
        data = json.load(response)
    return data["message"]["content"].strip()


SYSTEM = {"role": "system", "content": "Explain programming in plain English. Use a short example."}


def turn(history, question, send=chat):
    if not question.strip() or len(question) > 500:
        raise ValueError("Please enter between 1 and 500 characters")
    user = {"role": "user", "content": question}
    reply = send([SYSTEM, *history[-4:], user])
    if not reply:
        raise ValueError("Model returned no text")
    history.extend([user, {"role": "assistant", "content": reply}])
    del history[:-4]
    return reply


def test():
    history, calls = [], []

    def fake(messages):
        calls.append(messages)
        return "example"

    for query in ["one", "two", "three", "four"]:
        turn(history, query, fake)
    assert len(history) == 4 and history[0]["content"] == "three"
    assert calls[-1][0] == SYSTEM and calls[-1][1]["content"] == "two"
    before = history.copy()
    try:
        turn(history, " ", fake)
    except ValueError:
        pass
    assert history == before and len(calls) == 4
    print("History checks passed")


if __name__ == "__main__":
    if "--test" in sys.argv:
        test()
    else:
        history = []
        print("Local chat. Use /clear to forget this session or /quit to exit.")
        while True:
            try:
                query = input("You: ").strip()
                if query == "/quit":
                    break
                if query == "/clear":
                    history.clear()
                    continue
                print("Assistant:", turn(history, query))
            except (EOFError, KeyboardInterrupt):
                break
            except (OSError, ValueError, KeyError) as error:
                print("Check input, model and local Ollama service:", error)
