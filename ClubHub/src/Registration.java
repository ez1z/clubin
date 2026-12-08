/**
 * A member's registration for an event.
 * Stored in registrations.txt as memberId|eventId.
 */
public class Registration implements FileRecord {
    private String memberId;
    private String eventId;

    public Registration(String memberId, String eventId) {
        this.memberId = memberId;
        this.eventId = eventId;
    }

    public String getMemberId() {
        return memberId;
    }

    public String getEventId() {
        return eventId;
    }

    @Override
    public String toFileString() {
        return memberId + "|" + eventId;
    }

    /** Rebuilds a registration from one line of registrations.txt. */
    public static Registration fromFileString(String line) {
        String[] parts = line.split("\\|");
        if (parts.length < 2) {
            return null;
        }
        return new Registration(parts[0], parts[1]);
    }
}
