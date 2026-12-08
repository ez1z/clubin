/**
 * An event run by a club. Stored in events.txt as
 * id|clubId|name|date|location|capacity|regCount|pointsAwarded.
 */
public class Event implements FileRecord {
    private String id;
    private String clubId;
    private String name;
    private String date;      // yyyy-mm-dd
    private String location;
    private int capacity;
    private int regCount;
    private int pointsAwarded;

    public Event(String id, String clubId, String name, String date, String location,
                 int capacity, int regCount, int pointsAwarded) {
        this.id = id;
        this.clubId = clubId;
        this.name = name;
        this.date = date;
        this.location = location;
        this.capacity = capacity;
        this.regCount = regCount;
        this.pointsAwarded = pointsAwarded;
    }

    /** True when the event date is today or later. */
    public boolean isUpcoming(String today) {
        return date.compareTo(today) >= 0;
    }

    /** True when the event cannot accept more registrations. */
    public boolean isFull() {
        return regCount >= capacity;
    }

    /** Called when a student registers. */
    public void addRegistration() {
        regCount++;
    }

    public String getId() {
        return id;
    }

    public String getClubId() {
        return clubId;
    }

    public String getName() {
        return name;
    }

    public String getDate() {
        return date;
    }

    public String getLocation() {
        return location;
    }

    public int getCapacity() {
        return capacity;
    }

    public int getRegCount() {
        return regCount;
    }

    public int getPointsAwarded() {
        return pointsAwarded;
    }

    public void setName(String name) {
        this.name = name;
    }

    public void setDate(String date) {
        this.date = date;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public void setCapacity(int capacity) {
        this.capacity = capacity;
    }

    public void setPoints(int pointsAwarded) {
        this.pointsAwarded = pointsAwarded;
    }

    @Override
    public String toFileString() {
        return id + "|" + clubId + "|" + name + "|" + date + "|" + location
                + "|" + capacity + "|" + regCount + "|" + pointsAwarded;
    }

    /** Rebuilds an event from one line of events.txt, or null when the line is malformed. */
    public static Event fromFileString(String line) {
        String[] parts = line.split("\\|");
        if (parts.length < 8) {
            return null;
        }
        try {
            return new Event(parts[0], parts[1], parts[2], parts[3], parts[4],
                    Integer.parseInt(parts[5]), Integer.parseInt(parts[6]), Integer.parseInt(parts[7]));
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
