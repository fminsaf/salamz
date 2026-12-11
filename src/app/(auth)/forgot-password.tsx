import { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Link } from "expo-router";
import * as Linking from "expo-linking";
import { supabase } from "@/utils/supabase";

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ title: string; message: string; type: "error" | "success" } | null>(null);

  async function handleReset() {
    if (!email.trim()) {
      setFeedback({ title: "Email required", message: "Enter your email address.", type: "error" });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: Linking.createURL("reset-password"),
      });
      if (error) {
        setFeedback({ title: "Request failed", message: error.message, type: "error" });
        return;
      }
      setFeedback({ title: "Check your email", message: "If an account exists for this address, you'll receive a password reset link.", type: "success" });
    } catch {
      setFeedback({ title: "Request failed", message: "Could not send the reset email. Please try again.", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.screen}>
      <View style={styles.content}>
        <Text style={styles.title}>Reset your password</Text>
        <Text style={styles.subtitle}>Enter your account email and we'll send you a reset link.</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          placeholderTextColor="#9AA69F"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        {feedback ? (
          <View accessibilityRole={feedback.type === "error" ? "alert" : "status"} style={[styles.feedback, feedback.type === "error" ? styles.feedbackError : styles.feedbackSuccess]}>
            <Text style={styles.feedbackTitle}>{feedback.title}</Text>
            <Text style={styles.feedbackText}>{feedback.message}</Text>
          </View>
        ) : null}
        <Pressable style={[styles.button, loading && styles.disabled] onPress={handleReset} disabled={loading}>
          <Text style={styles.buttonText}>{loading ? "Sending..." : "Send reset link"}</Text>
        </Pressable>
        <Link href="/" style={styles.link}>Back to sign in</Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F7F8F5", justifyContent: "center", padding: 28 },
  content: { width: "100%", maxWidth: 420, alignSelf: "center" },
  title: { color: "#173B30", fontSize: 28, fontWeight: "700" },
  subtitle: { color: "#65746D", fontSize: 15, lineHeight: 24, marginTop: 12, marginBottom: 28 },
  input: { height: 54, backgroundColor: "#FFFFFF", borderColor: "#DFE7E0", borderWidth: 1, borderRadius: 12, paddingHorizontal: 15, color: "#173B30" },
  feedback: { borderRadius: 12, borderWidth: 1, padding: 14, marginTop: 18 },
  feedbackError: { backgroundColor: "#FFF4F2", borderColor: "#F0D8D5" },
  feedbackSuccess: { backgroundColor: "#EFF8F1", borderColor: "#CFE6D4" },
  feedbackTitle: { color: "#173B30", fontSize: 13, fontWeight: "700", marginBottom: 4 },
  feedbackText: { color: "#4F6258", fontSize: 13, lineHeight: 19 },
  button: { height: 54, backgroundColor: "#174C3B", borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 20 },
  disabled: { opacity: 0.6 },
  buttonText: { color: "#FFFFFF", fontWeight: "700" },
  link: { color: "#398365", textAlign: "center", marginTop: 28, fontWeight: "600" },
});
