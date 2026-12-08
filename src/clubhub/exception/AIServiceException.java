package clubhub.exception;

/**
 * Thrown when the AI service cannot be reached or fails to return a usable reply
 * (missing config.txt, missing API key, network outage, HTTP error, or malformed JSON).
 * Callers catch this exception, display a clear fallback message, and keep the
 * application running normally.
 */
public class AIServiceException extends Exception {
    private static final long serialVersionUID = 1L;

    /**
     * Creates an AI service exception with a human-readable explanation.
     *
     * @param message reason the AI request failed
     */
    public AIServiceException(String message) {
        super(message);
    }
}
