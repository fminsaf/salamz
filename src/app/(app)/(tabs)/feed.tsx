import { useAuth } from "@/providers/auth-provider";
import {
  POST_TYPES,
  getPostTypeLabel,
  type PostType,
} from "@/utils/community-post-types";
import { supabase } from "@/utils/supabase";
import { CommunityPostComments } from "@/components/community-post-comments";
import { AppHeader } from "@/components/app-header";
import { useThemedStyles } from "@/providers/theme-provider";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  View
} from "react-native";

const POST_IMAGE_BUCKET = "community-post-images";

type Relation<T> = T | T[] | null;

type FeedPost = {
  id: string;
  content: string;
  post_type: PostType;
  image_path: string | null;
  image_url: string | null;
  created_at: string;
  author: Relation<{ id: string; display_name: string | null }>;
  community: Relation<{ name: string }>;
};

type FeedSection = {
  title: string;
  postType: PostType;
  data: FeedPost[];
};

function firstRelation<T>(relation: Relation<T>) {
  return Array.isArray(relation) ? relation[0] ?? null : relation;
}

function formatPostDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function FeedScreen() {
  const themedStyles = useThemedStyles(styles);
  const { session } = useAuth();
  const userId = session?.user.id;
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadFeed = useCallback(
    async (isRefresh = false) => {
      if (!userId) {
        setPosts([]);
        setLoading(false);
        return;
      }

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMessage(null);

      try {
        const { data, error } = await supabase
          .from("community_posts")
          .select(
            "id, content, post_type, image_path, created_at, author:profiles!community_posts_author_id_fkey(id, display_name), community:communities!community_posts_community_id_fkey(name)",
          )
          .order("created_at", { ascending: false })
          .limit(100);

        if (error) throw error;

        let failedImages = 0;
        const loadedPosts = await Promise.all(
          ((data ?? []) as Omit<FeedPost, "image_url">[]).map(async (post) => {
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

        setPosts(loadedPosts);
        if (failedImages > 0) {
          setErrorMessage(
            `${failedImages} post image${failedImages === 1 ? "" : "s"} could not be loaded. Pull to refresh and try again.`,
          );
        }
      } catch (error) {
        setErrorMessage(
          error instanceof Error ? error.message : "Could not load the feed.",
        );
        setPosts([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [userId],
  );

  useEffect(() => {
    void Promise.resolve().then(() => loadFeed());
  }, [loadFeed]);

  const sections = useMemo<FeedSection[]>(
    () =>
      POST_TYPES.map((type) => ({
        title: type.label,
        postType: type.value,
        data: posts.filter((post) => post.post_type === type.value),
      })).filter((section) => section.data.length > 0),
    [posts],
  );

  return (
    <SectionList
      style={themedStyles.screen}
      contentContainerStyle={themedStyles.listContent}
      sections={sections}
      keyExtractor={(post) => post.id}
      refreshing={refreshing}
      onRefresh={() => void loadFeed(true)}
      stickySectionHeadersEnabled={false}
      renderSectionHeader={({ section }) => (
        <View style={themedStyles.sectionHeader}>
          <Text style={themedStyles.sectionTitle}>{section.title}</Text>
          <Text style={themedStyles.sectionCount}>{section.data.length}</Text>
        </View>
      )}
      renderItem={({ item }) => {
        const authorName =
          firstRelation(item.author)?.display_name?.trim() || "Community member";
        const communityName = firstRelation(item.community)?.name ?? "Community";

        return (
          <View style={themedStyles.postCard}>
            <View style={themedStyles.postMeta}>
              <View style={themedStyles.postMetaText}>
                <Pressable
                  accessibilityRole="link"
                  onPress={() =>
                    router.push({
                      pathname: "/profile/[userId]",
                      params: { userId: firstRelation(item.author)?.id ?? "" },
                    })
                  }
                  disabled={!firstRelation(item.author)?.id}
                  style={themedStyles.authorButton}
                >
                  <Text style={themedStyles.postAuthor}>{authorName}</Text>
                </Pressable>
                <Text style={themedStyles.postCommunity}>{communityName}</Text>
              </View>
              <Text style={themedStyles.postDate}>{formatPostDate(item.created_at)}</Text>
            </View>
            <Text style={themedStyles.postContent}>{item.content}</Text>
            {item.image_url ? (
              <Image
                accessibilityLabel={`${getPostTypeLabel(item.post_type)} image`}
                source={{ uri: item.image_url }}
                style={themedStyles.postImage}
                resizeMode="cover"
              />
            ) : null}
            <CommunityPostComments postId={item.id} />
          </View>
        );
      }}
      ListHeaderComponent={
        <View style={themedStyles.header}>
          <AppHeader title="الموجز" />
          <Text style={themedStyles.title}>Your feed</Text>
          <Text style={themedStyles.subtitle}>
            Useful conversations and updates from the Muslim community.
          </Text>
          {errorMessage ? (
            <Text accessibilityRole="alert" style={themedStyles.error}>
              {errorMessage}
            </Text>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        <View style={themedStyles.emptyState}>
          {loading ? (
            <ActivityIndicator color="#DBFE84" />
          ) : (
            <>
              <Text style={themedStyles.emptyTitle}>Your feed starts here</Text>
              <Text style={themedStyles.emptyMessage}>
                Join a community or share its first post to get the
                neighbourhood conversation going.
              </Text>
            </>
          )}
        </View>
      }
      SectionSeparatorComponent={() => <View style={themedStyles.sectionSeparator} />}
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#28262C",
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 36,
    alignItems: "stretch",
  },
  header: {
    width: "100%",
    maxWidth: 560,
    marginBottom: 22,
  },
  eyebrow: {
    color: "#DBFE84",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.4,
    textAlign: "left",
  },
  title: {
    color: "#E1F2FE",
    fontSize: 27,
    fontWeight: "700",
    letterSpacing: -0.8,
    marginTop: 10,
    textAlign: "left",
  },
  subtitle: {
    color: "#A9A6AF",
    fontSize: 14,
    lineHeight: 23,
    marginTop: 8,
    textAlign: "left",
  },
  error: {
    color: "#DBFE84",
    backgroundColor: "rgba(225,242,254,0.08)",
    borderRadius: 12,
    overflow: "hidden",
    padding: 12,
    marginTop: 16,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "left",
  },
  sectionHeader: {
    width: "100%",
    maxWidth: 560,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  sectionTitle: {
    color: "#E1F2FE",
    fontSize: 18,
    fontWeight: "700",
    textAlign: "left",
  },
  sectionCount: {
    color: "#DBFE84",
    backgroundColor: "rgba(10,135,84,0.22)",
    borderRadius: 14,
    overflow: "hidden",
    paddingHorizontal: 9,
    paddingVertical: 4,
    fontSize: 11,
    fontWeight: "700",
    textAlign: "left",
  },
  postCard: {
    width: "100%",
    maxWidth: 560,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(225,242,254,0.18)",
    backgroundColor: "rgba(225,242,254,0.07)",
    marginBottom: 10,
  },
  postMeta: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 3,
  },
  postMetaText: {
    flex: 1,
  },
  authorButton: {
    alignSelf: "flex-start",
    minHeight: 28,
    justifyContent: "center",
  },
  postAuthor: {
    color: "#E1F2FE",
    fontSize: 14,
    fontWeight: "700",
    textAlign: "left",
  },
  postCommunity: {
    color: "#DBFE84",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 3,
    textAlign: "left",
  },
  postDate: {
    color: "rgba(225,242,254,0.68)",
    fontSize: 11,
    textAlign: "left",
  },
  postContent: {
    color: "rgba(225,242,254,0.88)",
    fontSize: 14,
    lineHeight: 21,
    marginTop: 14,
    textAlign: "left",
  },
  postImage: {
    width: "100%",
    height: 240,
    borderRadius: 12,
    marginTop: 14,
    backgroundColor: "rgba(225,242,254,0.10)",
  },
  sectionSeparator: {
    height: 20,
  },
  emptyState: {
    width: "100%",
    maxWidth: 560,
    marginTop: 4,
    alignItems: "flex-start",
    padding: 22,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(225,242,254,0.18)",
    backgroundColor: "rgba(225,242,254,0.07)",
  },
  emptyTitle: {
    color: "#E1F2FE",
    fontSize: 17,
    fontWeight: "700",
    textAlign: "left",
  },
  emptyMessage: {
    color: "rgba(225,242,254,0.78)",
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    textAlign: "left",
  },
});
