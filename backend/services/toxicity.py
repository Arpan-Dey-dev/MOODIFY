detoxify_model = None

def get_detoxify_model():
    global detoxify_model
    if detoxify_model is None:
        from detoxify import Detoxify
        try:
            detoxify_model = Detoxify('original')
        except Exception as e:
            print(f"Error loading toxicity model: {e}")
            detoxify_model = None
    return detoxify_model

def get_toxicity(text: str):
    """
    Evaluates the toxicity score of a message.
    Returns the maximum toxicity sub-score and a boolean indicating if it crosses the threshold.
    """
    try:
        model = get_detoxify_model()
        if not model:
            return 0.0, False
            
        results = model.predict(text)
        
        # Results contain toxicity, severe_toxicity, obscene, threat, insult, identity_attack
        # Find the max score among all sub-categories
        max_score = max(results.values())
        
        # Threshold for blocking
        is_toxic = max_score > 0.8  # Adjustable threshold
        
        return max_score, is_toxic
    except Exception as e:
        print(f"Error in toxicity check: {e}")
        return 0.0, False
