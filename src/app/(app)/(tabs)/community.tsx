import { useAuth } from "@/providers/auth-provider";
import {
  POST_TYPES,
  type PostType
} from "@/utils/community-post-types";
import { supabase } from "@/utils/supabase";
import { base64ToArrayBuffer } from "@/utils/image-upload";
import { CommunityPostComments } from "@/components/community-post-comments";
import { CommunityPolls } from "@/components/community-polls";
import { AppHeader } from "@/components/app-header";
import { useAppTheme, useThemedStyles } from "@/providers/theme-provider";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

const POST_IMAGE_BUCKET = "community-post-images";
const MAX_POST_IMAGE_SIZE = 5 * 1024 * 1024;

type Community = {
  id: string;
  name: string;
  description: string;
  location: string | null;
  category: string;
};

type Membership = {
  community_id: string;
  role: "owner" | "moderator" | "member";
};

type CommunityPost = {
  id: string;
  content: string;
  post_type: PostType;
  image_path: string | null;
  image_url: string | null;
  created_at: string;
  author: { display_name: string | null } | { display_name: string | null }[] | null;
};

type PendingImage = {
  base64: string;
  mimeType: string;
  fileSize: number | null;
};

type Feedback = { message: string; tone: "success" | "error" } | null;

async function loadCommunityPosts(communityId: string): Promise<CommunityPost[]> {
  const { data, error } = await supabase
    .from("community_posts")
    .select("id, content, post_type, image_path, created_at, author:profiles!community_posts_author_id_fkey(id, display_name)")
    .eq("community_id", communityId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) throw error;

  const posts = (data ?? []) as Omit<CommunityPost, "image_url">[];
  return Promise.all(
    posts.map(async (post) => {
      if (!post.image_path) return { ...post, image_url: null };
      const { data: image, error: imageError } = await supabase.storage
        .from(POST_IMAGE_BUCKET)
        .createSignedUrl(post.image_path, 60 * 60);
      if (imageError || !image) {
        return { ...post, image_url: null };
      }
      return { ...post, image_url: image.signedUrl };
    }),
  );
}

