"""Compare daily capacity forecasts using only past data. Python 3.11+, no dependencies."""
import sys
from statistics import mean

DAILY = [10, 13, 14, 11, 12, 4, 2]
DEMAND = [DAILY[t % 7] + t // 14 + (9 if t == 39 else 0) for t in range(56)]


def forecast(history, lag, delay):
    # The last complete observation is delay days behind the previous day.
    if lag <= delay or lag > len(history):
        raise ValueError("observation unavailable")
    return history[-lag]


def backtest(series, start, stop, lag, delay=0):
    if not 0 < start < stop <= len(series) or delay < 0:
        raise ValueError("invalid evaluation window")
    rows = []
    for day in range(start, stop):
        estimate = forecast(series[:day], lag, delay)
        actual = series[day]
        rows.append((day, estimate, actual - estimate))
    return rows


def report(rows):
    return {
        "mae": round(mean(abs(e) for _, _, e in rows), 3),
        "bias": round(mean(e for _, _, e in rows), 3),
        "largest_error_day": max(rows, key=lambda row: abs(row[2]))[0],
    }


def test():
    a = backtest(DEMAND, 21, 49, 1)
    b = backtest(DEMAND, 21, 49, 7)
    assert [r[0] for r in a] == [r[0] for r in b]
    assert report(b)["mae"] < report(a)["mae"]
    changed = DEMAND.copy()
    changed[30] += 1000
    before = backtest(DEMAND, 21, 31, 7)
    after = backtest(changed, 21, 31, 7)
    assert before[-1][1] == after[-1][1] and before[-1][2] != after[-1][2]
    try:
        backtest(DEMAND, 21, 49, 1, delay=2)
    except ValueError:
        pass
    else:
        raise AssertionError("future data used")
    print("Forecast checks passed")


if __name__ == "__main__":
    if "--test" in sys.argv:
        test()
    else:
        scores = {lag: report(backtest(DEMAND, 21, 49, lag)) for lag in (1, 7)}
        winner = min(scores, key=lambda lag: scores[lag]["mae"])
        print("validation", scores)
        print("held-out week, lag", winner, report(backtest(DEMAND, 49, 56, winner)))
