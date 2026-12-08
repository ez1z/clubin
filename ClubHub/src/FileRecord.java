/**
 * Common contract for every class saved to a .txt data file.
 * Each record is stored as one line with '|' separated fields,
 * which lets FileManager save any array of records generically.
 */
public interface FileRecord {
    /** Serialises this record to one pipe-delimited line. */
    String toFileString();
}
