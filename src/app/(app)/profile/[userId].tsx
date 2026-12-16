import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  getPostTypeLabel,
  type PostType,
} from "@/utils/community-post-types";
import { supabase } from "@/utils/supabase";

const POST_IMAGE_BUCKET = "community-post-images";

type Profile = {
  id: string;
  display_name: string;
  bio: string;
  avatar_url: string | null;
  created_at: string;
};

type Relation<T> = T | T[] | null;

type ProfilePost = {
  id: string;
  content: string;
  post_type: PostType;
  image_path: string | null;
  image_url: string | null;
  created_at: string;
  community: Relation<{ name: string }>;
};

function firstRelation<T>(relation: Relation<T>) {
  return Array.isArray(relation) ? relation[0] ?? null : relation;
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "?";
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function UserProfileScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [posts, setPosts] = useState<ProfilePost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const loadProfile = useCallback(async (isRefresh = false) => {
    const requestId = ++requestIdRef.current;
    if (!userId) {
      setProfile(null);
      setPosts([]);
      setErrorMessage("This profile could not be found.");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setErrorMessage(null);

    try {
      const { data: loadedProfile, error: profileError } = await supabase
        .from("profiles")
        .select("id, display_name, bio, avatar_url, created_at")
        .eq("id", userId)
        .maybeSingle();

      if (requestId !== requestIdRef.current) return;
      if (profileError) throw profileError;
      if (!loadedProfile) {
        setProfile(null);
        setPosts([]);
        setErrorMessage("This profile could not be found.");
        return;
      }

      const { data, error: postsError } = await supabase
        .from("community_posts")
        .select(
          "id, content, post_type, image_path, created_at, community:communities!community_posts_community_id_fkey(name)",
        )
        .eq("author_id", userId)
        .order("created_at", { ascending: false })
        .limit(50);

      if (postsError) throw postsError;

      let failedImages = 0;
      const loadedPosts = await Promise.all(
        ((data ?? []) as Omit<ProfilePost, "image_url">[]).map(async (post) => {
          if (!post.image_path) return { ...post, image_url: null };
          const { data: image, error: imageError } = await supabase.storage
            .from(POST_IMAGE_BUCKET)
            .createSignedUrl(post.image_path, 60 * 60);
          if (imageError) {
            failedImages += 1;
            return { ...post, image_url: null };
          }
          return { ...post, image_url: image.signedUrl };
        }),
      );

      if (requestId !== requestIdRef.current) return;
      setProfile(loadedProfile);
      setPosts(loadedPosts);
      if (failedImages > 0) {
        setErrorMessage(
          `${failedImages} post image${failedImages === 1 ? "" : "s"} could not be loaded.`,
        );
      }
    } catch (error) {
      if (requestId === requestIdRef.current) {
        setErrorMessage(
          error instanceof Error ? error.message : "Could not load this profile.",
        );
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [userId]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) return loadProfile();
    });
    return () => {
      active = false;
      requestIdRef.current += 1;
    };
  }, [loadProfile]);

  const displayName = profile?.display_name.trim() || "Community member";

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.listContent}
      data={posts}
      keyExtractor={(post) => post.id}
      refreshing={refreshing}
      onRefresh={() => void loadProfile(true)}
      ListHeaderComponent={
        <View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Text style={styles.backButtonText}>‹  Back</Text>
          </Pressable>
          {profile ? (
            <View style={styles.profileCard}>
              {profile.avatar_url ? (
                <Image
                  accessibilityLabel={`${displayName}'s profile photo`}
                  source={{ uri: profile.avatar_url }}
                  style={styles.avatar}
                />
              ) : (
                <View style={[styles.avatar, styles.avatarFallback]}>
                  <Text style={styles.avatarInitials}>{initials(displayName)}</Text>
                </View>
              )}
              <Text style={styles.name}>{displayName}</Text>
              <Text style={styles.joinedDate}>
                Neighbour since {formatDate(profile.created_at)}
              </Text>
              {profile.bio.trim() ? (
                <Text style={styles.bio}>{profile.bio.trim()}</Text>
              ) : (
                <Text style={styles.bioEmpty}>No introduction yet.</Text>
              )}
            </View>
          ) : null}
          <View style={styles.postsHeading}>
            <Text style={styles.sectionTitle}>Recent posts</Text>
            <Text style={styles.sectionHint}>
              Posts visible in your communities
            </Text>
          </View>
          {errorMessage ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {errorMessage}
            </Text>
          ) : null}
        </View>
      }
      renderItem={({ item }) => (
        <View style={styles.postCard}>
          <View style={styles.postMeta}>
            <Text style={styles.communityName}>
              {firstRelation(item.community)?.name ?? "Community"}
            </Text>
            <Text style={styles.postDate}>{formatDate(item.created_at)}</Text>
          </View>
          <Text style={styles.postType}>
            {getPostTypeLabel(item.post_type)}
          </Text>
          <Text style={styles.postContent}>{item.content}</Text>
          {item.image_url ? (
            <Image
              accessibilityLabel={`${getPostTypeLabel(item.post_type)} image`}
              source={{ uri: item.image_url }}
              style={styles.postImage}
              resizeMode="cover"
            />
          ) : null}
        </View>
      )}
      ListEmptyComponent={
        <View style={styles.emptyState}>
          {loading ? (
            <ActivityIndicator color="#174C3B" />
          ) : (
            <>
              <Text style={styles.emptyTitle}>
                {errorMessage
                  ? profile
                    ? "Posts unavailable"
                    : "Profile unavailable"
                  : "No posts to show"}
              </Text>
              <Text style={styles.emptyMessage}>
                {errorMessage
                  ? "Try again in a moment."
                  : "Their recent community posts will appear here."}
              </Text>
              {errorMessage ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void loadProfile()}
                  style={styles.retryButton}
                >
                  <Text style={styles.retryButtonText}>Try again</Text>
                </Pressable>
              ) : null}
            </>
          )}
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F7F8F5",
  },
  listContent: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    paddingHorizontal: 22,
    paddingTop: 54,
    paddingBottom: 36,
    alignItems: "stretch",
  },
  backButton: {
    alignSelf: "flex-start",
    minHeight: 44,
    justifyContent: "center",
    marginBottom: 12,
  },
  backButtonText: {
    color: "#398365",
    fontSize: 15,
    fontWeight: "700",
  },
  profileCard: {
    alignItems: "center",
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E5EBE5",
    backgroundColor: "#FFFFFF",
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#E9F0EA",
  },
  avatarFallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: {
    color: "#174C3B",
    fontSize: 30,
    fontWeight: "700",
  },
  name: {
    color: "#173B30",
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: -0.5,
    marginTop: 16,
    textAlign: "center",
  },
  joinedDate: {
    color: "#91A098",
    fontSize: 12,
    marginTop: 6,
  },
  bio: {
    color: "#52675C",
    fontSize: 15,
    lineHeight: 23,
    marginTop: 18,
    textAlign: "center",
  },
  bioEmpty: {
    color: "#91A098",
    fontSize: 14,
    fontStyle: "italic",
    marginTop: 18,
  },
  postsHeading: {
    marginTop: 28,
    marginBottom: 12,
  },
  sectionTitle: {
    color: "#173B30",
    fontSize: 19,
    fontWeight: "700",
  },
  sectionHint: {
    color: "#65746D",
    fontSize: 13,
    marginTop: 4,
  },
  error: {
    color: "#9B2C2C",
    backgroundColor: "#FCE8E8",
    borderRadius: 12,
    overflow: "hidden",
    padding: 12,
    marginBottom: 12,
    fontSize: 13,
    lineHeight: 19,
  },
  postCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5EBE5",
    backgroundColor: "#FFFFFF",
    marginBottom: 10,
  },
  postMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  communityName: {
    flex: 1,
    color: "#398365",
    fontSize: 13,
    fontWeight: "700",
  },
  postDate: {
    color: "#91A098",
    fontSize: 11,
  },
  postType: {
    color: "#65746D",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 10,
  },
  postContent: {
    color: "#44534B",
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
  },
  postImage: {
    width: "100%",
    height: 220,
    borderRadius: 12,
    marginTop: 14,
    backgroundColor: "#E9F0EA",
  },
  emptyState: {
    alignItems: "center",
    padding: 22,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E8EDE8",
    backgroundColor: "#FFFFFF",
  },
  emptyTitle: {
    color: "#173B30",
    fontSize: 17,
    fontWeight: "700",
    textAlign: "center",
  },
  emptyMessage: {
    color: "#65746D",
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    textAlign: "center",
  },
  retryButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
    marginTop: 8,
  },
  retryButtonText: {
    color: "#398365",
    fontSize: 14,
    fontWeight: "700",
  },
});
