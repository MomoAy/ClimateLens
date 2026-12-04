def precision_at(ranked, relevant, k):
    return sum(title in relevant for title in ranked[:k]) / k


def average_precision_at(ranked, relevant, k):
    """AP@k, normalized by min(|relevant|, k)."""
    hits = 0
    total = 0.0
    for rank, title in enumerate(ranked[:k], start=1):
        if title in relevant:
            hits += 1
            total += hits / rank
    return total / min(len(relevant), k) if relevant else 0.0
