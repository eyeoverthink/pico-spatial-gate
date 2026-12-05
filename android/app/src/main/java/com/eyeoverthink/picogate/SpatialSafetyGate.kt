package com.eyeoverthink.picogate

import java.security.MessageDigest

data class SpatialGateResult(
    val ok: Boolean,
    val gate: String,
    val panelId: String,
    val violations: List<String>,
    val sha256Hex: String,
)

object SpatialSafetyGate {
    private val HEX64 = Regex("^[0-9a-fA-F]{64}$")
    private val KNOWN_PANELS = mapOf(
        "panel-telemetry" to false,
        "panel-deploy" to false,
        "panel-override" to true,
        "panel-audit" to false,
    )

    fun evaluate(
        panelId: String,
        x: Double,
        y: Double,
        z: Double,
        twoHandConfirmed: Boolean,
        pinnedKey: String,
    ): SpatialGateResult {
        val violations = mutableListOf<String>()
        if (!x.isFinite() || !y.isFinite() || !z.isFinite()) {
            violations.add("Non-finite 3D pose coordinate (NaN/Infinity rejected fail-closed)")
        } else {
            if (x < -2.5 || x > 2.5) violations.add("X=${x}m outside safe geofence [-2.5, 2.5]")
            if (y < 0.2 || y > 2.4) violations.add("Y=${y}m outside safe geofence [0.2, 2.4]")
            if (z < -2.5 || z > 2.5) violations.add("Z=${z}m outside safe geofence [-2.5, 2.5]")
        }

        val privileged = KNOWN_PANELS[panelId]
        if (privileged == null) {
            violations.add("Unknown spatial target panel: $panelId")
        } else if (privileged) {
            if (!twoHandConfirmed) violations.add("Privileged target $panelId requires two-hand pinch confirmation")
            if (!HEX64.matches(pinnedKey)) violations.add("Privileged target $panelId requires a 64-hex pinned Ed25519 key")
        }

        val ok = violations.isEmpty()
        val gate = if (ok) "PASS" else "BLOCKED"
        val canonical = "SVA-ER/1|$panelId|$x|$y|$z|$gate|${violations.joinToString(";")}"
        val digest = MessageDigest.getInstance("SHA-256")
            .digest(canonical.toByteArray(Charsets.UTF_8))
            .joinToString("") { "%02x".format(it) }

        return SpatialGateResult(ok, gate, panelId, violations, digest)
    }
}