export default function CommunityScreen() {
  const themedStyles = useThemedStyles(styles);\n  const { colors } = useAppTheme();
  const { session } = useAuth();
  const userId = session?.user.id;
  const [communities, setCommunities] = useState<Community[]>([]);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [activeCommunityId, setActiveCommunityId] = useState<string | null>(null);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [postType, setPostType] = useState<PostType>("regular");
  const [showPostTypeMenu, setShowPostTypeMenu] = useState(false);
  const [pendingImage, setPendingImage] = useState<PendingImage | null>(null);
  const [communityName, setCommunityName] = useState("");
  const [communityDescription, setCommunityDescription] = useState("");
  const [communityLocation, setCommunityLocation] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [postsLoading, setPostsLoading] = useState(false);
  const [busyCommunityId, setBusyCommunityId] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);
  const [creating, setCreating] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const joinedIds = useMemo(
    () => new Set(memberships.map((membership) => membership.community_id)),
    [memberships],
  );
  const activeCommunity = communities.find(
    (community) => community.id === activeCommunityId,
  );

  const filteredCommunities = useMemo(() => {
    const query = search.trim().toLowerCase();
    return communities.filter((community) => {
      if (joinedIds.has(community.id)) return false;
      if (!query) return true;
      return [community.name, community.description, community.location, community.category]
        .some((value) => value?.toLowerCase().includes(query));
    });
  }, [communities, joinedIds, search]);

  const loadCommunities = useCallback(async () => {
    if (!userId) {
      return;
    }
    const [communityResult, membershipResult] = await Promise.all([
      supabase
        .from("communities")
        .select("id, name, description, location, category")
        .order("name", { ascending: true }),
      supabase
        .from("community_memberships")
        .select("community_id, role")
        .eq("user_id", userId),
    ]);

    if (communityResult.error || membershipResult.error) {
      setFeedback({
        message: communityResult.error?.message ?? membershipResult.error?.message ?? "Could not load communities.",
        tone: "error",
      });
      setLoading(false);
      return;
    }

    const nextCommunities = (communityResult.data ?? []) as Community[];
    const nextMemberships = (membershipResult.data ?? []) as Membership[];
    setCommunities(nextCommunities);
    setMemberships(nextMemberships);
    setActiveCommunityId((current) => {
      if (current && nextMemberships.some((membership) => membership.community_id === current)) {
        return current;
      }
      return nextMemberships[0]?.community_id ?? null;
    });
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void Promise.resolve().then(loadCommunities);
  }, [loadCommunities]);

  useEffect(() => {
    let cancelled = false;

    async function loadPosts() {
      if (!activeCommunityId) {
        setPosts([]);
        setPostsLoading(false);
        return;
      }
      setPosts([]);
      setPostsLoading(true);
      try {
        const nextPosts = await loadCommunityPosts(activeCommunityId);
        if (!cancelled) setPosts(nextPosts);
      } catch (error) {
        if (!cancelled) {
          setFeedback({
            message: error instanceof Error ? error.message : "Could not load posts.",
            tone: "error",
          });
          setPosts([]);
        }
      } finally {
        if (!cancelled) {
        setPostsLoading(false);
        }
      }
    }

    void loadPosts();
    return () => {
      cancelled = true;
    };
  }, [activeCommunityId]);

  async function joinCommunity(community: Community) {
    if (!userId) return;
    setBusyCommunityId(community.id);
    setFeedback(null);
    const { error } = await supabase
      .from("community_memberships")
      .insert({ community_id: community.id, user_id: userId, role: "member" });

    if (error) {
      setFeedback({ message: error.message, tone: "error" });
    } else {
      setActiveCommunityId(community.id);
      setFeedback({ message: `You joined ${community.name}.`, tone: "success" });
      await loadCommunities();
    }
    setBusyCommunityId(null);
  }

  async function leaveCommunity(community: Community) {
    if (!userId) return;
    const membership = memberships.find((item) => item.community_id === community.id);
    if (!membership || membership.role === "owner") return;
    setBusyCommunityId(community.id);
    setFeedback(null);
    const { error } = await supabase
      .from("community_memberships")
      .delete()
      .eq("community_id", community.id)
      .eq("user_id", userId);

    if (error) {
      setFeedback({ message: error.message, tone: "error" });
    } else {
      setFeedback({ message: `You left ${community.name}.`, tone: "success" });
      await loadCommunities();
    }
    setBusyCommunityId(null);
  }

  async function createCommunity() {
    const name = communityName.trim();
    if (name.length < 3) {
      setFeedback({ message: "Community names must be at least 3 characters.", tone: "error" });
      return;
    }
    setCreating(true);
    setFeedback(null);
    const { data, error } = await supabase.rpc("create_community", {
      p_name: name,
      p_description: communityDescription.trim(),
      p_location: communityLocation.trim() || null,
      p_category: "Neighbourhood",
    });

    if (error) {
      setFeedback({ message: error.message, tone: "error" });
    } else {
      setCommunityName("");
      setCommunityDescription("");
      setCommunityLocation("");
      setShowCreateForm(false);
      setActiveCommunityId(data as string);
      setFeedback({ message: "Your community has been created.", tone: "success" });
      await loadCommunities();
      setActiveCommunityId(data as string);
    }
    setCreating(false);
  }

  async function choosePostImage() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        base64: true,
      });
      if (result.canceled) return;

      const asset = result.assets[0];
      if (!asset) {
        setFeedback({ message: "Could not read the selected image.", tone: "error" });
        return;
      }
      if (asset.fileSize && asset.fileSize > MAX_POST_IMAGE_SIZE) {
        setFeedback({ message: "Choose an image smaller than 5 MB.", tone: "error" });
        return;
      }

      const mimeType = asset.mimeType ?? "image/jpeg";
      if (!["image/jpeg", "image/png", "image/webp"].includes(mimeType)) {
        setFeedback({
          message: "Choose a JPEG, PNG, or WebP image.",
          tone: "error",
        });
        return;
      }

      if (!asset.base64) {
        setFeedback({ message: "Could not read the selected image. Please choose it again.", tone: "error" });
        return;
      }
      setPendingImage({
        base64: asset.base64,
        mimeType,
        fileSize: asset.fileSize ?? null,
      });
      setFeedback(null);
    } catch (error) {
      setFeedback({
        message: error instanceof Error ? error.message : "Could not select an image.",
        tone: "error",
      });
    }
  }

  async function publishPost() {
    const content = draft.trim();
    if (!userId || !activeCommunityId || !content) return;
    if (content.length > 2000) {
      setFeedback({ message: "Posts can contain up to 2,000 characters.", tone: "error" });
      return;
    }
    setPosting(true);
    setFeedback(null);
    let uploadedImagePath: string | null = null;
    try {
      if (pendingImage) {
        const mimeType = pendingImage.mimeType ?? "image/jpeg";
        const extensions: Record<string, string> = {
          "image/jpeg": "jpg",
          "image/png": "png",
          "image/webp": "webp",
        };
        const extension = extensions[mimeType];
        if (!extension) {
          setFeedback({
            message: "Choose a JPEG, PNG, or WebP image.",
            tone: "error",
          });
          return;
        }

        const imageData = base64ToArrayBuffer(pendingImage.base64);
        if (imageData.byteLength > MAX_POST_IMAGE_SIZE) {
          setFeedback({ message: "Choose an image smaller than 5 MB.", tone: "error" });
          return;
        }

        uploadedImagePath = `${activeCommunityId}/${userId}/post-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from(POST_IMAGE_BUCKET)
          .upload(uploadedImagePath, imageData, {
            contentType: mimeType,
            upsert: false,
          });

        if (uploadError) throw uploadError;
      }

      const { error } = await supabase.from("community_posts").insert({
        community_id: activeCommunityId,
        author_id: userId,
        content,
        post_type: postType,
        image_path: uploadedImagePath,
      });

      if (error) {
        if (uploadedImagePath) {
          const { error: cleanupError } = await supabase.storage
            .from(POST_IMAGE_BUCKET)
            .remove([uploadedImagePath]);
          if (cleanupError) {
            throw new Error(`${error.message} Uploaded image cleanup failed: ${cleanupError.message}`);
          }
        }
        throw error;
      }

      setDraft("");
      setPostType("regular");
      setPendingImage(null);
      try {
        setPosts(await loadCommunityPosts(activeCommunityId));
      } catch {
        setFeedback({
          message: "Your post was published, but the feed could not be refreshed. Please switch communities and return to refresh it.",
          tone: "error",
        });
      }
    } catch (error) {
      setFeedback({
        message: error instanceof Error ? error.message : "Could not publish post.",
        tone: "error",
      });
    } finally {
      setPosting(false);
    }
  }

  return (
    <ScrollView
      style={themedStyles.screen}
      contentContainerStyle={themedStyles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={themedStyles.header}>
        <AppHeader title="محلة" />
        <Text style={themedStyles.title}>Mahalla</Text>
        <Text style={themedStyles.subtitle}>
          Join the communities that matter to you, and move between them whenever you like.
        </Text>
      </View>

      {feedback ? (
        <Text
          accessibilityRole="alert"
          style={[themedStyles.feedback, feedback.tone === "error" ? themedStyles.error : themedStyles.success]}
        >
          {feedback.message}
        </Text>
      ) : null}

      <View style={themedStyles.sectionHeader}>
        <View>
          <Text style={themedStyles.sectionTitle}>Your Mahalla</Text>
          <Text style={themedStyles.sectionHint}>Tap one to switch its feed.</Text>
        </View>
        <Text style={themedStyles.count}>{memberships.length}</Text>
      </View>

      {loading ? (
        <ActivityIndicator color="#0A8754" style={themedStyles.loader} />
      ) : memberships.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={themedStyles.switcher}>
          {communities
            .filter((community) => joinedIds.has(community.id))
            .map((community) => (
              <Pressable
                key={community.id}
                onPress={() => setActiveCommunityId(community.id)}
                style={[
                  themedStyles.communityTab,
                  activeCommunityId === community.id && themedStyles.communityTabActive,
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: activeCommunityId === community.id }}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    themedStyles.communityTabText,
                    activeCommunityId === community.id && themedStyles.communityTabTextActive,
                  ]}
                >
                  {community.name}
                </Text>
              </Pressable>
            ))}
        </ScrollView>
      ) : (
        <View style={themedStyles.emptyJoined}>
          <Text style={themedStyles.emptyTitle}>You haven’t joined a community yet</Text>
          <Text style={themedStyles.emptyMessage}>
            Find a community below or create one for your neighbourhood.
          </Text>
        </View>
      )}

      {activeCommunity ? (
        <View style={themedStyles.activeCard}>
          <View style={themedStyles.activeHeading}>
            <View style={themedStyles.activeCopy}>
              <Text style={themedStyles.category}>{activeCommunity.category}</Text>
              <Text style={themedStyles.activeTitle}>{activeCommunity.name}</Text>
              {activeCommunity.location ? (
                <Text style={themedStyles.location}>{activeCommunity.location}</Text>
              ) : null}
            </View>
            {memberships.find((item) => item.community_id === activeCommunity.id)?.role !== "owner" ? (
              <Pressable
                onPress={() => void leaveCommunity(activeCommunity)}
                disabled={busyCommunityId === activeCommunity.id}
                style={themedStyles.leaveButton}
              >
                <Text style={themedStyles.leaveText}>
                  {busyCommunityId === activeCommunity.id ? "…" : "Leave"}
                </Text>
              </Pressable>
            ) : null}
          </View>
          {activeCommunity.description ? (
            <Text style={themedStyles.description}>{activeCommunity.description}</Text>
          ) : null}

          <CommunityPolls communityId={activeCommunity.id} />

          <View style={themedStyles.composer}>
            <Text style={themedStyles.composerTitle}>Share with this community</Text>
            <Text style={themedStyles.postTypeLabel}>Post type</Text>
            <View style={themedStyles.postTypeSelectorWrap}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: showPostTypeMenu }}
                onPress={() => setShowPostTypeMenu((value) => !value)}
                style={themedStyles.postTypeSelector}
              >
                <Text style={themedStyles.postTypeSelectorText}>{POST_TYPES.find((type) => type.value === postType)?.label ?? "Regular post"}</Text>
                <Text style={themedStyles.postTypeSelectorChevron}>{showPostTypeMenu ? "⌃" : "⌄"}</Text>
              </Pressable>
              {showPostTypeMenu ? (
                <>
                  <Pressable style={themedStyles.menuDismiss} onPress={() => setShowPostTypeMenu(false)} />
                  <View style={themedStyles.postTypePopup}>
                    {POST_TYPES.map((type) => (
                      <Pressable
                        key={type.value}
                        accessibilityRole="button"
                        accessibilityState={{ selected: postType === type.value }}
                        onPress={() => { setPostType(type.value); setShowPostTypeMenu(false); }}
                        style={[themedStyles.postTypePopupItem, postType === type.value && themedStyles.postTypePopupItemSelected]}
                      >
                        <Text style={[themedStyles.postTypePopupText, postType === type.value && themedStyles.postTypePopupTextSelected]}>{type.label}</Text>
                        {postType === type.value ? <Text style={themedStyles.postTypeCheck}>✓</Text> : null}
                      </Pressable>
                    ))}
                  </View>
                </>
              ) : null}
            </View>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Write something helpful…"
              placeholderTextColor={colors.placeholder}
              multiline
              maxLength={2000}
              textAlignVertical="top"
              style={themedStyles.postInput}
              accessibilityLabel="Write a community post"
            />
            {pendingImage ? (
              <View style={themedStyles.pendingImageWrap}>
                <Image source={{ uri: `data:${pendingImage.mimeType};base64,${pendingImage.base64}` }} style={themedStyles.pendingImage} />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Remove attached image"
                  onPress={() => setPendingImage(null)}
                  style={themedStyles.removeImageButton}
                >
                  <Text style={themedStyles.removeImageText}>Remove image</Text>
                </Pressable>
              </View>
            ) : null}
            <View style={themedStyles.composerFooter}>
              <View style={themedStyles.composerActions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void choosePostImage()}
                  disabled={posting}
                  style={themedStyles.attachImageButton}
                >
                  <Text style={themedStyles.attachImageText}>
                    {pendingImage ? "Change image" : "Add image"}
                  </Text>
                </Pressable>
                <Text style={themedStyles.characterCount}>{draft.length}/2000</Text>
              </View>
              <Pressable
                onPress={() => void publishPost()}
                disabled={!draft.trim() || posting}
                style={[themedStyles.primaryButton, (!draft.trim() || posting) && themedStyles.buttonDisabled]}
              >
                {posting ? <ActivityIndicator color="#DBFE84" /> : <Text style={themedStyles.primaryButtonText}>Post</Text>}
              </Pressable>
            </View>
          </View>

          <View style={themedStyles.feedHeader}>
            <Text style={themedStyles.sectionTitle}>Community feed</Text>
            <Text style={themedStyles.sectionHint}>Latest posts from members</Text>
          </View>
          {postsLoading ? (
            <ActivityIndicator color="#0A8754" style={themedStyles.loader} />
          ) : posts.length ? (
            posts.map((post) => (
              <View key={post.id} style={themedStyles.postCard}>
                <Text style={themedStyles.postAuthor}>
                  {(Array.isArray(post.author) ? post.author[0] : post.author)?.display_name?.trim() || "Community member"}
                </Text>
                <Text style={themedStyles.postDate}>{new Date(post.created_at).toLocaleDateString()}</Text>
                <Text style={themedStyles.postTypeBadge}>
                  {POST_TYPES.find((type) => type.value === post.post_type)?.label ?? "Regular post"}
                </Text>
                <Text style={themedStyles.postContent}>{post.content}</Text>
                {post.image_url ? (
                  <Image
                    accessibilityLabel="Post attachment"
                    source={{ uri: post.image_url }}
                    style={themedStyles.postImage}
                    resizeMode="cover"
                  />
                ) : null}
                <CommunityPostComments postId={post.id} />
              </View>
            ))
          ) : (
            <View style={themedStyles.emptyFeed}>
              <Text style={themedStyles.emptyTitle}>A fresh start</Text>
              <Text style={themedStyles.emptyMessage}>There are no posts here yet. Start a helpful conversation.</Text>
            </View>
          )}
        </View>
      ) : null}

      <View style={themedStyles.discoverHeader}>
        <View style={themedStyles.discoverCopy}>
          <Text style={themedStyles.sectionTitle}>Discover communities</Text>
          <Text style={themedStyles.sectionHint}>Find a place to connect.</Text>
        </View>
        <Pressable onPress={() => setShowCreateForm((value) => !value)} style={themedStyles.createToggle}>
          <Text style={themedStyles.createToggleText}>{showCreateForm ? "Cancel" : "+ Create"}</Text>
        </Pressable>
      </View>

      {showCreateForm ? (
        <View style={themedStyles.formCard}>
          <Text style={themedStyles.formTitle}>Create a community</Text>
          <TextInput
            value={communityName}
            onChangeText={setCommunityName}
            placeholder="Community name"
            placeholderTextColor={colors.placeholder}
            maxLength={60}
            style={themedStyles.formInput}
          />
          <TextInput
            value={communityDescription}
            onChangeText={setCommunityDescription}
            placeholder="What is this community about?"
            placeholderTextColor={colors.placeholder}
            maxLength={240}
            multiline
            style={[themedStyles.formInput, themedStyles.descriptionInput]}
          />
          <TextInput
            value={communityLocation}
            onChangeText={setCommunityLocation}
            placeholder="Neighbourhood or city (optional)"
            placeholderTextColor={colors.placeholder}
            maxLength={80}
            style={themedStyles.formInput}
          />
          <Pressable
            onPress={() => void createCommunity()}
            disabled={creating}
            style={[themedStyles.primaryButton, themedStyles.createButton, creating && themedStyles.buttonDisabled]}
          >
            {creating ? <ActivityIndicator color="#DBFE84" /> : <Text style={themedStyles.primaryButtonText}>Create community</Text>}
          </Pressable>
        </View>
      ) : null}

      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder="Search by name, place or topic"
        placeholderTextColor={colors.placeholder}
        style={themedStyles.searchInput}
        accessibilityLabel="Search communities"
      />

      {loading ? null : filteredCommunities.length ? (
        filteredCommunities.map((community) => (
          <View key={community.id} style={themedStyles.discoverCard}>
            <View style={themedStyles.discoverDetails}>
              <Text style={themedStyles.category}>{community.category}</Text>
              <Text style={themedStyles.discoverTitle}>{community.name}</Text>
              {community.location ? <Text style={themedStyles.location}>{community.location}</Text> : null}
              {community.description ? <Text style={themedStyles.description}>{community.description}</Text> : null}
            </View>
            <Pressable
              onPress={() => void joinCommunity(community)}
              disabled={busyCommunityId === community.id}
              style={themedStyles.joinButton}
            >
              {busyCommunityId === community.id ? (
                <ActivityIndicator color="#DBFE84" />
              ) : (
                <Text style={themedStyles.joinText}>Join</Text>
              )}
            </Pressable>
          </View>
        ))
      ) : (
        <View style={themedStyles.emptyFeed}>
          <Text style={themedStyles.emptyTitle}>{search.trim() ? "No matches found" : "No communities to discover yet"}</Text>
          <Text style={themedStyles.emptyMessage}>
            {search.trim()
              ? "Try another name, place or topic."
              : "Create the first community and invite others to join."}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#28262C" },
  content: { padding: 22, paddingTop: 58, paddingBottom: 48, alignItems: "center" },
  header: { width: "100%", maxWidth: 560, marginBottom: 28 },
  eyebrow: { color: "#0A8754", fontSize: 11, fontWeight: "700", letterSpacing: 1.4 },
  title: { color: "#E1F2FE", fontSize: 31, fontWeight: "800", letterSpacing: -0.8, marginTop: 9 },
  subtitle: { color: "rgba(225,242,254,0.78)", fontSize: 15, lineHeight: 23, marginTop: 8 },
  feedback: { width: "100%", maxWidth: 560, padding: 12, borderRadius: 12, marginBottom: 18, overflow: "hidden" },
  error: { color: "#DBFE84", backgroundColor: "rgba(225,242,254,0.08)" },
  success: { color: "#DBFE84", backgroundColor: "rgba(10,135,84,0.22)" },
  sectionHeader: { width: "100%", maxWidth: 560, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { color: "#E1F2FE", fontSize: 18, fontWeight: "700" },
  sectionHint: { color: "rgba(225,242,254,0.68)", fontSize: 12, marginTop: 4 },
  count: { color: "#DBFE84", backgroundColor: "rgba(10,135,84,0.22)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, overflow: "hidden", fontSize: 12, fontWeight: "700" },
  loader: { marginVertical: 24 },
  switcher: { gap: 8, paddingVertical: 14 },
  communityTab: { borderRadius: 22, borderWidth: 1, borderColor: "rgba(225,242,254,0.22)", backgroundColor: "rgba(225,242,254,0.07)", paddingHorizontal: 15, paddingVertical: 10, maxWidth: 210 },
  communityTabActive: { backgroundColor: "#0A8754", borderColor: "#0A8754" },
  communityTabText: { color: "rgba(225,242,254,0.88)", fontSize: 13, fontWeight: "600" },
  communityTabTextActive: { color: "#DBFE84" },
  emptyJoined: { width: "100%", maxWidth: 560, backgroundColor: "rgba(225,242,254,0.07)", borderRadius: 16, borderWidth: 1, borderColor: "rgba(225,242,254,0.18)", padding: 18, marginTop: 14 },
  emptyTitle: { color: "#E1F2FE", fontSize: 15, fontWeight: "700" },
  emptyMessage: { color: "rgba(225,242,254,0.68)", fontSize: 13, lineHeight: 20, marginTop: 6 },
  activeCard: { width: "100%", maxWidth: 560, marginTop: 12 },
  activeHeading: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
  activeCopy: { flex: 1 },
  category: { color: "#DBFE84", fontSize: 10, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase" },
  activeTitle: { color: "#E1F2FE", fontSize: 22, fontWeight: "800", marginTop: 5 },
  location: { color: "rgba(225,242,254,0.68)", fontSize: 12, marginTop: 4 },
  description: { color: "rgba(225,242,254,0.78)", fontSize: 13, lineHeight: 19, marginTop: 7 },
  leaveButton: { borderWidth: 1, borderColor: "rgba(225,242,254,0.22)", borderRadius: 18, paddingHorizontal: 13, paddingVertical: 7 },
  leaveText: { color: "rgba(225,242,254,0.78)", fontSize: 12, fontWeight: "600" },
  composer: { backgroundColor: "rgba(225,242,254,0.07)", borderColor: "rgba(225,242,254,0.18)", borderWidth: 1, borderRadius: 16, padding: 15, marginTop: 18 },
  composerTitle: { color: "#E1F2FE", fontSize: 14, fontWeight: "700" },
  postTypeLabel: { color: "rgba(225,242,254,0.78)", fontSize: 12, fontWeight: "600", marginTop: 16, marginBottom: 9 },
  postTypeSelectorWrap: { position: "relative", alignSelf: "flex-start", zIndex: 20, marginBottom: 4 },
  postTypeSelector: { minWidth: 190, minHeight: 42, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderRadius: 13, borderWidth: 1, borderColor: "rgba(225,242,254,0.24)", backgroundColor: "rgba(225,242,254,0.10)", paddingHorizontal: 14 },
  postTypeSelectorText: { color: "#E1F2FE", fontSize: 13, fontWeight: "700" },
  postTypeSelectorChevron: { color: "#DBFE84", fontSize: 18, marginLeft: 18 },
  menuDismiss: { ...StyleSheet.absoluteFill, position: "absolute", zIndex: 1 },
  postTypePopup: { position: "absolute", top: 48, left: 0, minWidth: 220, borderRadius: 14, padding: 6, backgroundColor: "rgba(225,242,254,0.10)", borderWidth: 1, borderColor: "rgba(225,242,254,0.24)", zIndex: 30, elevation: 12, shadowColor: "#28262C", shadowOpacity: 0.28, shadowRadius: 14, shadowOffset: { width: 0, height: 8 } },
  postTypePopupItem: { minHeight: 42, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 11, borderRadius: 9 },
  postTypePopupItemSelected: { backgroundColor: "rgba(10,135,84,0.22)" },
  postTypePopupText: { color: "rgba(225,242,254,0.88)", fontSize: 13 },
  postTypePopupTextSelected: { color: "#DBFE84", fontWeight: "700" },
  postTypeCheck: { color: "#DBFE84", fontWeight: "800" },
  postTypeChip: { borderRadius: 18, borderWidth: 1, borderColor: "rgba(225,242,254,0.22)", backgroundColor: "rgba(225,242,254,0.07)", paddingHorizontal: 12, paddingVertical: 8 },
  postTypeChipSelected: { backgroundColor: "rgba(10,135,84,0.22)", borderColor: "#0A8754" },
  postTypeText: { color: "rgba(225,242,254,0.78)", fontSize: 12, fontWeight: "600" },
  postTypeTextSelected: { color: "#DBFE84" },
  postInput: { minHeight: 76, color: "#E1F2FE", fontSize: 14, paddingTop: 12, paddingBottom: 8 },
  composerFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  composerActions: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  attachImageButton: { paddingVertical: 8 },
  attachImageText: { color: "#DBFE84", fontSize: 12, fontWeight: "700" },
  characterCount: { color: "rgba(225,242,254,0.68)", fontSize: 11 },
  pendingImageWrap: { marginBottom: 12 },
  pendingImage: { width: "100%", height: 190, borderRadius: 12, backgroundColor: "rgba(225,242,254,0.10)" },
  removeImageButton: { alignSelf: "flex-start", paddingVertical: 8 },
  removeImageText: { color: "#DBFE84", fontSize: 12, fontWeight: "600" },
  primaryButton: { backgroundColor: "#0A8754", borderRadius: 20, paddingHorizontal: 18, paddingVertical: 10, alignItems: "center", justifyContent: "center", minHeight: 38 },
  primaryButtonText: { color: "#DBFE84", fontSize: 13, fontWeight: "700" },
  buttonDisabled: { opacity: 0.55 },
  feedHeader: { marginTop: 24, marginBottom: 10 },
  postCard: { backgroundColor: "rgba(225,242,254,0.07)", borderColor: "rgba(225,242,254,0.18)", borderWidth: 1, borderRadius: 14, padding: 15, marginTop: 9 },
  authorButton: { alignSelf: "flex-start", minHeight: 32, justifyContent: "center" },
  postAuthor: { color: "#E1F2FE", fontSize: 13, fontWeight: "700" },
  postDate: { color: "rgba(225,242,254,0.68)", fontSize: 10, marginTop: 3 },
  postTypeBadge: { color: "#DBFE84", backgroundColor: "rgba(10,135,84,0.22)", alignSelf: "flex-start", borderRadius: 12, overflow: "hidden", paddingHorizontal: 9, paddingVertical: 5, fontSize: 10, fontWeight: "700", marginTop: 10 },
  postContent: { color: "rgba(225,242,254,0.88)", fontSize: 14, lineHeight: 21, marginTop: 10 },
  postImage: { width: "100%", height: 220, borderRadius: 12, marginTop: 12, backgroundColor: "rgba(225,242,254,0.10)" },
  emptyFeed: { width: "100%", backgroundColor: "rgba(225,242,254,0.07)", borderRadius: 15, borderWidth: 1, borderColor: "rgba(225,242,254,0.18)", padding: 17, marginTop: 12 },
  discoverHeader: { width: "100%", maxWidth: 560, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 32, marginBottom: 14 },
  discoverCopy: { flex: 1 },
  createToggle: { backgroundColor: "rgba(10,135,84,0.22)", borderRadius: 18, paddingHorizontal: 13, paddingVertical: 9 },
  createToggleText: { color: "#DBFE84", fontSize: 12, fontWeight: "700" },
  formCard: { width: "100%", maxWidth: 560, backgroundColor: "rgba(225,242,254,0.07)", borderColor: "rgba(225,242,254,0.18)", borderWidth: 1, borderRadius: 16, padding: 16, marginBottom: 14, gap: 10 },
  formTitle: { color: "#E1F2FE", fontSize: 15, fontWeight: "700", marginBottom: 2 },
  formInput: { borderWidth: 1, borderColor: "rgba(225,242,254,0.22)", borderRadius: 11, paddingHorizontal: 12, paddingVertical: 11, color: "#E1F2FE", fontSize: 14 },
  descriptionInput: { minHeight: 72, textAlignVertical: "top" },
  createButton: { marginTop: 2 },
  searchInput: { width: "100%", maxWidth: 560, borderWidth: 1, borderColor: "rgba(225,242,254,0.22)", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, color: "#E1F2FE", fontSize: 14, backgroundColor: "rgba(225,242,254,0.07)", marginBottom: 8 },
  discoverCard: { width: "100%", maxWidth: 560, flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "rgba(225,242,254,0.07)", borderWidth: 1, borderColor: "rgba(225,242,254,0.18)", borderRadius: 15, padding: 14, marginTop: 9 },
  discoverDetails: { flex: 1 },
  discoverTitle: { color: "#E1F2FE", fontSize: 15, fontWeight: "700", marginTop: 5 },
  joinButton: { minWidth: 66, minHeight: 36, borderRadius: 18, backgroundColor: "#0A8754", alignItems: "center", justifyContent: "center", paddingHorizontal: 13 },
  joinText: { color: "#DBFE84", fontSize: 12, fontWeight: "700" },
});
