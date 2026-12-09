package storage;

import model.Attendance;
import model.Club;
import model.Event;
import model.FileRecord;
import model.Member;
import model.Membership;
import model.Registration;
import model.User;
import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.time.LocalDate;

/**
 * Handles all text-file persistence for ClubHub inside {@code data/} and
 * report generation inside {@code reports/}. Uses UTF-8 encoding and plain
 * arrays (two-pass line reading, zero Java collections).
 *
 * Data file formats (pipe-delimited, one record per line):
 *   data/users.txt         username|pinHash|role|memberId
 *   data/clubs.txt         clubId|name|category|description|memberCount|capacity
 *   data/members.txt       memberId|name|email|points|expiry
 *   data/events.txt        eventId|clubId|name|date|location|capacity|regCount|points
 *   data/memberships.txt   memberId|clubId
 *   data/registrations.txt memberId|eventId
 *   data/attendance.txt    memberId|eventId|date
 *   data/ai_log.txt        date | user=<u > | feature=<f> | prompt=<p> | reply=<r>
 */
public class FileManager {
    private final String dataDir;
    private final String reportsDir;

    public FileManager() {
        this("data", "reports");
    }

    public FileManager(String dataDir, String reportsDir) {
        this.dataDir = dataDir;
        this.reportsDir = reportsDir;
    }

    /** Reads non-blank lines from a UTF-8 file into a plain String array. */
    private String[] readLines(String path) throws IOException {
        File file = new File(path);
        if (!file.exists()) {
            return new String[0];
        }
        int count = 0;
        BufferedReader counter = new BufferedReader(
                new InputStreamReader(new FileInputStream(file), "UTF-8"));
        try {
            String line = counter.readLine();
            while (line != null) {
                if (!line.trim().isEmpty()) {
                    count++;
                }
                line = counter.readLine();
            }
        } finally {
            counter.close();
        }

        String[] lines = new String[count];
        int pos = 0;
        BufferedReader reader = new BufferedReader(
                new InputStreamReader(new FileInputStream(file), "UTF-8"));
        try {
            String line = reader.readLine();
            while (line != null) {
                if (!line.trim().isEmpty()) {
                    lines[pos] = line;
                    pos++;
                }
                line = reader.readLine();
            }
        } finally {
            reader.close();
        }
        return lines;
    }

    /** Writes an array of FileRecord items to a UTF-8 text file. */
    private void writeRecords(String path, FileRecord[] records) throws IOException {
        new File(dataDir).mkdirs();
        BufferedWriter writer = new BufferedWriter(
                new OutputStreamWriter(new FileOutputStream(path), "UTF-8"));
        try {
            for (int i = 0; i < records.length; i++) {
                writer.write(records[i].toFileString());
                writer.newLine();
            }
        } finally {
            writer.close();
        }
    }

    /**
     * Loads all data files into the store. When users.txt does not exist or is
     * empty (first run), seeds starter records and persists them immediately.
     */
    public void load(DataStore store) throws IOException {
        String[] userLines = readLines(dataDir + "/users.txt");
        if (userLines.length == 0) {
            store.seed();
            save(store);
            System.out.println("[Info] First run detected: seeded demo data in " + dataDir + "/");
            return;
        }
        boolean migrated = false;
        for (int i = 0; i < userLines.length; i++) {
            User u = User.fromFileString(userLines[i]);
            if (u != null) {
                if (u.wasMigratedFromPlaintext()) {
                    migrated = true;
                }
                store.addUser(u);
            }
        }
        String[] clubLines = readLines(dataDir + "/clubs.txt");
        for (int i = 0; i < clubLines.length; i++) {
            Club c = Club.fromFileString(clubLines[i]);
            if (c != null) {
                store.addClub(c);
            }
        }
        String[] memberLines = readLines(dataDir + "/members.txt");
        for (int i = 0; i < memberLines.length; i++) {
            Member m = Member.fromFileString(memberLines[i]);
            if (m != null) {
                store.addMember(m);
            }
        }
        String[] eventLines = readLines(dataDir + "/events.txt");
        for (int i = 0; i < eventLines.length; i++) {
            Event e = Event.fromFileString(eventLines[i]);
            if (e != null) {
                store.addEvent(e);
            }
        }
        String[] membershipLines = readLines(dataDir + "/memberships.txt");
        for (int i = 0; i < membershipLines.length; i++) {
            Membership m = Membership.fromFileString(membershipLines[i]);
            if (m != null) {
                store.addMembership(m);
            }
        }
        String[] registrationLines = readLines(dataDir + "/registrations.txt");
        for (int i = 0; i < registrationLines.length; i++) {
            Registration r = Registration.fromFileString(registrationLines[i]);
            if (r != null) {
                store.addRegistration(r);
            }
        }
        String[] attendanceLines = readLines(dataDir + "/attendance.txt");
        for (int i = 0; i < attendanceLines.length; i++) {
            Attendance a = Attendance.fromFileString(attendanceLines[i]);
            if (a != null) {
                store.addAttendance(a);
            }
        }
        if (store.getMemberCount() == 0 && store.getClubCount() == 0) {
            System.out.println("[Warning] Companion data files (members.txt / clubs.txt) were empty or missing.");
        }
        store.reconcileCounts();
        if (migrated) {
            save(store);
            System.out.println("[Info] Upgraded legacy plaintext PINs to salted SHA-256 hashes.");
        }
    }

    /** Persists every array in DataStore back to its respective .txt file. */
    public void save(DataStore store) throws IOException {
        writeRecords(dataDir + "/users.txt", store.getAllUsers());
        writeRecords(dataDir + "/clubs.txt", store.getAllClubs());
        writeRecords(dataDir + "/members.txt", store.getAllMembers());
        writeRecords(dataDir + "/events.txt", store.getAllEvents());
        writeRecords(dataDir + "/memberships.txt", store.getAllMemberships());
        writeRecords(dataDir + "/registrations.txt", store.getAllRegistrations());
        writeRecords(dataDir + "/attendance.txt", store.getAllAttendance());
    }

    /** Saves all data and prints a non-fatal warning on I/O failure. */
    public void saveQuietly(DataStore store) {
        try {
            save(store);
        } catch (IOException e) {
            System.out.println("[Warning] Could not save data files: " + e.getMessage());
        }
    }

    /** Writes a formatted report to reports/<filename> and returns its path. */
    public String writeReport(String filename, String content) throws IOException {
        new File(reportsDir).mkdirs();
        String path = reportsDir + "/" + filename;
        BufferedWriter writer = new BufferedWriter(
                new OutputStreamWriter(new FileOutputStream(path), "UTF-8"));
        try {
            writer.write(content);
        } finally {
            writer.close();
        }
        return path;
    }

    /** Appends one AI interaction record to data/ai_log.txt. */
    public void appendAiLog(String username, String feature, String prompt, String reply)
            throws IOException {
        new File(dataDir).mkdirs();
        String entry = today()
                + " | user=" + username
                + " | feature=" + feature
                + " | prompt=" + singleLine(prompt)
                + " | reply=" + singleLine(reply);
        BufferedWriter writer = new BufferedWriter(
                new OutputStreamWriter(new FileOutputStream(dataDir + "/ai_log.txt", true), "UTF-8"));
        try {
            writer.write(entry);
            writer.newLine();
        } finally {
            writer.close();
        }
    }

    private static String singleLine(String text) {
        if (text == null) {
            return "";
        }
        return text.replace("\r", " ").replace("\n", " ").replace("|", "/").trim();
    }

    /** Returns today's date in ISO yyyy-mm-dd format. */
    public static String today() {
        return LocalDate.now().toString();
    }
}
