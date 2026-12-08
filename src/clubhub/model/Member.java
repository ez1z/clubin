package clubhub.model;

/**
 * A student member profile storing contact details, accumulated loyalty
 * points, tier status (Bronze / Silver / Gold), and membership expiry date.
 * Stored in members.txt as: memberId|name|email|points|expiry
 */
public class Member implements FileRecord {
    public static final int SILVER_THRESHOLD = 50;
    public static final int GOLD_THRESHOLD = 150;

    private final String id;
    private String name;
    private String email;
    private int points;
    private String expiry; // ISO yyyy-mm-dd

    /**
     * Constructs a Member profile.
     *
     * @param id     unique member ID (e.g. "M001")
     * @param name   full student name
     * @param email  campus email address
     * @param points accumulated loyalty points
     * @param expiry membership expiry date (yyyy-mm-dd)
     */
    public Member(String id, String name, String email, int points, String expiry) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.points = points;
        this.expiry = expiry;
    }

    /** Returns true when the membership expiry date is strictly before today. */
    public boolean isExpired(String today) {
        return expiry.compareTo(today) < 0;
    }

    /** Computes the loyalty tier based on accumulated points. */
    public String getTier() {
        if (points >= GOLD_THRESHOLD) {
            return "Gold";
        }
        if (points >= SILVER_THRESHOLD) {
            return "Silver";
        }
        return "Bronze";
    }

    /** Returns points needed to reach the next tier, or 0 if already Gold. */
    public int getPointsToNextTier() {
        if (points >= GOLD_THRESHOLD) {
            return 0;
        }
        if (points >= SILVER_THRESHOLD) {
            return GOLD_THRESHOLD - points;
        }
        return SILVER_THRESHOLD - points;
    }

    /** Adds loyalty points awarded from event attendance check-in. */
    public void addPoints(int amount) {
        if (amount > 0) {
            points += amount;
        }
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

    /**
     * Reconstructs a Member from one line of members.txt.
     *
     * @param line pipe-delimited record line
     * @return parsed Member, or null if malformed
     */
    public static Member fromFileString(String line) {
        String[] parts = line.split("\\|");
        if (parts.length < 5) {
            return null;
        }
        try {
            return new Member(
                    parts[0].trim(),
                    parts[1].trim(),
                    parts[2].trim(),
                    Integer.parseInt(parts[3].trim()),
                    parts[4].trim()
            );
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
