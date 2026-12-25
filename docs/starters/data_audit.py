"""Feature table audit. Requires pandas and scikit-learn."""
import sys
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.dummy import DummyClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GroupKFold, cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

EVENTS = pd.DataFrame([
    {"ticket": 2*u+j, "user": u, "minutes": (1 + 6*j + u%3),
     "escalated": int(j == 1) if u != 4 else int(j == 0)}
    for u in range(6) for j in range(2)
])
USERS = pd.DataFrame({"user": range(6), "region": ["eu","us","eu","us","eu","ap"]})


def prepare(events, users):
    if events.ticket.isna().any() or not events.ticket.is_unique:
        raise ValueError("duplicate or missing ticket")
    if users.user.isna().any() or events.user.isna().any():
        raise ValueError("missing user")
    joined = events.merge(users, how="left", on="user", validate="many_to_one", indicator=True)
    if (joined["_merge"] != "both").any() or joined.region.isna().any():
        raise ValueError("missing region")
    return joined.sort_values("ticket").reset_index(drop=True)


def evaluate(table):
    X, y = table[["minutes", "region"]], table.escalated
    split = list(GroupKFold(3).split(X, y, table.user))
    for train, test in split:
        assert set(table.user.iloc[train]).isdisjoint(table.user.iloc[test])
    prep = ColumnTransformer([
        ("time", StandardScaler(), ["minutes"]),
        ("place", OneHotEncoder(handle_unknown="ignore"), ["region"]),
    ])
    candidates = {"baseline": DummyClassifier(strategy="most_frequent"),
                  "model": make_pipeline(prep, LogisticRegression())}
    return {k: cross_val_score(model, X, y, cv=split, scoring="accuracy").tolist()
            for k, model in candidates.items()}


def test():
    valid = prepare(EVENTS, USERS)
    assert evaluate(valid)["baseline"] == [0.5]*3
    assert valid.equals(prepare(EVENTS.iloc[::-1], USERS))
    for bad in (pd.concat([USERS, USERS.iloc[:1]]), USERS.iloc[1:]):
        try:
            prepare(EVENTS, bad)
        except ValueError:
            continue
        raise AssertionError("invalid join")
    print("Feature checks passed")


if __name__ == "__main__":
    if "--test" in sys.argv:
        test()
    else:
        print(evaluate(prepare(EVENTS, USERS)))
