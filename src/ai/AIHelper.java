package ai;

import exception.AIServiceException;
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
 * Single AI integration gateway for ClubHub.
 *
 * Every AI request in the application passes through {@link #ask(String)}.
 * Configuration is loaded from {@code config.txt} in the working directory
 * (kept out of source code and GitHub via .gitignore), with automatic fallback
 * to environment variables ({@code ILMU_API_KEY}, {@code AI_ENDPOINT},
 * {@code AI_MODEL}) for CI runners such as GitHub Actions Secrets:
 *
 *   ILMU_API_KEY=your-real-api-key
 *   AI_ENDPOINT=https://api.ilmu.ai/anthropic/v1/messages   (optional)
 *   AI_MODEL=ilmu-glm-5.3-flash                              (optional)
 *
 * HTTP transport uses {@link HttpURLConnection}, and JSON serialization and
 * parsing use plain String methods (indexOf, substring, charAt) with zero
 * external libraries, strictly matching WIX1002 / FOP Hackathon constraints.
 */
public class AIHelper {
    private static final String CONFIG_FILE = "config.txt";
    private static final String DEFAULT_ENDPOINT = "https://api.ilmu.ai/anthropic/v1/messages";
    private static final String DEFAULT_MODEL = "ilmu-glm-5.3-flash";

    private final String apiKey;
    private final String endpoint;
    private final String model;

    /**
     * Loads the API key and optional endpoint/model settings from config.txt,
     * falling back to environment variables (ILMU_API_KEY, AI_ENDPOINT, AI_MODEL)
     * when running in CI environments such as GitHub Actions.
     *
     * @throws AIServiceException when neither config.txt nor ILMU_API_KEY provides a valid key
     */
    public AIHelper() throws AIServiceException {
        File file = new File(CONFIG_FILE);
        String[] lines = new String[0];
        boolean hasConfigFile = file.exists();
        if (hasConfigFile) {
            try {
                lines = readAllLines(file);
            } catch (IOException e) {
                throw new AIServiceException("could not read config.txt: " + e.getMessage());
            }
        }

        String configKey = readConfigValue(lines, "ILMU_API_KEY");
        String envKey = readEnvValue("ILMU_API_KEY");
        String foundKey = !isPlaceholderOrEmpty(configKey) ? configKey : envKey;
        if (isPlaceholderOrEmpty(foundKey)) {
            if (!hasConfigFile) {
                throw new AIServiceException(
                        "config.txt not found (copy config.example.txt to config.txt or set ILMU_API_KEY)");
            }
            throw new AIServiceException("ILMU_API_KEY is missing or still using placeholder in config.txt");
        }

        String customEndpoint = firstNonEmpty(readConfigValue(lines, "AI_ENDPOINT"), readEnvValue("AI_ENDPOINT"));
        String customModel = firstNonEmpty(readConfigValue(lines, "AI_MODEL"), readEnvValue("AI_MODEL"));

        this.apiKey = foundKey;
        this.endpoint = (customEndpoint != null && !customEndpoint.isEmpty())
                ? customEndpoint : DEFAULT_ENDPOINT;
        this.model = (customModel != null && !customModel.isEmpty())
                ? customModel : DEFAULT_MODEL;
    }

    /**
     * Sends a prompt to the configured AI endpoint and extracts the text reply.
     *
     * @param prompt user/system prompt text
     * @return plain-text AI reply
     * @throws AIServiceException on network failure, HTTP error, or unreadable response
     */
    public String ask(String prompt) throws AIServiceException {
        String requestJson = buildRequestJson(prompt);
        String responseJson = postJson(endpoint, requestJson);
        return extractReplyText(responseJson);
    }

    /** Looks up KEY=VALUE in config lines, ignoring comments and stripping outer quotes. */
    private static String readConfigValue(String[] lines, String keyName) {
        String prefix = keyName + "=";
        for (int i = 0; i < lines.length; i++) {
            String line = lines[i].trim();
            if (line.isEmpty() || line.startsWith("#")) {
                continue;
            }
            if (line.startsWith(prefix)) {
                String value = line.substring(prefix.length()).trim();
                if (value.length() >= 2 && value.startsWith("\"") && value.endsWith("\"")) {
                    value = value.substring(1, value.length() - 1).trim();
                }
                return value;
            }
        }
        return null;
    }

    /** Reads and trims an environment variable, stripping optional surrounding quotes. */
    private static String readEnvValue(String keyName) {
        String value = System.getenv(keyName);
        if (value == null) {
            return null;
        }
        value = value.trim();
        if (value.length() >= 2 && value.startsWith("\"") && value.endsWith("\"")) {
            value = value.substring(1, value.length() - 1).trim();
        }
        return value.isEmpty() ? null : value;
    }

    /** Returns primary when non-empty, otherwise fallback. */
    private static String firstNonEmpty(String primary, String fallback) {
        if (primary != null && !primary.isEmpty()) {
            return primary;
        }
        return fallback;
    }

    /** Checks whether a key value is blank or still holds a template placeholder. */
    private static boolean isPlaceholderOrEmpty(String key) {
        if (key == null || key.isEmpty()) {
            return true;
        }
        String lower = key.toLowerCase();
        return lower.contains("paste-your-key") || lower.contains("your-api-key");
    }

    /** Two-pass line reader returning a plain String array (no collections). */
    private static String[] readAllLines(File file) throws IOException {
        int count = 0;
        BufferedReader counter = new BufferedReader(
                new InputStreamReader(new FileInputStream(file), "UTF-8"));
        try {
            while (counter.readLine() != null) {
                count++;
            }
        } finally {
            counter.close();
        }
        String[] lines = new String[count];
        BufferedReader reader = new BufferedReader(
                new InputStreamReader(new FileInputStream(file), "UTF-8"));
        try {
            for (int i = 0; i < count; i++) {
                lines[i] = reader.readLine();
            }
        } finally {
            reader.close();
        }
        return lines;
    }

    /** Builds the JSON request body manually using String concatenation. */
    private String buildRequestJson(String prompt) {
        return "{\"model\":\"" + escapeJson(model)
                + "\",\"max_tokens\":320,"
                + "\"messages\":[{\"role\":\"user\",\"content\":\""
                + escapeJson(prompt) + "\"}]}";
    }

    /** Escapes quotes, backslashes, and control characters for valid JSON. */
    private static String escapeJson(String text) {
        if (text == null) {
            return "";
        }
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
                // ignore CR
            } else if (c == '\t') {
                sb.append("\\t");
            } else if (c >= 32) {
                sb.append(c);
            }
        }
        return sb.toString();
    }

    /** Sends an HTTP POST request with HttpURLConnection and returns raw response text. */
    private String postJson(String address, String body) throws AIServiceException {
        HttpURLConnection conn = null;
        try {
            URL url = new URL(address);
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("POST");
            conn.setRequestProperty("Content-Type", "application/json");
            conn.setRequestProperty("x-api-key", apiKey);
            conn.setRequestProperty("anthropic-version", "2023-06-01");
            conn.setDoOutput(true);
            conn.setConnectTimeout(10000);
            conn.setReadTimeout(30000);

            OutputStream out = conn.getOutputStream();
            try {
                out.write(body.getBytes("UTF-8"));
            } finally {
                out.close();
            }

            int status = conn.getResponseCode();
            InputStream stream = status >= 400 ? conn.getErrorStream() : conn.getInputStream();
            if (stream == null) {
                throw new AIServiceException("AI service returned HTTP " + status + " with no body");
            }
            StringBuilder sb = new StringBuilder();
            BufferedReader reader = new BufferedReader(new InputStreamReader(stream, "UTF-8"));
            try {
                String line = reader.readLine();
                while (line != null) {
                    sb.append(line);
                    line = reader.readLine();
                }
            } finally {
                reader.close();
            }

            String response = sb.toString();
            if (status >= 400) {
                throw new AIServiceException("AI service returned HTTP " + status
                        + " - " + excerpt(response));
            }
            return response;
        } catch (UnknownHostException e) {
            throw new AIServiceException("unable to reach AI host (check internet connection)");
        } catch (IOException e) {
            throw new AIServiceException("network error: " + e.getMessage());
        } finally {
            if (conn != null) {
                conn.disconnect();
            }
        }
    }

    /**
     * Parses the reply string from JSON containing {@code "text":"..."} using
     * only indexOf, substring, and charAt (no external JSON parser).
     */
    private static String extractReplyText(String response) throws AIServiceException {
        if (response == null || response.trim().isEmpty()) {
            throw new AIServiceException("empty response from AI service");
        }
        int searchFrom = 0;
        int startQuote = -1;
        while (searchFrom < response.length()) {
            int textKey = response.indexOf("\"text\"", searchFrom);
            if (textKey < 0) {
                break;
            }
            if (textKey > 0 && response.charAt(textKey - 1) == '\\') {
                searchFrom = textKey + 6;
                continue;
            }
            int afterKey = textKey + 6;
            while (afterKey < response.length() && Character.isWhitespace(response.charAt(afterKey))) {
                afterKey++;
            }
            if (afterKey >= response.length() || response.charAt(afterKey) != ':') {
                // Matched a string value such as "type":"text" rather than the "text": key
                searchFrom = textKey + 6;
                continue;
            }
            int valueIdx = afterKey + 1;
            while (valueIdx < response.length() && Character.isWhitespace(response.charAt(valueIdx))) {
                valueIdx++;
            }
            if (valueIdx < response.length() && response.charAt(valueIdx) == '"') {
                startQuote = valueIdx;
                break;
            }
            searchFrom = afterKey + 1;
        }
        if (startQuote < 0) {
            throw new AIServiceException("no reply text found in response - " + excerpt(response));
        }

        StringBuilder sb = new StringBuilder();
        for (int i = startQuote + 1; i < response.length(); i++) {
            char c = response.charAt(i);
            if (c == '\\' && i + 1 < response.length()) {
                char next = response.charAt(i + 1);
                if (next == 'n') {
                    sb.append('\n');
                    i++;
                } else if (next == 't') {
                    sb.append('\t');
                    i++;
                } else if (next == 'r') {
                    i++;
                } else if (next == 'u' && i + 5 < response.length()) {
                    String hex = response.substring(i + 2, i + 6);
                    try {
                        sb.append((char) Integer.parseInt(hex, 16));
                        i += 5;
                    } catch (NumberFormatException ignored) {
                        sb.append(next);
                        i++;
                    }
                } else {
                    sb.append(next);
                    i++;
                }
            } else if (c == '"') {
                return sb.toString().trim();
            } else {
                sb.append(c);
            }
        }
        throw new AIServiceException("unterminated reply string in AI response");
    }

    private static String excerpt(String text) {
        if (text == null) {
            return "";
        }
        return text.length() <= 120 ? text : text.substring(0, 120) + "...";
    }
}
