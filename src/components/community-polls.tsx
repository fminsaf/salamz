import { useAuth } from "@/providers/auth-provider";
import { supabase } from "@/utils/supabase";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useAppTheme, useThemedStyles } from "@/providers/theme-provider";

type PollOption = { id: string; label: string; community_poll_votes: { id: string; user_id: string }[] };
type Poll = { id: string; question: string; expires_at: string; created_at: string; options: PollOption[] };
const DURATIONS = [{ label: "1 day", days: 1 }, { label: "3 days", days: 3 }, { label: "7 days", days: 7 }, { label: "14 days", days: 14 }];

export function CommunityPolls({ communityId }: { communityId: string }) {
  const themedStyles = useThemedStyles(styles);\n  const { colors } = useAppTheme();
  const { session } = useAuth();
  const userId = session?.user.id;
  const [polls, setPolls] = useState<Poll[]>([]);
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [duration, setDuration] = useState(7);
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyPoll, setBusyPoll] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadPolls = useCallback(async () => {
    const { data, error } = await supabase.from("community_polls")
      .select("id, question, expires_at, created_at, options:community_poll_options(id, label, community_poll_votes(id, user_id))")
      .eq("community_id", communityId).order("created_at", { ascending: false }).limit(30);
    if (error) setMessage(error.message);
    else setPolls((data ?? []) as unknown as Poll[]);
    setLoading(false);
  }, [communityId]);
  const [currentTime, setCurrentTime] = useState<number | null>(null);

  useEffect(() => {
    let isActive = true;
    const fetchInitialPolls = async () => {
      const { data, error } = await supabase.from("community_polls")
        .select("id, question, expires_at, created_at, options:community_poll_options(id, label, community_poll_votes(id, user_id))")
        .eq("community_id", communityId).order("created_at", { ascending: false }).limit(30);
      if (!isActive) return;
      if (error) setMessage(error.message);
      else setPolls((data ?? []) as unknown as Poll[]);
      setLoading(false);
    };
    void fetchInitialPolls();
    return () => { isActive = false; };
  }, [communityId]);

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(Date.now()), 30_000);
    return () => clearInterval(interval);
  }, []);

  async function createPoll() {
    const cleanQuestion = question.trim();
    const cleanOptions = options.map((item) => item.trim()).filter(Boolean);
    if (!cleanQuestion || cleanQuestion.length > 240 || cleanOptions.length < 2 || cleanOptions.length > 5) {
      setMessage("Add a question and between 2 and 5 answer options.");
      return;
    }
    if (!userId || saving) return;
    setSaving(true);
    setMessage(null);
    const expiresAt = new Date(Date.now() + duration * 24 * 60 * 60 * 1000).toISOString();
    const { data: poll, error: pollError } = await supabase.from("community_polls")
      .insert({ community_id: communityId, author_id: userId, question: cleanQuestion, expires_at: expiresAt })
      .select("id").single();
    if (pollError || !poll) {
      setMessage(pollError?.message ?? "Could not create poll.");
      setSaving(false);
      return;
    }
    const { error: optionError } = await supabase.from("community_poll_options")
      .insert(cleanOptions.map((label) => ({ poll_id: poll.id, label })));
    if (optionError) {
      await supabase.from("community_polls").delete().eq("id", poll.id);
      setMessage(optionError.message);
    } else {
      setQuestion("");
      setOptions(["", ""]);
      setExpanded(false);
      await loadPolls();
    }
    setSaving(false);
  }

  async function vote(pollId: string, optionId: string) {
    if (!userId || busyPoll) return;
    setBusyPoll(pollId);
    setMessage(null);
    const { error } = await supabase.rpc("cast_community_poll_vote", { p_poll_id: pollId, p_option_id: optionId });
    if (error) setMessage(error.message);
    else await loadPolls();
    setBusyPoll(null);
  }

  return (
    <View style={themedStyles.wrap}>
      <View style={themedStyles.heading}>
        <View style={themedStyles.headingCopy}>
          <Text style={themedStyles.title}>Community polls</Text>
          <Text style={themedStyles.hint}>Ask members and make decisions together.</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={() => setExpanded((value) => !value)} style={themedStyles.createButton}>
          <Text style={themedStyles.createButtonText}>{expanded ? "Close" : "Create poll"}</Text>
        </Pressable>
      </View>
      {message ? <Text accessibilityRole="alert" style={themedStyles.message}>{message}</Text> : null}
      {expanded ? (
        <View style={themedStyles.form}>
          <TextInput value={question} onChangeText={setQuestion} placeholder="Ask your community…" placeholderTextColor={colors.placeholder} maxLength={240} style={themedStyles.input} />
          {options.map((value, index) => (
            <View key={index} style={themedStyles.optionRow}>
              <TextInput value={value} onChangeText={(text) => setOptions((current) => current.map((item, i) => i === index ? text : item))} placeholder={`Option ${index + 1}`} placeholderTextColor={colors.placeholder} maxLength={100} style={[themedStyles.input, themedStyles.optionInput]} />
              {options.length > 2 ? <Pressable accessibilityRole="button" onPress={() => setOptions((current) => current.filter((_, i) => i !== index))}><Text style={themedStyles.remove}>Remove</Text></Pressable> : null}
            </View>
          ))}
          {options.length < 5 ? <Pressable onPress={() => setOptions((current) => [...current, ""])}><Text style={themedStyles.addOption}>+ Add option</Text></Pressable> : null}
          <Text style={themedStyles.expiryLabel}>Poll closes after</Text>
          <View style={themedStyles.durations}>
            {DURATIONS.map((item) => <Pressable key={item.days} onPress={() => setDuration(item.days)} style={[themedStyles.duration, duration === item.days && themedStyles.durationActive]}><Text style={[themedStyles.durationText, duration === item.days && themedStyles.durationTextActive]}>{item.label}</Text></Pressable>)}
          </View>
          <Pressable accessibilityRole="button" disabled={saving} onPress={() => void createPoll()} style={[themedStyles.publish, saving && themedStyles.disabled]}>
            {saving ? <ActivityIndicator color="#DBFE84" /> : <Text style={themedStyles.publishText}>Publish poll</Text>}
          </Pressable>
        </View>
      ) : null}
      {loading ? <ActivityIndicator color="#0A8754" style={{ marginTop: 16 }} /> : polls.length === 0 ? (
        <Text style={themedStyles.empty}>No polls yet. Create one to hear from your community.</Text>
      ) : polls.map((poll) => {
        const expired = currentTime !== null && new Date(poll.expires_at).getTime() <= currentTime;
        const totalVotes = poll.options.reduce((sum, option) => sum + option.community_poll_votes.length, 0);
        const myVote = poll.options.find((option) => option.community_poll_votes.some((voteItem) => voteItem.user_id === userId))?.id;
        return (
          <View key={poll.id} style={themedStyles.pollCard}>
            <Text style={themedStyles.question}>{poll.question}</Text>
            <Text style={themedStyles.expiry}>{expired ? "Poll closed" : `Closes ${new Date(poll.expires_at).toLocaleString()}`} · {totalVotes} {totalVotes === 1 ? "vote" : "votes"}</Text>
            <View style={themedStyles.answers}>
              {poll.options.map((option) => {
                const count = option.community_poll_votes.length;
                const percentage = totalVotes ? Math.round((count / totalVotes) * 100) : 0;
                return (
                  <Pressable key={option.id} accessibilityRole="button" accessibilityState={{ selected: myVote === option.id, disabled: expired || Boolean(myVote) }} disabled={expired || Boolean(myVote) || busyPoll === poll.id} onPress={() => void vote(poll.id, option.id)} style={[themedStyles.answer, myVote === option.id && themedStyles.answerSelected]}>
                    <View style={themedStyles.answerTop}><Text style={themedStyles.answerLabel}>{option.label}</Text><Text style={themedStyles.answerPercent}>{percentage}%</Text></View>
                    <View style={themedStyles.track}><View style={[themedStyles.bar, { width: `${percentage}%` }]} /></View>
                  </Pressable>
                );
              })}
            </View>
            <Text style={themedStyles.voteHint}>{myVote ? "Your vote has been recorded." : expired ? "Voting has ended." : "Select an option to vote. Results update after your vote."}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 18, padding: 14, borderRadius: 16, backgroundColor: "rgba(10,135,84,0.22)", borderWidth: 1, borderColor: "rgba(225,242,254,0.22)" },
  heading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  headingCopy: { flex: 1 },
  title: { color: "#E1F2FE", fontSize: 17, fontWeight: "700" },
  hint: { color: "rgba(225,242,254,0.78)", fontSize: 12, marginTop: 4 },
  createButton: { backgroundColor: "#0A8754", borderRadius: 18, paddingHorizontal: 13, paddingVertical: 9 },
  createButtonText: { color: "#DBFE84", fontSize: 12, fontWeight: "700" },
  message: { color: "#DBFE84", fontSize: 12, marginTop: 10 },
  form: { marginTop: 14, gap: 9 },
  input: { minHeight: 42, borderWidth: 1, borderColor: "rgba(225,242,254,0.22)", borderRadius: 10, paddingHorizontal: 11, paddingVertical: 9, color: "#E1F2FE", backgroundColor: "rgba(225,242,254,0.07)", fontSize: 13 },
  optionRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  optionInput: { flex: 1 },
  remove: { color: "#DBFE84", fontSize: 11 },
  addOption: { color: "#DBFE84", fontWeight: "700", fontSize: 12, paddingVertical: 4 },
  expiryLabel: { color: "rgba(225,242,254,0.88)", fontSize: 12, fontWeight: "700", marginTop: 4 },
  durations: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  duration: { borderRadius: 16, paddingHorizontal: 11, paddingVertical: 7, backgroundColor: "rgba(225,242,254,0.07)", borderWidth: 1, borderColor: "rgba(225,242,254,0.22)" },
  durationActive: { backgroundColor: "#DBFE84", borderColor: "#0A8754" },
  durationText: { color: "rgba(225,242,254,0.88)", fontSize: 11, fontWeight: "600" },
  durationTextActive: { color: "#28262C" },
  publish: { alignItems: "center", justifyContent: "center", minHeight: 40, backgroundColor: "#0A8754", borderRadius: 10, marginTop: 4 },
  publishText: { color: "#DBFE84", fontWeight: "700", fontSize: 13 },
  disabled: { opacity: 0.6 },
  empty: { color: "rgba(225,242,254,0.78)", fontSize: 12, marginTop: 14 },
  pollCard: { marginTop: 14, padding: 13, borderRadius: 12, backgroundColor: "rgba(225,242,254,0.07)", borderWidth: 1, borderColor: "rgba(225,242,254,0.18)" },
  question: { color: "#E1F2FE", fontSize: 14, fontWeight: "700", lineHeight: 20 },
  expiry: { color: "rgba(225,242,254,0.68)", fontSize: 10, marginTop: 5 },
  answers: { gap: 7, marginTop: 12 },
  answer: { padding: 9, borderRadius: 9, borderWidth: 1, borderColor: "rgba(225,242,254,0.18)", backgroundColor: "rgba(225,242,254,0.07)" },
  answerSelected: { borderColor: "#0A8754", backgroundColor: "rgba(10,135,84,0.22)" },
  answerTop: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  answerLabel: { color: "rgba(225,242,254,0.88)", fontSize: 12, flex: 1 },
  answerPercent: { color: "#DBFE84", fontSize: 11, fontWeight: "700" },
  track: { height: 5, borderRadius: 5, overflow: "hidden", backgroundColor: "rgba(225,242,254,0.22)", marginTop: 7 },
  bar: { height: 5, borderRadius: 5, backgroundColor: "#0A8754" },
  voteHint: { color: "rgba(225,242,254,0.68)", fontSize: 10, marginTop: 9 },
});