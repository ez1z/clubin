import java.util.Scanner;

/**
 * Safe console input helpers. Every menu number and required field in
 * the app goes through these methods, so invalid input never crashes
 * the program (a rubric requirement for error handling).
 */
public class InputReader {

    /**
     * Reads an integer, re-prompting until the input is a valid number.
     * @param in   the shared Scanner
     * @param label prompt printed before reading
     */
    public static int readInt(Scanner in, String label) {
        while (true) {
            System.out.print(label);
            String text = in.nextLine().trim();
            try {
                return Integer.parseInt(text);
            } catch (NumberFormatException e) {
                System.out.println("Please enter a whole number.");
            }
        }
    }

    /**
     * Reads a non-blank line that may not contain the '|' field
     * separator or line breaks (would corrupt the data files).
     */
    public static String readText(Scanner in, String label) {
        while (true) {
            System.out.print(label);
            String text = in.nextLine().trim();
            if (text.isEmpty()) {
                System.out.println("This field cannot be blank.");
            } else if (text.contains("|")) {
                System.out.println("The '|' character is not allowed.");
            } else {
                return text;
            }
        }
    }

    /**
     * Reads a date in yyyy-mm-dd, re-prompting until it parses.
     */
    public static String readDate(Scanner in, String label) {
        while (true) {
            System.out.print(label);
            String text = in.nextLine().trim();
            try {
                java.time.LocalDate.parse(text);
                return text;
            } catch (java.time.format.DateTimeParseException e) {
                System.out.println("Please enter a date as yyyy-mm-dd (e.g. 2027-01-31).");
            }
        }
    }
}
