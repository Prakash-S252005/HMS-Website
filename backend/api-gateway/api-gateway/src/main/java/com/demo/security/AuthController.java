package com.demo.security;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final JwtUtil jwtUtil;

    public AuthController(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    // In-memory demo accounts matching your React Login page
    private static final Map<String, String[]> DEMO_USERS = Map.of(
            "admin@medcare.hms", new String[]{"admin123", "ADMIN", "Dr. Admin"},
            "doctor@medcare.hms", new String[]{"doctor123", "DOCTOR", "Dr. Rajesh"},
            "staff@medcare.hms", new String[]{"staff123", "RECEPTIONIST", "Priya (Staff)"}
    );

    @PostMapping("/patient-token")
    public ResponseEntity<?> issuePatientToken(@RequestBody Map<String, String> request) {
        String email = request.getOrDefault("email", "patient@medcare.hms").toLowerCase();
        String name = request.getOrDefault("name", "Patient");
        String token = jwtUtil.generateToken(email, "PATIENT", name);

        return ResponseEntity.ok(Map.of(
                "token", token,
                "email", email,
                "role", "PATIENT",
                "name", name
        ));
    }


    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        String password = request.get("password");

        if (email == null || password == null || !DEMO_USERS.containsKey(email.toLowerCase())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Invalid email or password"));
        }

        String[] userData = DEMO_USERS.get(email.toLowerCase());
        if (!userData[0].equals(password)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Invalid email or password"));
        }

        String role = userData[1];
        String name = userData[2];
        String token = jwtUtil.generateToken(email.toLowerCase(), role, name);

        return ResponseEntity.ok(Map.of(
                "token", token,
                "email", email.toLowerCase(),
                "role", role,
                "name", name
        ));
    }
}
