
import { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Link } from "expo-router";
import { supabase } from "@/utils/supabase";

export default function SignUpScreen() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ title: string; message: string; type: "error" | "success" } | null>(null);

  async function handleSignUp() {
    if (!name.trim() || !email.trim() || !password) {
      setFeedback({ title: "Missing information", message: "Please complete all fields.", type: "error" });
      return;
    }

    if (password.length < 8) {
      setFeedback({ title: "Weak password", message: "Use at least 8 characters.", type: "error" });
      return;
    }

    setLoading(true);

    setFeedback(null);
    try {
      const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          display_name: name.trim(),
        },
      },
    });

      if (error) {
        setFeedback({ title: "Registration failed", message: error.message, type: "error" });
        return;
      }

    if (!data.session) {
      setFeedback({ title: "Check your email", message: "We sent you a confirmation link. Confirm your email before signing in.", type: "success" });
    }
      // If email confirmation is disabled, the session automatically
      // moves the user into the authenticated app.
    } catch {
      setFeedback({ title: "Registration failed", message: "Something went wrong. Please try again.", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.screen}>
      <View style={styles.content}>
        <Text style={styles.title}>Join your neighbourhood.</Text>
        <Text style={styles.subtitle}>
          Create your Salamz account.
        </Text>

        {feedback ? (
          <View accessibilityRole={feedback.type === "error" ? "alert" : "status"} style={[styles.feedback, feedback.type === "error" ? styles.feedbackError : styles.feedbackSuccess]}>
            <Text style={styles.feedbackTitle}>{feedback.title}</Text>
            <Text style={styles.feedbackText}>{feedback.message}</Text>
          </View>
        ) : null}

        <View style={styles.form}>
          <Text style={styles.label}>Your name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Your full name"
            placeholderTextColor="#9AA69F"
            autoCapitalize="words"
          />

          <Text style={styles.label}>Email address</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            keyboardType="email-address"
            placeholderTextColor="#9AA69F"
            autoCapitalize="none"
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="At least 8 characters"
            placeholderTextColor="#9AA69F"
            secureTextEntry
          />

          <Pressable
            style={[styles.button, loading && styles.disabled]}
            onPress={handleSignUp}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? "Creating account..." : "Create account"}
            </Text>
          </Pressable>
        </View>

        <View style={styles.bottom}>
          <Text style={styles.bottomText}>Already have an account? </Text>
          <Link href="/sign-in" style={styles.link}>Sign in</Link>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F7F8F5",
    justifyContent: "center",
    padding: 28,
  },
  content: {
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
  },
  title: {
    color: "#173B30",
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: -1,
  },
  subtitle: {
    color: "#65746D",
    fontSize: 15,
    marginTop: 10,
  },
  feedback: { borderRadius: 12, borderWidth: 1, padding: 14, marginTop: 22 },
  feedbackError: { backgroundColor: "#FFF4F2", borderColor: "#F0D8D5" },
  feedbackSuccess: { backgroundColor: "#EFF8F1", borderColor: "#CFE6D4" },
  feedbackTitle: { color: "#173B30", fontSize: 13, fontWeight: "700", marginBottom: 4 },
  feedbackText: { color: "#4F6258", fontSize: 13, lineHeight: 19 },
  form: {
    marginTop: 32,
  },
  label: {
    color: "#315D4B",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 9,
  },
  input: {
    height: 54,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#DFE7E0",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 15,
    fontSize: 15,
    marginBottom: 19,
  },
  button: {
    height: 54,
    backgroundColor: "#174C3B",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  disabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  bottom: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 30,
  },
  bottomText: {
    color: "#65746D",
    fontSize: 13,
  },
  link: {
    color: "#398365",
    fontSize: 13,
    fontWeight: "700",
  },
});
