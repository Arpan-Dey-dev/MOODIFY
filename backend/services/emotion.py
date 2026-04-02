# Lazy loading transformers to avoid slow startup times
emotion_analyzer = None

def get_emotion_analyzer():
    global emotion_analyzer
    if emotion_analyzer is None:
        from transformers import pipeline
        # Use a lightweight conversational emotion classification model
        # The 'joeddav/distilbert-base-uncased-go-emotions-student' is a distilbert trained on go_emotions
        import sys
        try:
            emotion_analyzer = pipeline(
                "text-classification", 
                model="j-hartmann/emotion-english-distilroberta-base", 
                top_k=1
            )
        except Exception as e:
            print(f"Error loading emotion model: {e}")
            emotion_analyzer = None
    return emotion_analyzer

def detect_emotion(text: str) -> str:
    """
    Detects the dominant emotion using a pre-trained HuggingFace Transformer model.
    """
    try:
        analyzer = get_emotion_analyzer()
        if not analyzer:
            return "unknown"
            
        results = analyzer(text)
        # Results format: [[{'label': 'anger', 'score': 0.9}]]
        dominant_emotion = results[0][0]['label']
        return dominant_emotion
    except Exception as e:
        print(f"Error in emotion detection: {e}")
        return "unknown"
