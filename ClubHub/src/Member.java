/**
 * A member profile with loyalty points and a membership expiry date.
 * Stored in members.txt as id|name|email|points|expiry.
 */
public class Member implements FileRecord {
    private String id;
    private String name;
    private String email;
    private int points;
    private String expiry; // yyyy-mm-dd

    public Member(String id, String name, String email, int points, String expiry) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.points = points;
        this.expiry = expiry;
    }

    /** True when the membership expiry date is before the given date. */
    public boolean isExpired(String today) {
        return expiry.compareTo(today) < 0;
    }

    /** Loyalty tier shown on the member card. */
    public String getTier() {
        if (points >= 150) {
            return "Gold";
        }
        if (points >= 50) {
            return "Silver";
        }
        return "Bronze";
    }

    /** Adds points, e.g. after event attendance check-in (Plan 2). */
    public void addPoints(int amount) {
        points += amount;
    }

    public String getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getEmail() {
        return email;
    }

    public int getPoints() {
        return points;
    }

    public String getExpiry() {
        return expiry;
    }

    public void setName(String name) {
        this.name = name;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public void setPoints(int points) {
        this.points = points;
    }

    public void setExpiry(String expiry) {
        this.expiry = expiry;
    }

    @Override
    public String toFileString() {
        return id + "|" + name + "|" + email + "|" + points + "|" + expiry;
    }

    /** Rebuilds a member from one line of members.txt, or null when the line is malformed. */
    public static Member fromFileString(String line) {
        String[] parts = line.split("\\|");
        if (parts.length < 5) {
            return null;
        }
        try {
            return new Member(parts[0], parts[1], parts[2], Integer.parseInt(parts[3]), parts[4]);
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
