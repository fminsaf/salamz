import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import * as Linking from "expo-linking";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useAuth } from "@/providers/auth-provider";
import { supabase } from "@/utils/supabase";
import { base64ToArrayBuffer } from "@/utils/image-upload";

const AVATAR_BUCKET = "avatars";
const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const PROFILE_COLUMNS = "display_name, bio, avatar_url";

type Profile = {
  display_name: string;
  bio: string;
  avatar_url: string | null;
};

function getAvatarObjectPath(url: string | null) {
  if (!url) return null;

  try {
    const pathname = new URL(url).pathname;
    const marker = `/storage/v1/object/public/${AVATAR_BUCKET}/`;
    const markerIndex = pathname.indexOf(marker);
    if (markerIndex === -1) return null;
    return decodeURIComponent(pathname.slice(markerIndex + marker.length));
  } catch {
    return null;
  }
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Please try again.";
}

export default function AccountScreen() {
  const { session } = useAuth();
  const user = session?.user;
  const userId = user?.id;
  const initialDisplayName =
    typeof user?.user_metadata?.display_name === "string"
      ? user.user_metadata.display_name
      : "";

  const [profile, setProfile] = useState<Profile | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileReloadKey, setProfileReloadKey] = useState(0);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [sendingPasswordReset, setSendingPasswordReset] = useState(false);
  const [feedback, setFeedback] = useState<{ title: string; message: string; type: "error" | "success" } | null>(null);

  function notify(title: string, message: string, type: "error" | "success" = "error") {
    setFeedback({ title, message, type });
  }

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!userId) {
        setProfileLoading(false);
        return;
      }

      setProfileLoading(true);
      setProfileError(null);
      const { data, error } = await supabase
        .from("profiles")
        .select(PROFILE_COLUMNS)
        .eq("id", userId)
        .maybeSingle();

      if (error) {
        if (active) {
          setProfileError(error.message);
          setProfileLoading(false);
        }
        return;
      }

      let loadedProfile = data;
      if (!loadedProfile) {
        const { data: createdProfile, error: createError } = await supabase
          .from("profiles")
          .upsert(
            {
              id: userId,
              display_name: initialDisplayName.trim(),
              bio: "",
              avatar_url: null,
            },
            { onConflict: "id" }
          )
          .select(PROFILE_COLUMNS)
          .single();

        if (createError) {
          if (active) {
            setProfileError(createError.message);
            setProfileLoading(false);
          }
          return;
        }
        loadedProfile = createdProfile;
      }

      if (active) {
        setProfile(loadedProfile);
        setDisplayName(loadedProfile.display_name);
        setBio(loadedProfile.bio);
        setProfileLoading(false);
      }
    }

    void loadProfile().catch((error: unknown) => {
      if (active) {
        setProfileError(errorMessage(error));
        setProfileLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [initialDisplayName, profileReloadKey, userId]);

  async function handleSaveProfile() {
    if (!userId) return;
    const name = displayName.trim();
    if (!name) {
      notify("Name required", "Enter the name you want neighbours to see.");
      return;
    }

    setSavingProfile(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .update({ display_name: name, bio: bio.trim() })
        .eq("id", userId)
        .select(PROFILE_COLUMNS)
        .single();

      if (error) {
        notify("Profile not saved", error.message);
        return;
      }

      setProfile(data);
      setDisplayName(data.display_name);
      setBio(data.bio);
      notify("Profile updated", "Your profile changes have been saved.", "success");
    } catch (error) {
      notify("Profile not saved", errorMessage(error));
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChooseAvatar() {
    if (!userId) return;
    setUploadingAvatar(true);

    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        notify(
          "Photo permission needed",
          "Allow access to your photo library to choose a profile photo."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });
      if (result.canceled) return;

      const asset = result.assets[0];
      if (!asset) {
        notify("Photo unavailable", "Choose another image and try again.");
        return;
      }
      if (asset.fileSize && asset.fileSize > MAX_AVATAR_SIZE) {
        notify("Photo too large", "Choose an image smaller than 5 MB.");
        return;
      }

      const contentType = asset.mimeType ?? "image/jpeg";
      const extensionByMimeType: Record<string, string> = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
      };
      const extension = extensionByMimeType[contentType];
      if (!extension) {
        notify(
          "Unsupported photo",
          "Choose a JPEG, PNG, or WebP image."
        );
        return;
      }

      if (!asset.base64) {
        throw new Error("Could not read the selected photo. Please choose it again.");
      }
      const imageData = base64ToArrayBuffer(asset.base64);
      if (imageData.byteLength > MAX_AVATAR_SIZE) {
        notify("Photo too large", "Choose an image smaller than 5 MB.");
        return;
      }

      const objectPath = `${userId}/avatar-${Date.now()}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from(AVATAR_BUCKET)
        .upload(objectPath, imageData, {
          contentType,
          upsert: false,
        });

      if (uploadError) {
        notify("Photo upload failed", uploadError.message);
        return;
      }

      const publicUrl = supabase.storage
        .from(AVATAR_BUCKET)
        .getPublicUrl(objectPath).data.publicUrl;
      const avatarUrl = `${publicUrl}?v=${Date.now()}`;
      const { data, error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: avatarUrl })
        .eq("id", userId)
        .select(PROFILE_COLUMNS)
        .single();

      if (updateError) {
        const { error: cleanupError } = await supabase.storage
          .from(AVATAR_BUCKET)
          .remove([objectPath]);
        const cleanupMessage = cleanupError
          ? ` The uploaded file could not be cleaned up: ${cleanupError.message}`
          : "";
        notify(
          "Photo not saved",
          `${updateError.message}${cleanupMessage}`
        );
        return;
      }

      const previousObjectPath = getAvatarObjectPath(profile?.avatar_url ?? null);
      setProfile(data);

      if (previousObjectPath && previousObjectPath !== objectPath) {
        const { error: removeError } = await supabase.storage
          .from(AVATAR_BUCKET)
          .remove([previousObjectPath]);
        if (removeError) {
          notify(
            "Photo updated",
            `Your new photo is saved, but the previous photo could not be removed: ${removeError.message}`
          );
          return;
        }
      }

      notify("Photo updated", "Your profile photo has been changed.", "success");
    } catch (error) {
      notify("Photo upload failed", errorMessage(error));
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleSendPasswordResetEmail() {
    const email = user?.email?.trim();
    if (!email) {
      notify("Email unavailable", "Add an email address to your account before requesting a password reset.");
      return;
    }

    setSendingPasswordReset(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: Linking.createURL("reset-password"),
      });
      if (error) {
        notify("Request failed", error.message);
        return;
      }

      notify(
        "Check your email",
        "If an account exists for this address, you'll receive a password reset link.",
        "success"
      );
    } catch (error) {
      notify("Request failed", errorMessage(error));
    } finally {
      setSendingPasswordReset(false);
    }
  }

  async function handleChangePassword() {
    if (newPassword.length < 8) {
      notify("Password too short", "Use at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      notify("Passwords don't match", "Enter the same password twice.");
      return;
    }

    setSavingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) {
        notify("Password not changed", error.message);
        return;
      }

      setNewPassword("");
      setConfirmPassword("");
      notify("Password changed", "Your new password is active.", "success");
    } catch (error) {
      notify("Password not changed", errorMessage(error));
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleDeleteAccount() {
    setDeletingAccount(true);
    try {
      const { error } = await supabase.functions.invoke("delete-account");
      if (error) {
        notify("Account not deleted", error.message);
        return;
      }

      const { error: signOutError } = await supabase.auth.signOut({
        scope: "local",
      });
      if (signOutError) {
        notify(
          "Account deleted",
          `Your account was deleted, but this device could not clear the local session: ${signOutError.message}`,
          "success"
        );
        return;
      }
    } catch (error) {
      notify("Account not deleted", errorMessage(error));
    } finally {
      setDeletingAccount(false);
    }
  }

  function confirmDeleteAccount() {
    const message =
      "This permanently deletes your account, profile, and profile photos. This cannot be undone.";
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(message)) {
        void handleDeleteAccount();
      }
      return;
    }

    Alert.alert("Delete your account?", message, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete account",
        style: "destructive",
        onPress: () => void handleDeleteAccount(),
      },
    ]);
  }

  async function handleSignOut() {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) notify("Sign out failed", error.message);
    } catch (error) {
      notify("Sign out failed", errorMessage(error));
    }
  }

  if (!user) {
    return null;
  }

  const initials =
    displayName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] ?? "")
      .join("")
      .toUpperCase() || "S";

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backButtonText}>‹  Back to Salamz</Text>
          </Pressable>
          <Text style={styles.eyebrow}>YOUR ACCOUNT</Text>
          <Text style={styles.title}>Profile & settings</Text>
          <Text style={styles.subtitle}>
            Manage how neighbours see you and keep your account up to date.
          </Text>

          {feedback ? (
            <View accessibilityRole="alert" style={[styles.feedback, feedback.type === "error" ? styles.feedbackError : styles.feedbackSuccess]}>
              <Text style={styles.feedbackTitle}>{feedback.title}</Text>
              <Text style={styles.feedbackText}>{feedback.message}</Text>
            </View>
          ) : null}

          {profileLoading ? (
            <ActivityIndicator
              style={styles.loading}
              size="large"
              color="#174C3B"
            />
          ) : profileError ? (
            <View style={styles.card}>
              <Text style={styles.errorTitle}>Couldn’t load your profile</Text>
              <Text style={styles.helpText}>{profileError}</Text>
              <Pressable
                accessibilityRole="button"
                style={styles.secondaryButton}
                onPress={() => setProfileReloadKey((key) => key + 1)}
              >
                <Text style={styles.secondaryButtonText}>Try again</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Your profile</Text>
                <Pressable
                  accessibilityRole="link"
                  style={styles.publicProfileButton}
                  onPress={() => {
                    if (userId) {
                      router.push({
                        pathname: "/profile/[userId]",
                        params: { userId },
                      });
                    }
                  }}
                >
                  <Text style={styles.publicProfileButtonText}>
                    View public profile
                  </Text>
                </Pressable>
                <View style={styles.avatarRow}>
                  {profile?.avatar_url ? (
                    <Image
                      accessibilityLabel="Profile photo"
                      source={{ uri: profile.avatar_url }}
                      style={styles.avatar}
                    />
                  ) : (
                    <View style={[styles.avatar, styles.avatarFallback]}>
                      <Text style={styles.avatarInitials}>{initials}</Text>
                    </View>
                  )}
                  <View style={styles.avatarActions}>
                    <Text style={styles.fieldLabel}>Profile photo</Text>
                    <Pressable
                      accessibilityRole="button"
                      onPress={handleChooseAvatar}
                      disabled={uploadingAvatar}
                      style={styles.photoButton}
                    >
                      <Text style={styles.photoButtonText}>
                        {uploadingAvatar ? "Uploading..." : "Change photo"}
                      </Text>
                    </Pressable>
                  </View>
                </View>

                <Text style={styles.fieldLabel}>Name</Text>
                <TextInput
                  accessibilityLabel="Profile name"
                  style={styles.input}
                  value={displayName}
                  onChangeText={setDisplayName}
                  placeholder="Your name"
                  placeholderTextColor="#91A098"
                  autoCapitalize="words"
                  maxLength={80}
                  returnKeyType="next"
                />

                <Text style={styles.fieldLabel}>About you</Text>
                <TextInput
                  accessibilityLabel="About you"
                  style={[styles.input, styles.bioInput]}
                  value={bio}
                  onChangeText={setBio}
                  placeholder="A few words about yourself"
                  placeholderTextColor="#91A098"
                  multiline
                  maxLength={240}
                  textAlignVertical="top"
                />
                <Text style={styles.counter}>{bio.length}/240</Text>

                <Pressable
                  accessibilityRole="button"
                  style={[
                    styles.primaryButton,
                    savingProfile && styles.disabledButton,
                  ]}
                  onPress={handleSaveProfile}
                  disabled={savingProfile}
                >
                  <Text style={styles.primaryButtonText}>
                    {savingProfile ? "Saving..." : "Save profile"}
                  </Text>
                </Pressable>
              </View>

              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Sign-in details</Text>
                <Text style={styles.fieldLabel}>Email address</Text>
                <Text style={styles.email}>{user.email ?? "No email address"}</Text>
                <Text style={styles.helpText}>
                  Need a password reset email instead?
                </Text>
                <Pressable
                  accessibilityRole="button"
                  style={styles.secondaryButton}
                  onPress={handleSendPasswordResetEmail}
                  disabled={sendingPasswordReset}
                >
                  <Text style={styles.secondaryButtonText}>
                    {sendingPasswordReset ? "Sending..." : "Send password reset email"}
                  </Text>
                </Pressable>

                <View style={styles.divider} />

                <Text style={styles.fieldLabel}>New password</Text>
                <TextInput
                  accessibilityLabel="New password"
                  style={styles.input}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="At least 8 characters"
                  placeholderTextColor="#91A098"
                  secureTextEntry
                  autoComplete="new-password"
                />
                <Text style={styles.fieldLabel}>Confirm new password</Text>
                <TextInput
                  accessibilityLabel="Confirm new password"
                  style={styles.input}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Enter your new password again"
                  placeholderTextColor="#91A098"
                  secureTextEntry
                  autoComplete="new-password"
                />
                <Pressable
                  accessibilityRole="button"
                  style={[
                    styles.primaryButton,
                    savingPassword && styles.disabledButton,
                  ]}
                  onPress={handleChangePassword}
                  disabled={savingPassword}
                >
                  <Text style={styles.primaryButtonText}>
                    {savingPassword ? "Updating..." : "Change password"}
                  </Text>
                </Pressable>
              </View>


            </>
          )}

              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Session</Text>
                <Text style={styles.helpText}>
                  Signed in as {user.email ?? "your account"}.
                </Text>
                <Pressable
                  accessibilityRole="button"
                  style={styles.secondaryButton}
                  onPress={handleSignOut}
                >
                  <Text style={styles.secondaryButtonText}>Sign out</Text>
                </Pressable>
              </View>

              <View style={styles.dangerCard}>
                <Text style={styles.dangerTitle}>Delete account</Text>
                <Text style={styles.helpText}>
                  Permanently delete your profile and account data.
                </Text>
                <Pressable
                  accessibilityRole="button"
                  style={[
                    styles.deleteButton,
                    deletingAccount && styles.disabledButton,
                  ]}
                  onPress={confirmDeleteAccount}
                  disabled={deletingAccount}
                >
                  <Text style={styles.deleteButtonText}>
                    {deletingAccount ? "Deleting..." : "Delete my account"}
                  </Text>
                </Pressable>
              </View>

          <Text style={styles.userId}>Account ID: {user.id}</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F7F8F5",
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 64,
    paddingBottom: 40,
  },
  content: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
  },
  backButton: {
    alignSelf: "flex-start",
    minHeight: 42,
    justifyContent: "center",
    marginBottom: 10,
  },
  backButtonText: {
    color: "#398365",
    fontSize: 14,
    fontWeight: "700",
  },
  eyebrow: {
    color: "#398365",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.4,
  },
  title: {
    color: "#173B30",
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: -0.8,
    marginTop: 10,
  },
  subtitle: {
    color: "#65746D",
    fontSize: 15,
    lineHeight: 23,
    marginTop: 8,
    marginBottom: 24,
  },
  feedback: { borderRadius: 12, borderWidth: 1, padding: 14, marginBottom: 16 },
  feedbackError: { backgroundColor: "#FFF4F2", borderColor: "#F0D8D5" },
  feedbackSuccess: { backgroundColor: "#EFF8F1", borderColor: "#CFE6D4" },
  feedbackTitle: { color: "#173B30", fontSize: 13, fontWeight: "700", marginBottom: 4 },
  feedbackText: { color: "#4F6258", fontSize: 13, lineHeight: 19 },
  loading: {
    marginTop: 48,
  },
  card: {
    padding: 20,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E8EDE8",
    backgroundColor: "#FFFFFF",
    marginBottom: 16,
  },
  sectionTitle: {
    color: "#173B30",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 20,
  },
  publicProfileButton: {
    alignSelf: "flex-start",
    minHeight: 44,
    justifyContent: "center",
    marginTop: -12,
    marginBottom: 12,
  },
  publicProfileButtonText: {
    color: "#398365",
    fontSize: 14,
    fontWeight: "700",
  },
  avatarRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginBottom: 24,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "#E9F0EA",
  },
  avatarFallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: {
    color: "#174C3B",
    fontSize: 24,
    fontWeight: "700",
  },
  avatarActions: {
    flex: 1,
    gap: 8,
  },
  fieldLabel: {
    color: "#315D4B",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 9,
  },
  photoButton: {
    alignSelf: "flex-start",
    paddingVertical: 6,
  },
  photoButtonText: {
    color: "#398365",
    fontSize: 14,
    fontWeight: "700",
  },
  input: {
    minHeight: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#DFE7E0",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: "#173B30",
    fontSize: 15,
    marginBottom: 18,
  },
  bioInput: {
    minHeight: 104,
  },
  counter: {
    color: "#91A098",
    fontSize: 11,
    textAlign: "right",
    marginTop: -12,
    marginBottom: 16,
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: 12,
    backgroundColor: "#174C3B",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  secondaryButton: {
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: "#E9F0EA",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    marginTop: 10,
  },
  secondaryButtonText: {
    color: "#174C3B",
    fontSize: 13,
    fontWeight: "700",
  },
  disabledButton: {
    opacity: 0.55,
  },
  email: {
    color: "#173B30",
    fontSize: 15,
    marginBottom: 10,
  },
  helpText: {
    color: "#65746D",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: "#E8EDE8",
    marginVertical: 22,
  },
  dangerCard: {
    padding: 20,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#F0D8D5",
    backgroundColor: "#FFFDFC",
    marginBottom: 16,
  },
  dangerTitle: {
    color: "#8C342C",
    fontSize: 17,
    fontWeight: "700",
  },
  deleteButton: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#C85A50",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
  },
  deleteButtonText: {
    color: "#A13C33",
    fontSize: 14,
    fontWeight: "700",
  },
  errorTitle: {
    color: "#8C342C",
    fontSize: 16,
    fontWeight: "700",
  },
  userId: {
    color: "#91A098",
    fontSize: 11,
    textAlign: "center",
    marginVertical: 12,
  },
});
