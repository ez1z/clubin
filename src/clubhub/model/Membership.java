package clubhub.model;

/**
 * Junction record linking a Member to a Club they have joined.
 * Stored in memberships.txt as: memberId|clubId
 */
public class Membership implements FileRecord {
    private final String memberId;
    private final String clubId;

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

    /** Reconstructs a Membership from one line of memberships.txt. */
    public static Membership fromFileString(String line) {
        String[] parts = line.split("\\|");
        if (parts.length < 2) {
            return null;
        }
        String mId = parts[0].trim();
        String cId = parts[1].trim();
        if (mId.isEmpty() || cId.isEmpty()) {
            return null;
        }
        return new Membership(mId, cId);
    }
}
