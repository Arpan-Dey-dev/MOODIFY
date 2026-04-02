def translate_text(text: str, dest_language='en'):
    """
    Translates the message to the target language.
    If the text is already in the target language, returns original.
    """
    try:
        from googletrans import Translator
        translator = Translator()
        detection = translator.detect(text)
        
        # If it's already the destination language, don't translate
        if hasattr(detection, 'lang') and detection.lang == dest_language:
            return text
            
        result = translator.translate(text, dest=dest_language)
        return result.text
    except Exception as e:
        print(f"Error in translation: {e}")
        return text
