package clubhub.model;

import clubhub.storage.DataStore;
import clubhub.storage.FileManager;
import clubhub.ui.StudentMenu;
import java.util.Scanner;

/**
 * Student user subclass. Delegates console interaction to {@link StudentMenu}
 * so students can browse clubs, register for events, view their member pass,
 * and consult the AI Club Advisor.
 */
public class Student extends User {

    /**
     * Creates a student login account linked to a member profile.
     *
     * @param username login username
     * @param pin      login PIN
     * @param memberId linked Member ID (e.g. "M001")
     */
    public Student(String username, String pin, String memberId) {
        super(username, pin, memberId);
    }

    @Override
    public void showMenu(Scanner in, DataStore store, FileManager files) {
        new StudentMenu(this, store, files).run(in);
    }

    @Override
    public String getRole() {
        return "student";
    }

    @Override
    public String getAccessSummary() {
        return "Browse & join clubs, RSVP for events, view member pass, consult AI advisor";
    }
}
