package clubhub.model;

/**
 * Junction record representing a member's RSVP for an upcoming event.
 * Stored in registrations.txt as: memberId|eventId
 */
public class Registration implements FileRecord {
    private final String memberId;
    private final String eventId;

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

    /** Reconstructs a Registration from one line of registrations.txt. */
    public static Registration fromFileString(String line) {
        String[] parts = line.split("\\|");
        if (parts.length < 2) {
            return null;
        }
        String mId = parts[0].trim();
        String eId = parts[1].trim();
        if (mId.isEmpty() || eId.isEmpty()) {
            return null;
        }
        return new Registration(mId, eId);
    }
}
