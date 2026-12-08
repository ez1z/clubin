/**
 * Thrown when the AI service cannot be reached or does not answer:
 * missing API key, no internet connection, an HTTP error, or an
 * unreadable reply. Callers catch it and show a fallback message so
 * the rest of the program keeps working.
 */
public class AIServiceException extends Exception {

    public AIServiceException(String message) {
        super(message);
    }
}
