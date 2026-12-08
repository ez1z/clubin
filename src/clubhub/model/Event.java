package clubhub.model;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;

/**
 * A scheduled campus event hosted by a club.
 * Stored in events.txt as:
 *   eventId|clubId|name|date|location|capacity|regCount|pointsAwarded
 */
public class Event implements FileRecord {
    private final String id;
    private final String clubId;
    private String name;
    private String date; // ISO yyyy-mm-dd
    private String location;
    private int capacity;
    private int regCount;
    private int pointsAwarded;

    /**
     * Constructs an Event record.
     *
     * @param id            unique event ID (e.g. "E01")
     * @param clubId        hosting club ID
     * @param name          event title
     * @param date          event date in yyyy-mm-dd format
     * @param location      campus venue
     * @param capacity      maximum registrations allowed
     * @param regCount      current number of registered students
     * @param pointsAwarded loyalty points awarded upon verified check-in
     */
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

    /** Returns true when the event takes place today or on a future date. */
    public boolean isUpcoming(String today) {
        return date.compareTo(today) >= 0;
    }

    /** Returns true when registrations have reached capacity. */
    public boolean isFull() {
        return regCount >= capacity;
    }

    /** Increments registration counter when a student RSVPs. */
    public void addRegistration() {
        regCount++;
    }

    /** Decrements registration counter when a registration is removed. */
    public void removeRegistration() {
        if (regCount > 0) {
            regCount--;
        }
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

    /** Resets registration count when reconciling persisted records. */
    public void setRegCount(int regCount) {
        this.regCount = regCount < 0 ? 0 : regCount;
    }

    public void setCapacity(int capacity) {
        this.capacity = capacity;
    }

    public void setPointsAwarded(int pointsAwarded) {
        this.pointsAwarded = pointsAwarded;
    }

    @Override
    public String toFileString() {
        return id + "|" + clubId + "|" + name + "|" + date + "|" + location
                + "|" + capacity + "|" + regCount + "|" + pointsAwarded;
    }

    /**
     * Reconstructs an Event from one line of events.txt.
     *
     * @param line pipe-delimited record line
     * @return parsed Event, or null if malformed
     */
    public static Event fromFileString(String line) {
        String[] parts = line.split("\\|");
        if (parts.length < 8) {
            return null;
        }
        try {
            String id = parts[0].trim();
            String clubId = parts[1].trim();
            String name = parts[2].trim();
            String date = parts[3].trim();
            String location = parts[4].trim();
            int cap = Integer.parseInt(parts[5].trim());
            int reg = Integer.parseInt(parts[6].trim());
            int pts = Integer.parseInt(parts[7].trim());
            if (id.isEmpty() || clubId.isEmpty() || name.isEmpty() || location.isEmpty()
                    || cap < 1 || reg < 0 || pts < 0) {
                return null;
            }
            LocalDate.parse(date);
            return new Event(id, clubId, name, date, location, cap, reg, pts);
        } catch (NumberFormatException | DateTimeParseException e) {
            return null;
        }
    }
}
