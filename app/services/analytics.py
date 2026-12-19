import math
import pandas as pd


def analyze_document(chunks, total_pages):

    df = pd.DataFrame(chunks)

    page_stats = (
        df.groupby("page_number")["word_count"]
        .sum()
        .reindex(range(1, total_pages + 1), fill_value=0)
        .reset_index()
    )

    total_words = int(page_stats["word_count"].sum())

    return {
        "total_pages": total_pages,
        "total_words": total_words,
        "reading_time_minutes": math.ceil(total_words / 200),
        "page_distribution": page_stats.to_dict(
            orient="records"
        )
    }