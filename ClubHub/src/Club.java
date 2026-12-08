/**
 * A student club tracked by the system. Stored in clubs.txt as
 * id|name|memberCount|capacity.
 */
public class Club implements FileRecord {
    private String id;
    private String name;
    private int memberCount;
    private int capacity;

    public Club(String id, String name, int memberCount, int capacity) {
        this.id = id;
        this.name = name;
        this.memberCount = memberCount;
        this.capacity = capacity;
    }

    /** True when the club cannot accept more members. */
    public boolean isFull() {
        return memberCount >= capacity;
    }

    /** Called when a student joins the club. */
    public void addMember() {
        memberCount++;
    }

    /** Called when a membership is removed (Plan 2). */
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

    public int getMemberCount() {
        return memberCount;
    }

    public int getCapacity() {
        return capacity;
    }

    public void setName(String name) {
        this.name = name;
    }

    public void setCapacity(int capacity) {
        this.capacity = capacity;
    }

    @Override
    public String toFileString() {
        return id + "|" + name + "|" + memberCount + "|" + capacity;
    }

    /** Rebuilds a club from one line of clubs.txt, or null when the line is malformed. */
    public static Club fromFileString(String line) {
        String[] parts = line.split("\\|");
        if (parts.length < 4) {
            return null;
        }
        try {
            return new Club(parts[0], parts[1], Integer.parseInt(parts[2]), Integer.parseInt(parts[3]));
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
