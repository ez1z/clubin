package clubhub.exception;

/**
 * Thrown when an operation violates a ClubHub business rule, such as joining a
 * full club, checking in an expired or unregistered member, setting capacity
 * below current enrolment, or creating a duplicate record.
 */
public class BusinessRuleException extends Exception {
    private static final long serialVersionUID = 1L;

    /**
     * Creates a business rule exception with a clear user-facing message.
     *
     * @param message explanation of the violated rule
     */
    public BusinessRuleException(String message) {
        super(message);
    }
}
