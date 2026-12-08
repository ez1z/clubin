package clubhub.model;

/**
 * Shared persistence contract implemented by every domain model stored in a
 * pipe-delimited ('|') text file inside the data/ directory.
 */
public interface FileRecord {

    /**
     * Serialises this record into one single pipe-delimited line.
     *
     * @return formatted text line suitable for saving to a .txt file
     */
    String toFileString();
}
