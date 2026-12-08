/**
 * A check-in record: proof that a member attended an event.
 * Stored in attendance.txt as memberId|eventId|date.
 */
public class Attendance implements FileRecord {
    private String memberId;
    private String eventId;
    private String date; // yyyy-mm-dd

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

    /** Rebuilds an attendance record from one line of attendance.txt. */
    public static Attendance fromFileString(String line) {
        String[] parts = line.split("\\|");
        if (parts.length < 3) {
            return null;
        }
        return new Attendance(parts[0], parts[1], parts[2]);
    }
}
