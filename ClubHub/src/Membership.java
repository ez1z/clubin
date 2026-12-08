/**
 * Link between a member and a club they joined.
 * Stored in memberships.txt as memberId|clubId.
 */
public class Membership implements FileRecord {
    private String memberId;
    private String clubId;

    public Membership(String memberId, String clubId) {
        this.memberId = memberId;
        this.clubId = clubId;
    }

    public String getMemberId() {
        return memberId;
    }

    public String getClubId() {
        return clubId;
    }

    @Override
    public String toFileString() {
        return memberId + "|" + clubId;
    }

    /** Rebuilds a membership from one line of memberships.txt. */
    public static Membership fromFileString(String line) {
        String[] parts = line.split("\\|");
        if (parts.length < 2) {
            return null;
        }
        return new Membership(parts[0], parts[1]);
    }
}
