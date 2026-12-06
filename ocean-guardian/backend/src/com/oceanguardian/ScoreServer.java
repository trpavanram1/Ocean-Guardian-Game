package com.oceanguardian;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Ocean Guardian - score server (Java, JDK only, no external libraries).
 *
 * Endpoints
 *   GET  /api/highscore    -> {"high_score": 907}
 *   GET  /api/leaderboard  -> [{"name":"Pallavi","score":420,"character":"turtle"}, ...]
 *   POST /api/scores       -> body {"name":"Pallavi","score":420,"character":"turtle"}
 *   GET  /api/health       -> {"status":"ok"}
 *
 * Storage (same high-score format as the Pygame version):
 *   data/highscore.json    {"high_score": 907}
 *   data/leaderboard.csv   name,score,character
 */
public class ScoreServer {

    record Entry(String name, int score, String character) {
        String toJson() {
            return "{\"name\":\"" + escape(name) + "\",\"score\":" + score
                    + ",\"character\":\"" + escape(character) + "\"}";
        }
    }

    private static final Path DATA_DIR = Paths.get("data");
    private static final Path HIGH_FILE = DATA_DIR.resolve("highscore.json");
    private static final Path BOARD_FILE = DATA_DIR.resolve("leaderboard.csv");
    private static final int TOP_N = 10;
    private static final List<String> CHARACTERS =
            List.of("turtle", "shark", "reef_shark", "clownfish", "diver");

    private static final Pattern NAME = Pattern.compile("\"name\"\\s*:\\s*\"((?:[^\"\\\\]|\\\\.)*)\"");
    private static final Pattern SCORE = Pattern.compile("\"score\"\\s*:\\s*(-?\\d{1,9})");
    private static final Pattern CHAR = Pattern.compile("\"character\"\\s*:\\s*\"([a-z_]{1,20})\"");
    private static final Pattern HIGH = Pattern.compile("\"high_score\"\\s*:\\s*(\\d{1,9})");

    private static final List<Entry> leaderboard = new ArrayList<>();
    private static int highScore = 0;

    public static void main(String[] args) throws IOException {
        int port = args.length > 0 ? Integer.parseInt(args[0]) : 8080;
        Files.createDirectories(DATA_DIR);
        load();

        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);
        server.createContext("/api/highscore", ex -> handle(ex, "GET", () -> highScoreJson()));
        server.createContext("/api/leaderboard", ex -> handle(ex, "GET", ScoreServer::leaderboardJson));
        server.createContext("/api/health", ex -> handle(ex, "GET", () -> "{\"status\":\"ok\"}"));
        server.createContext("/api/scores", ScoreServer::handleSubmit);
        server.start();

        System.out.println("Ocean Guardian score server running on http://localhost:" + port);
        System.out.println("High score: " + highScore + " | Leaderboard entries: " + leaderboard.size());
    }

    interface Body { String get() throws IOException; }

    private static void handle(HttpExchange ex, String method, Body body) throws IOException {
        if ("OPTIONS".equals(ex.getRequestMethod())) { send(ex, 204, ""); return; }
        if (!method.equals(ex.getRequestMethod())) { send(ex, 405, "{\"error\":\"method not allowed\"}"); return; }
        send(ex, 200, body.get());
    }

    private static void handleSubmit(HttpExchange ex) throws IOException {
        if ("OPTIONS".equals(ex.getRequestMethod())) { send(ex, 204, ""); return; }
        if (!"POST".equals(ex.getRequestMethod())) { send(ex, 405, "{\"error\":\"method not allowed\"}"); return; }

        String body;
        try (InputStream in = ex.getRequestBody()) {
            body = new String(in.readNBytes(4096), StandardCharsets.UTF_8);
        }
        Matcher s = SCORE.matcher(body);
        if (!s.find()) { send(ex, 400, "{\"error\":\"score is required\"}"); return; }
        int score = Integer.parseInt(s.group(1));
        if (score < 0 || score > 1_000_000) { send(ex, 400, "{\"error\":\"score out of range\"}"); return; }

        Matcher n = NAME.matcher(body);
        Matcher c = CHAR.matcher(body);
        String name = n.find() ? cleanName(n.group(1)) : "Player";
        String character = c.find() && CHARACTERS.contains(c.group(1)) ? c.group(1) : "turtle";

        boolean newHigh = record(new Entry(name, score, character));
        send(ex, 201, "{\"high_score\":" + highScore + ",\"new_high\":" + newHigh + "}");
    }

    private static synchronized boolean record(Entry e) throws IOException {
        leaderboard.add(e);
        leaderboard.sort(Comparator.comparingInt(Entry::score).reversed());
        while (leaderboard.size() > 100) leaderboard.remove(leaderboard.size() - 1);
        Files.write(BOARD_FILE, leaderboard.stream()
                .map(x -> x.name() + "," + x.score() + "," + x.character()).toList(), StandardCharsets.UTF_8);

        boolean newHigh = e.score() > highScore;
        if (newHigh) {
            highScore = e.score();
            Files.writeString(HIGH_FILE, highScoreJson2(), StandardCharsets.UTF_8);
        }
        return newHigh;
    }

    private static synchronized String highScoreJson() { return "{\"high_score\":" + highScore + "}"; }

    /** Pretty format matching json.dump(..., indent=2) in the Pygame version. */
    private static String highScoreJson2() { return "{\n  \"high_score\": " + highScore + "\n}"; }

    private static synchronized String leaderboardJson() {
        return leaderboard.stream().limit(TOP_N).map(Entry::toJson).collect(Collectors.joining(",", "[", "]"));
    }

    private static synchronized void load() throws IOException {
        if (Files.exists(HIGH_FILE)) {
            Matcher m = HIGH.matcher(Files.readString(HIGH_FILE, StandardCharsets.UTF_8));
            if (m.find()) highScore = Integer.parseInt(m.group(1));
        }
        if (Files.exists(BOARD_FILE)) {
            for (String line : Files.readAllLines(BOARD_FILE, StandardCharsets.UTF_8)) {
                String[] p = line.split(",");
                if (p.length < 2) continue;
                try {
                    leaderboard.add(new Entry(p[0], Integer.parseInt(p[1].trim()), p.length > 2 ? p[2].trim() : "turtle"));
                } catch (NumberFormatException ignored) { }
            }
            leaderboard.sort(Comparator.comparingInt(Entry::score).reversed());
        }
    }

    /** Short names, letters/digits/space/_.- only, so they are safe in CSV and JSON. */
    private static String cleanName(String raw) {
        String n = raw.replaceAll("\\\\.", "").replaceAll("[^\\p{L}\\p{N} _.-]", "").trim();
        if (n.isEmpty()) n = "Player";
        return n.length() > 18 ? n.substring(0, 18) : n;
    }

    private static String escape(String s) { return s.replace("\\", "\\\\").replace("\"", "\\\""); }

    private static void send(HttpExchange ex, int status, String json) throws IOException {
        ex.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        ex.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        ex.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        ex.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type");
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        ex.sendResponseHeaders(status, status == 204 ? -1 : bytes.length);
        if (status != 204) try (OutputStream os = ex.getResponseBody()) { os.write(bytes); }
        ex.close();
    }
}
