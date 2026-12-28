import { useAuth } from "@/providers/auth-provider";
import { supabase } from "@/utils/supabase";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useAppTheme, useThemedStyles } from "@/providers/theme-provider";

type Comment = {
  id: string;
  post_id: string;
  author_id: string;
  content: string;
  created_at: string;
  author: { display_name: string | null } | { display_name: string | null }[] | null;
};

type Props = { postId: string };

function authorName(author: Comment["author"]) {
  const profile = Array.isArray(author) ? author[0] : author;
  return profile?.display_name?.trim() || "Community member";
}

export function CommunityPostComments({ postId }: Props) {
  const themedStyles = useThemedStyles(styles);\n  const { colors } = useAppTheme();
  const { session } = useAuth();
  const userId = session?.user.id;
  const [expanded, setExpanded] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadComments = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    const { data, error } = await supabase
      .from("community_post_comments")
      .select("id, post_id, author_id, content, created_at, author:profiles!community_post_comments_author_id_fkey(display_name)")
      .eq("post_id", postId)
      .order("created_at", { ascending: true })
      .limit(100);

    if (error) {
      setErrorMessage("Could not load comments. Please try again.");
    } else {
      setComments((data ?? []) as Comment[]);
    }
    setLoading(false);
  }, [postId]);

  async function toggleComments() {
    if (expanded) {
      setExpanded(false);
      return;
    }
    setExpanded(true);
    await loadComments();
  }

  async function submitComment() {
    const content = draft.trim();
    if (!userId || !content || submitting) return;
    if (content.length > 1000) {
      setErrorMessage("Comments can contain up to 1,000 characters.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    const { error } = await supabase.from("community_post_comments").insert({
      post_id: postId,
      author_id: userId,
      content,
    });

    if (error) {
      setErrorMessage(error.message);
    } else {
      setDraft("");
      await loadComments();
    }
    setSubmitting(false);
  }

  async function deleteComment(commentId: string) {
    if (!userId) return;
    setErrorMessage(null);
    const { error } = await supabase
      .from("community_post_comments")
      .delete()
      .eq("id", commentId)
      .eq("author_id", userId);
    if (error) {
      setErrorMessage("Could not delete your comment. Please try again.");
      return;
    }
    setComments((current) => current.filter((comment) => comment.id !== commentId));
  }

  return (
    <View style={themedStyles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => void toggleComments()}
        style={themedStyles.toggle}
      >
        <Text style={themedStyles.toggleText}>{expanded ? "Hide comments" : "View / add comments"}</Text>
        <Text style={themedStyles.chevron}>{expanded ? "−" : "+"}</Text>
      </Pressable>

      {expanded ? (
        <View style={themedStyles.panel}>
          {loading ? (
            <ActivityIndicator color="#0A8754" style={themedStyles.loader} />
          ) : comments.length ? (
            comments.map((comment) => (
              <View key={comment.id} style={themedStyles.comment}>
                <View style={themedStyles.commentHeader}>
                  <Text style={themedStyles.author}>{authorName(comment.author)}</Text>
                  {comment.author_id === userId ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Delete your comment"
                      onPress={() => void deleteComment(comment.id)}
                      hitSlop={8}
                    >
                      <Text style={themedStyles.deleteText}>Delete</Text>
                    </Pressable>
                  ) : null}
                </View>
                <Text style={themedStyles.commentText}>{comment.content}</Text>
                <Text style={themedStyles.date}>{new Date(comment.created_at).toLocaleDateString()}</Text>
              </View>
            ))
          ) : (
            <Text style={themedStyles.empty}>No comments yet. Start the conversation.</Text>
          )}

          {errorMessage ? <Text accessibilityRole="alert" style={themedStyles.error}>{errorMessage}</Text> : null}
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Write a comment…"
            placeholderTextColor={colors.placeholder}
            multiline
            maxLength={1000}
            accessibilityLabel="Write a comment"
            style={themedStyles.input}
          />
          <View style={themedStyles.composerFooter}>
            <Text style={themedStyles.counter}>{draft.length}/1000</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => void submitComment()}
              disabled={!draft.trim() || submitting}
              style={[themedStyles.sendButton, (!draft.trim() || submitting) && themedStyles.disabled]}
            >
              {submitting ? <ActivityIndicator color="#E1F2FE" size="small" /> : <Text style={themedStyles.sendText}>Comment</Text>}
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { borderTopWidth: 1, borderTopColor: "rgba(225,242,254,0.18)", marginTop: 14, paddingTop: 10 },
  toggle: { minHeight: 34, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  toggleText: { color: "#DBFE84", fontSize: 13, fontWeight: "700" },
  chevron: { color: "#DBFE84", fontSize: 18, fontWeight: "600" },
  panel: { paddingTop: 8, gap: 9 },
  loader: { paddingVertical: 12 },
  comment: { backgroundColor: "rgba(225,242,254,0.10)", borderRadius: 10, padding: 10 },
  commentHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  author: { color: "#E1F2FE", fontSize: 12, fontWeight: "700" },
  deleteText: { color: "#DBFE84", fontSize: 11, fontWeight: "600" },
  commentText: { color: "rgba(225,242,254,0.88)", fontSize: 13, lineHeight: 19, marginTop: 5 },
  date: { color: "rgba(225,242,254,0.68)", fontSize: 10, marginTop: 5 },
  empty: { color: "rgba(225,242,254,0.78)", fontSize: 12, paddingVertical: 5 },
  error: { color: "#DBFE84", fontSize: 12 },
  input: { minHeight: 42, maxHeight: 100, borderWidth: 1, borderColor: "rgba(225,242,254,0.22)", borderRadius: 10, paddingHorizontal: 11, paddingVertical: 9, color: "#E1F2FE", fontSize: 13, textAlignVertical: "top" },
  composerFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  counter: { color: "rgba(225,242,254,0.68)", fontSize: 10 },
  sendButton: { minHeight: 34, borderRadius: 17, backgroundColor: "#0A8754", alignItems: "center", justifyContent: "center", paddingHorizontal: 15 },
  sendText: { color: "#DBFE84", fontSize: 12, fontWeight: "700" },
  disabled: { opacity: 0.5 },
});
