import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.UnknownHostException;

/**
 * Wraps the ILMU Code AI endpoint. The API key is read from the .env
 * file next to the program (never stored in source code or GitHub):
 *
 *   ILMU_API_KEY=your-key-here
 *
 * The request and response JSON are built and parsed with plain String
 * methods (indexOf/substring) only - no external libraries, as required
 * by the assignment. When the key or internet is unavailable,
 * ask(String) throws AIServiceException; the caller catches it, shows a
 * fallback answer and the program keeps working.
 */
public class AIHelper {
    private static final String ENDPOINT = "https://api.ilmu.ai/anthropic/v1/messages";
    private static final String MODEL = "ilmu-glm-5.3-flash";

    private final String apiKey;

    public AIHelper() throws AIServiceException {
        this.apiKey = readApiKey();
    }

    /**
     * Sends one prompt to the AI service and returns the reply text.
     * @throws AIServiceException on missing key, connection failure,
     *         HTTP error or malformed response
     */
    public String ask(String prompt) throws AIServiceException {
        String body = buildRequestJson(prompt);
        String response = post(ENDPOINT, body);
        return extractReplyText(response);
    }

    /** Reads ILMU_API_KEY=... from .env (with or without quotes). */
    private static String readApiKey() throws AIServiceException {
        File file = new File(".env");
        if (!file.exists()) {
            throw new AIServiceException(".env file not found");
        }
        String[] lines;
        try {
            lines = readAllLines(file);
        } catch (IOException e) {
            throw new AIServiceException("could not read .env: " + e.getMessage());
        }
        for (int i = 0; i < lines.length; i++) {
            String line = lines[i].trim();
            if (line.startsWith("ILMU_API_KEY=")) {
                String key = line.substring("ILMU_API_KEY=".length()).trim();
                if (key.startsWith("\"") && key.endsWith("\"") && key.length() > 1) {
                    key = key.substring(1, key.length() - 1);
                }
                if (!key.isEmpty()) {
                    return key;
                }
                break;
            }
        }
        throw new AIServiceException("ILMU_API_KEY is missing or empty in .env");
    }

    /** Reads the file line by line into a plain array (two-pass, no collections). */
    private static String[] readAllLines(File file) throws IOException {
        int count = 0;
        BufferedReader counter = new BufferedReader(new InputStreamReader(
                new FileInputStream(file), "UTF-8"));
        String line = counter.readLine();
        while (line != null) {
            count++;
            line = counter.readLine();
        }
        counter.close();
        String[] lines = new String[count];
        BufferedReader reader = new BufferedReader(new InputStreamReader(
                new FileInputStream(file), "UTF-8"));
        for (int i = 0; i < count; i++) {
            lines[i] = reader.readLine();
        }
        reader.close();
        return lines;
    }

    /** Builds {"model":...,"max_tokens":...,"messages":[{"role":"user","content":"..."}]} */
    private static String buildRequestJson(String prompt) {
        return "{\"model\":\"" + MODEL + "\",\"max_tokens\":300,"
                + "\"messages\":[{\"role\":\"user\",\"content\":\""
                + escapeJson(prompt) + "\"}]}";
    }

    /** Escapes the characters that would break the JSON string literal. */
    private static String escapeJson(String text) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            if (c == '"') {
                sb.append("\\\"");
            } else if (c == '\\') {
                sb.append("\\\\");
            } else if (c == '\n') {
                sb.append("\\n");
            } else if (c == '\r') {
                // dropped
            } else if (c == '\t') {
                sb.append("\\t");
            } else {
                sb.append(c);
            }
        }
        return sb.toString();
    }

    /** POSTs the JSON body with this helper's API key and returns the response text. */
    private String post(String address, String body) throws AIServiceException {
        try {
            URL url = new URL(address);
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("POST");
            conn.setRequestProperty("Content-Type", "application/json");
            conn.setRequestProperty("x-api-key", apiKey);
            conn.setRequestProperty("anthropic-version", "2023-06-01");
            conn.setDoOutput(true);
            conn.setConnectTimeout(10000);
            conn.setReadTimeout(30000);
            OutputStream out = conn.getOutputStream();
            out.write(body.getBytes("UTF-8"));
            out.close();

            int status = conn.getResponseCode();
            InputStream stream = status >= 400 ? conn.getErrorStream() : conn.getInputStream();
            BufferedReader reader = new BufferedReader(new InputStreamReader(stream, "UTF-8"));
            StringBuilder sb = new StringBuilder();
            String line = reader.readLine();
            while (line != null) {
                sb.append(line);
                line = reader.readLine();
            }
            reader.close();
            conn.disconnect();
            String response = sb.toString();
            if (status >= 400) {
                throw new AIServiceException("AI service returned HTTP " + status
                        + " - " + firstChars(response));
            }
            return response;
        } catch (UnknownHostException e) {
            throw new AIServiceException("could not reach api.ilmu.ai"
                    + " (no internet connection?)");
        } catch (IOException e) {
            throw new AIServiceException("network error: " + e.getMessage());
        }
    }

    /** Short error excerpt so the message stays readable. */
    private static String firstChars(String text) {
        if (text == null) {
            return "";
        }
        return text.length() <= 120 ? text : text.substring(0, 120) + "...";
    }

    /**
     * Pulls the reply text out of
     * {"content":[{"type":"text","text":"..."}]} using indexOf/substring.
     */
    private static String extractReplyText(String response) throws AIServiceException {
        if (response == null || response.isEmpty()) {
            throw new AIServiceException("empty response from AI service");
        }
        int textKey = response.indexOf("\"text\"");
        if (textKey < 0) {
            throw new AIServiceException("no reply text in AI response"
                    + " - " + firstChars(response));
        }
        int colon = response.indexOf(':', textKey + 6);
        if (colon < 0) {
            throw new AIServiceException("malformed AI response");
        }
        int start = -1;
        for (int i = colon + 1; i < response.length(); i++) {
            if (!Character.isWhitespace(response.charAt(i))) {
                start = i;
                break;
            }
        }
        if (start < 0 || response.charAt(start) != '"') {
            throw new AIServiceException("malformed AI response");
        }
        StringBuilder sb = new StringBuilder();
        for (int i = start + 1; i < response.length(); i++) {
            char c = response.charAt(i);
            if (c == '\\' && i + 1 < response.length()) {
                char next = response.charAt(i + 1);
                if (next == 'n') {
                    sb.append('\n');
                } else if (next == 't') {
                    sb.append('\t');
                } else {
                    sb.append(next); // covers \" \\ and any other escape
                }
                i++;
            } else if (c == '"') {
                return sb.toString();
            } else {
                sb.append(c);
            }
        }
        throw new AIServiceException("unterminated reply text in AI response");
    }
}
