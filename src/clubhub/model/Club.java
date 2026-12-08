package clubhub.model;

/**
 * A campus club or student society managed in ClubHub.
 * Stored in clubs.txt as:
 *   clubId|name|category|description|memberCount|capacity
 *
 * Also supports loading legacy 4-field lines (clubId|name|memberCount|capacity)
 * for smooth migration from earlier data files.
 */
public class Club implements FileRecord {
    private final String id;
    private String name;
    private String category;
    private String description;
    private int memberCount;
    private int capacity;

    /**
     * Constructs a Club record.
     *
     * @param id          unique club code (e.g. "01")
     * @param name        display name of the club
     * @param category    domain category (e.g. "Technology", "Strategy", "Arts")
     * @param description short one-line summary of the club's mission
     * @param memberCount current enrolled member count
     * @param capacity    maximum allowed members
     */
    public Club(String id, String name, String category, String description,
                int memberCount, int capacity) {
        this.id = id;
        this.name = name;
        this.category = category;
        this.description = description;
        this.memberCount = memberCount;
        this.capacity = capacity;
    }

    /** Returns true when no open slots remain. */
    public boolean isFull() {
        return memberCount >= capacity;
    }

    /** Returns how many places are still open (never negative). */
    public int getAvailableSlots() {
        int remaining = capacity - memberCount;
        return remaining > 0 ? remaining : 0;
    }

    /** Increments enrolled member count when a student joins. */
    public void addMember() {
        memberCount++;
    }

    /** Decrements enrolled member count when a membership is removed. */
    public void removeMember() {
        if (memberCount > 0) {
            memberCount--;
        }
    }

    public String getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getCategory() {
        return category;
    }

    public String getDescription() {
        return description;
    }

    public int getMemberCount() {
        return memberCount;
    }

    public int getCapacity() {
        return capacity;
    }

    public void setName(String name) {
        this.name = name;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public void setCapacity(int capacity) {
        this.capacity = capacity;
    }

    @Override
    public String toFileString() {
        return id + "|" + name + "|" + category + "|" + description
                + "|" + memberCount + "|" + capacity;
    }

    /**
     * Reconstructs a Club from a line of clubs.txt.
     *
     * @param line pipe-delimited line
     * @return parsed Club, or null if malformed
     */
    public static Club fromFileString(String line) {
        String[] parts = line.split("\\|");
        try {
            if (parts.length >= 6) {
                return new Club(
                        parts[0].trim(),
                        parts[1].trim(),
                        parts[2].trim(),
                        parts[3].trim(),
                        Integer.parseInt(parts[4].trim()),
                        Integer.parseInt(parts[5].trim())
                );
            }
            if (parts.length >= 4) {
                return new Club(
                        parts[0].trim(),
                        parts[1].trim(),
                        "General",
                        "Campus student organisation",
                        Integer.parseInt(parts[2].trim()),
                        Integer.parseInt(parts[3].trim())
                );
            }
        } catch (NumberFormatException e) {
            return null;
        }
        return null;
    }
}
