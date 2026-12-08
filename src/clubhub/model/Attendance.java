package clubhub.model;

/**
 * Verified attendance record proving a member checked in to an event.
 * Stored in attendance.txt as: memberId|eventId|date
 */
public class Attendance implements FileRecord {
    private final String memberId;
    private final String eventId;
    private final String date; // ISO yyyy-mm-dd

    public Attendance(String memberId, String eventId, String date) {
        this.memberId = memberId;
        this.eventId = eventId;
        this.date = date;
    }

    public String getMemberId() {
        return memberId;
    }

    public String getEventId() {
        return eventId;
    }

    public String getDate() {
        return date;
    }

    @Override
    public String toFileString() {
        return memberId + "|" + eventId + "|" + date;
    }

    /** Reconstructs an Attendance record from one line of attendance.txt. */
    public static Attendance fromFileString(String line) {
        String[] parts = line.split("\\|");
        if (parts.length < 3) {
            return null;
        }
        return new Attendance(parts[0].trim(), parts[1].trim(), parts[2].trim());
    }
}
