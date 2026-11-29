import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/providers/auth-provider";
import { supabase } from "@/utils/supabase";

export default function ResetPasswordScreen() {
  const { session, recoveryMode, finishRecovery } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleUpdatePassword() {
    if (!session || !recoveryMode) {
      Alert.alert("Invalid reset link", "Please request a new password reset email.");
      router.replace("/(auth)/forgot-password");
      return;
    }
    if (password.length < 8) {
      Alert.alert("Password too short", "Use at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert("Passwords don't match", "Enter the same password in both fields.");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        Alert.alert("Password update failed", error.message);
        return;
      }
      finishRecovery();
      Alert.alert("Password updated", "Your password has been changed.");
      router.replace("/(app)");
    } catch {
      Alert.alert("Password update failed", "Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.screen}>
      <View style={styles.content}>
        <Text style={styles.title}>Choose a new password</Text>
        <Text style={styles.subtitle}>Use at least 8 characters for your new password.</Text>
        <Text style={styles.label}>New password</Text>
        <TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder="New password" secureTextEntry autoComplete="new-password" />
        <Text style={styles.label}>Confirm password</Text>
        <TextInput style={styles.input} value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Confirm new password" secureTextEntry autoComplete="new-password" />
        <Pressable style={[styles.button, loading && styles.disabled]} onPress={handleUpdatePassword} disabled={loading}>
          <Text style={styles.buttonText}>{loading ? "Updating..." : "Update password"}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F7F8F5", justifyContent: "center", padding: 28 },
  content: { width: "100%", maxWidth: 420, alignSelf: "center" },
  title: { color: "#173B30", fontSize: 28, fontWeight: "700" },
  subtitle: { color: "#65746D", fontSize: 15, lineHeight: 24, marginTop: 12, marginBottom: 28 },
  label: { color: "#315D4B", fontSize: 13, fontWeight: "600", marginBottom: 9 },
  input: { height: 54, borderRadius: 12, borderWidth: 1, borderColor: "#DFE7E0", backgroundColor: "#FFFFFF", paddingHorizontal: 15, fontSize: 15, color: "#173B30", marginBottom: 20 },
  button: { height: 54, backgroundColor: "#174C3B", borderRadius: 12, alignItems: "center", justifyContent: "center" },
  disabled: { opacity: 0.6 },
  buttonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
});
