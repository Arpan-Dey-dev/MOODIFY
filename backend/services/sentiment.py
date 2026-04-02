from textblob import TextBlob

def analyze_sentiment(text: str) -> str:
    """
    Analyzes the sentiment of the given text using TextBlob.
    Returns: 'Positive', 'Negative', or 'Neutral'
    """
    try:
        blob = TextBlob(text)
        polarity = blob.sentiment.polarity
        
        if polarity > 0.1:
            return 'Positive'
        elif polarity < -0.1:
            return 'Negative'
        else:
            return 'Neutral'
    except Exception as e:
        print(f"Error in sentiment analysis: {e}")
        return 'Neutral'
