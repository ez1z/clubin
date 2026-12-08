import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.File;
import java.io.FileReader;
import java.io.FileWriter;
import java.io.IOException;
import java.time.LocalDate;

/**
 * Loads and saves all ClubHub data in the data/ folder. Every record
 * class implements FileRecord so this class can save any array of
 * records with one method. Missing or empty files are treated as
 * "no data yet" and filled with seed data on first run.
 *
 * File formats (one record per line, '|' separated):
 *   users.txt        username|pin|role|memberId
 *   clubs.txt        clubId|name|memberCount|capacity
 *   members.txt      memberId|name|email|points|expiry
 *   events.txt       eventId|clubId|name|date|location|capacity|regCount|points
 *   memberships.txt  memberId|clubId
 *   registrations.txt memberId|eventId
 *   attendance.txt   memberId|eventId|date
 */
public class FileManager {
    private String folder = "data";
    private String usersFile;
    private String clubsFile;
    private String membersFile;
    private String eventsFile;
    private String membershipsFile;
    private String registrationsFile;
    private String attendanceFile;

    public FileManager() {
        usersFile = folder + "/users.txt";
        clubsFile = folder + "/clubs.txt";
        membersFile = folder + "/members.txt";
        eventsFile = folder + "/events.txt";
        membershipsFile = folder + "/memberships.txt";
        registrationsFile = folder + "/registrations.txt";
        attendanceFile = folder + "/attendance.txt";
    }

    /**
     * Reads a text file and returns non-empty lines, or an empty array
     * when the file does not exist yet (first run).
     */
    private String[] readLines(String path) throws IOException {
        File file = new File(path);
        if (!file.exists()) {
            return new String[0];
        }
        // First pass counts lines so a plain array can be returned (no collections).
        int count = 0;
        BufferedReader counter = new BufferedReader(new FileReader(file));
        String line = counter.readLine();
        while (line != null) {
            if (!line.trim().isEmpty()) {
                count++;
            }
            line = counter.readLine();
        }
        counter.close();
        String[] lines = new String[count];
        int pos = 0;
        BufferedReader reader = new BufferedReader(new FileReader(file));
        line = reader.readLine();
        while (line != null) {
            if (!line.trim().isEmpty()) {
                lines[pos] = line;
                pos++;
            }
            line = reader.readLine();
        }
        reader.close();
        return lines;
    }

    /** Writes records to a text file, one line per record. */
    private void writeRecords(String path, FileRecord[] records) throws IOException {
        new File(folder).mkdirs();
        BufferedWriter writer = new BufferedWriter(new FileWriter(path));
        for (int i = 0; i < records.length; i++) {
            writer.write(records[i].toFileString());
            writer.newLine();
        }
        writer.close();
    }

    /**
     * Loads all files into the store. Seeds demo data when no user
     * file exists yet (first run), then persists the seed immediately.
     */
    public void load(DataStore store) throws IOException {
        String[] userLines = readLines(usersFile);
        if (userLines.length == 0) {
            store.seed();
            save(store);
            System.out.println("First run detected: demo data created in " + folder + "/");
            return;
        }
        User[] users = new User[userLines.length];
        int pos = 0;
        for (int i = 0; i < userLines.length; i++) {
            User u = User.fromFileString(userLines[i]);
            if (u != null) {
                users[pos] = u;
                pos++;
            }
        }
        for (int i = 0; i < pos; i++) {
            store.addUser(users[i]);
        }

        String[] clubLines = readLines(clubsFile);
        for (int i = 0; i < clubLines.length; i++) {
            Club c = Club.fromFileString(clubLines[i]);
            if (c != null) {
                store.addClub(c);
            }
        }

        String[] memberLines = readLines(membersFile);
        for (int i = 0; i < memberLines.length; i++) {
            Member m = Member.fromFileString(memberLines[i]);
            if (m != null) {
                store.addMember(m);
            }
        }

        String[] eventLines = readLines(eventsFile);
        for (int i = 0; i < eventLines.length; i++) {
            Event e = Event.fromFileString(eventLines[i]);
            if (e != null) {
                store.addEvent(e);
            }
        }

        String[] membershipLines = readLines(membershipsFile);
        for (int i = 0; i < membershipLines.length; i++) {
            Membership m = Membership.fromFileString(membershipLines[i]);
            if (m != null) {
                store.addMembership(m);
            }
        }

        String[] registrationLines = readLines(registrationsFile);
        for (int i = 0; i < registrationLines.length; i++) {
            Registration r = Registration.fromFileString(registrationLines[i]);
            if (r != null) {
                store.addRegistration(r);
            }
        }

        String[] attendanceLines = readLines(attendanceFile);
        for (int i = 0; i < attendanceLines.length; i++) {
            Attendance a = Attendance.fromFileString(attendanceLines[i]);
            if (a != null) {
                store.addAttendance(a);
            }
        }
    }

    /** Saves every store array back to the data files. */
    public void save(DataStore store) throws IOException {
        writeRecords(usersFile, store.getAllUsers());
        writeRecords(clubsFile, store.getAllClubs());
        writeRecords(membersFile, store.getAllMembers());
        writeRecords(eventsFile, store.getAllEvents());
        writeRecords(membershipsFile, store.getAllMemberships());
        writeRecords(registrationsFile, store.getAllRegistrations());
        writeRecords(attendanceFile, store.getAllAttendance());
    }

    /** Writes a generated report file and returns its path. */
    public String writeReport(String name, String content) throws IOException {
        new File("reports").mkdirs();
        String path = "reports/" + name;
        BufferedWriter writer = new BufferedWriter(new FileWriter(path));
        writer.write(content);
        writer.close();
        System.out.println("Report saved: " + path);
        return path;
    }

    /** Appends one line to ai_log.txt, creating the file when needed. */
    public void appendAiLog(String entry) throws IOException {
        new File(folder).mkdirs();
        BufferedWriter writer = new BufferedWriter(new FileWriter(folder + "/ai_log.txt", true));
        writer.write(entry);
        writer.newLine();
        writer.close();
    }

    /** Today's date as yyyy-mm-dd, used for expiry checks. */
    public static String today() {
        return LocalDate.now().toString();
    }
}
